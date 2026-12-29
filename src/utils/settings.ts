import { periods, unitSteps } from "../config/presentation";
import { config } from "../config";
import { initialUnits, units, maxDecimals, type Units, type TabId } from "./registry";
import { convertMeasure } from "./formatTelemetry";
import { record } from "./telemetryRows";

export type Measurement = Extract<TabId, keyof Units>;
export type Unit = Required<Units>[Measurement];
export type Bound = "min" | "max";
type Range = Record<Bound, number | string | null>;
type Ranges = Record<string, Range>;
export { periods };
export const backups = [0, 3600000, 86400000] as const;
export const steps: Record<Unit, number> = unitSteps;
export interface Settings {
  units: Required<Units>;
  custom: Partial<Record<Measurement, boolean>>;
  ranges: Partial<Record<Measurement, Ranges>>;
  period: (typeof periods)[number];
  isStatic: boolean;
  dates: { from: number; to: number };
  backup: (typeof backups)[number];
}
const keys = {
  units: "INIT_UNITS",
  custom: "INIT_IS_CUST_SC",
  ranges: "INIT_SC_RANGES",
  period: "INIT_PERIOD",
  isStatic: "INIT_IS_STATIC",
  dates: "INIT_DATES",
  backup: "BACKUP_PER",
} as const;
type Field = keyof typeof keys;
const fields = Object.keys(keys) as Field[];
export const measurements = config.capabilities.telemetry.tabs.flatMap(({ id, title }) =>
  id === "list" || id === "grid" || id === "compact"
    ? []
    : [{ id, label: id === "EC" ? "Electrical conductivity" : title }],
);
export const menuScales = measurements.filter(({ id }) => id !== "ABS" && id !== "T90");
const unitKeys = new Set<string>(
  config.capabilities.telemetry.graphs.flatMap(({ param, tab }) => [param, tab]),
);

function serialized(settings: Settings, field: Field) {
  if (field !== "units") return settings[field];
  return Object.fromEntries(Object.entries(settings.units).filter(([id]) => unitKeys.has(id)));
}
function range(min: number | string, max: number | string): Range {
  return { min, max };
}
function defaults(id: Measurement): Ranges {
  switch (id) {
    case "PRS":
      return {
        mBar: range("-400", "5000"),
        Bar: range("-0.4", "5"),
        PSI: range(-400 * 0.0145038, 5000 * 0.0145038),
      };
    case "FLW":
      return {
        "L/min": range("0", "70"),
        "mL/min": range("0", "70000"),
        gpm: range("0", 70 * 0.26417205),
      };
    case "TEMP":
      return { "°C": range("0", "60"), "°F": range("32", "140") };
    case "EC":
      return {
        "mS/cm": range("0", "200"),
        "S/cm": range("0", "0.2"),
        "µS/cm": range("0", "200000"),
      };
    case "pH":
      return { pH: range("1", "14") };
    default:
      return { [initialUnits[id]]: range("0", "4000") };
  }
}
function baseValue(n: number, unit: Unit) {
  switch (unit) {
    case "Bar":
    case "S/cm":
      return n * 1000;
    case "PSI":
      return n / 0.0145038;
    case "gpm":
      return n / 0.26417205;
    case "mL/min":
    case "µS/cm":
      return n / 1000;
    case "°F":
      return ((n - 32) * 5) / 9;
    default:
      return n;
  }
}
export function changeBound(
  settings: Settings,
  id: Measurement,
  bound: Bound,
  value: string,
): Settings {
  const original = settings.ranges[id];
  if (!original) return settings;
  const source = settings.units[id];
  const updated = { ...original };
  for (const unit of units[id]) {
    const n = Number(value);
    let next: number | null = null;
    if (value.trim() && Number.isFinite(n)) {
      const converted = unit === source ? n : convertMeasure(baseValue(n, source), unit);
      const digits =
        unit === "PSI" || unit === "Bar" ? 2 : unit === "mL/min" ? 0 : maxDecimals[unit];
      next =
        units[id].length === 1
          ? n
          : Number(
              new Intl.NumberFormat("en-US", {
                useGrouping: false,
                maximumFractionDigits: digits,
                roundingMode: "trunc",
              }).format(converted),
            );
      if (!Number.isFinite(next)) next = null;
    }
    updated[unit] = { ...original[unit]!, [bound]: next };
  }
  return { ...settings, ranges: { ...settings.ranges, [id]: updated } };
}
export function changeUnit(settings: Settings, id: Measurement, unit: Unit): Settings {
  if (!settings.ranges[id] || !units[id].some((u) => u === unit)) return settings;
  const selected = { ...settings.units, [id]: unit };
  return { ...settings, units: selected };
}

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}
function object(value: unknown) {
  return record(value) ? value : {};
}
function numeric(value: unknown) {
  if (typeof value === "number") return value;
  if (typeof value === "string" && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()))
    return Number(value);
  return NaN;
}
export function readSettings(now = Date.now()): Settings {
  const savedUnits = object(read(keys.units));
  const custom = object(read(keys.custom));
  const ranges = object(read(keys.ranges));
  const dates = object(read(keys.dates));
  const from = numeric(dates.from),
    to = numeric(dates.to);
  const period = numeric(read(keys.period)),
    backup = numeric(read(keys.backup));
  const settings: Settings = {
    units: { ...initialUnits },
    custom: {},
    ranges: {},
    period: periods.find((p) => p === period) ?? periods[0],
    isStatic: read(keys.isStatic) === true,
    dates:
      Number.isFinite(new Date(from).getTime()) &&
      Number.isFinite(new Date(to).getTime()) &&
      from <= to
        ? { from, to }
        : { from: now - 15000, to: now },
    backup: backups.find((p) => p === backup) ?? 0,
  };
  for (const { id } of measurements) {
    const alias = id === "TEMP" ? "TMP" : id === "pH" ? "PH" : id;
    const selected =
      units[id].find((u) => u === savedUnits[id]) ?? units[id].find((u) => u === savedUnits[alias]);
    if (selected)
      Object.assign(settings.units, { [id]: selected, ...(id === "pH" ? { PH: selected } : {}) });
    settings.custom[id] = (custom[id] ?? custom[alias]) === true;
    const group = defaults(id);
    const stored = object(ranges[id] ?? ranges[alias]);
    for (const [name, pair] of Object.entries(group)) {
      const saved = object(stored[name]);
      for (const field of ["min", "max"] as const) {
        const v = saved[field];
        if ((typeof v === "number" || typeof v === "string") && Number.isFinite(numeric(v)))
          pair[field] = v;
      }
    }
    settings.ranges[id] = group;
  }
  return settings;
}

// Merge only the supported projection so fields owned by other builds survive.
function overlay(previous: unknown, next: unknown): unknown {
  if (!record(next)) return next;
  const result = { ...object(previous) };
  for (const [key, value] of Object.entries(next)) result[key] = overlay(result[key], value);
  return result;
}
function persist(key: string, value: unknown) {
  try {
    const existing = localStorage.getItem(key);
    let previous: unknown;
    try {
      previous = existing && JSON.parse(existing);
    } catch {
      /* Explicit save can repair malformed records. */
    }
    localStorage.setItem(key, JSON.stringify(overlay(previous, value)));
    return true;
  } catch {
    return false;
  }
}

export function createSettings() {
  let defaults = readSettings();
  let current = defaults;
  const listeners = new Set<() => void>();
  function publish(next: Settings) {
    current = next;
    for (const listener of listeners) listener();
  }
  function save(next: Settings, write: Field[] = fields) {
    let persisted = true;
    const applied = { ...current };
    for (const field of write) {
      const value = next[field];
      if (field === "ranges" || field === "custom") {
        const changes = Object.fromEntries(
          measurements
            .filter(
              ({ id }) => JSON.stringify(next[field][id]) !== JSON.stringify(defaults[field][id]),
            )
            .map(({ id }) => [id, next[field][id]]),
        );
        if (Object.keys(changes).length)
          Object.assign(applied, { [field]: { ...current[field], ...changes } });
      } else if (JSON.stringify(value) !== JSON.stringify(defaults[field]))
        Object.assign(applied, { [field]: value });
      if (!persist(keys[field], serialized(next, field))) persisted = false;
    }
    defaults = next;
    publish(applied);
    return persisted;
  }
  return {
    initialize() {
      for (const field of fields) {
        try {
          if (localStorage.getItem(keys[field]) === null) {
            const value =
              field === "dates" ? { from: null, to: null } : serialized(defaults, field);
            localStorage.setItem(keys[field], JSON.stringify(value));
          }
        } catch {
          /* The in-memory defaults remain available. */
        }
      }
    },
    getDefaults: () => defaults,
    getCurrent: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    save: (next: Settings) => save(next),
    update(changes: Partial<Omit<Settings, "backup">>) {
      publish({ ...current, ...changes });
    },
    selectUnit(id: Measurement, unit: Unit) {
      const next = changeUnit(current, id, unit);
      if (next !== current) publish({ ...next, custom: { ...next.custom, [id]: true } });
    },
    saveListAxis(id: Measurement, ranges: Settings["ranges"]) {
      const range = ranges[id];
      if (!range || !defaults.ranges[id]) return false;
      return save(
        {
          ...defaults,
          custom: { ...defaults.custom, [id]: true },
          ranges: { ...defaults.ranges, [id]: range },
        },
        ["custom", "ranges"],
      );
    },
    saveTab(id: Measurement) {
      if (!current.ranges[id]) return false;
      const next = changeUnit(defaults, id, current.units[id]);
      next.period = current.period;
      next.custom = { ...defaults.custom, [id]: current.custom[id] ?? false };
      if (current.custom[id]) next.ranges = { ...defaults.ranges, [id]: current.ranges[id] };
      const write: Field[] = ["units", "custom", "period"];
      if (current.custom[id]) write.push("ranges");
      return save(next, write);
    },
  };
}
export type SettingsStore = ReturnType<typeof createSettings>;
