import dictionary from "../../docs/averaging-defaults.json";
import { allTelemetry, type Property } from "./telemetryProperties";
import { record, type Timed, type Wire } from "./telemetryRows";

export const storageKey = "ezmems.telemetry.averaging.v1";
interface Settings {
  mode: "mean" | "raw";
  bufferMs: number;
  targetPoints: number;
  minRetentionMs: number;
  historyGapMs: number;
  spectrumGapMs?: number;
  tileBuckets?: number;
}
export type Rule = Readonly<Settings & { fields: readonly string[] }>;
export type Rules = Readonly<Record<Property, Rule>>;
type Changes = Partial<Settings>;
type Overrides = Partial<Record<Property, Changes>>;
export const defaults: Rules = Object.fromEntries<Rule>(
  allTelemetry.map((property): [Property, Rule] => {
    const { mode, ...config } = dictionary.properties[property];
    if (mode !== "mean") throw new Error("Invalid averaging default");
    return [property, { ...dictionary.defaults, ...config, mode }];
  }),
) as Rules;
const keys = [
  "bufferMs",
  "targetPoints",
  "minRetentionMs",
  "historyGapMs",
  "spectrumGapMs",
  "tileBuckets",
] as const;
function sanitize(input: unknown) {
  const overrides: Overrides = {};
  if (!record(input)) return overrides;
  for (const p of allTelemetry) {
    const entry = input[p];
    if (!Object.hasOwn(input, p) || !record(entry)) continue;
    const delta: Changes = {};
    if (Object.hasOwn(entry, "mode") && entry.mode === "raw") delta.mode = "raw";
    for (const key of keys) {
      if (!Object.hasOwn(entry, key) || !Object.hasOwn(defaults[p], key)) continue;
      const value = entry[key];
      const min = key === "bufferMs" || key === "targetPoints" || key === "tileBuckets" ? 1 : 0;
      if (
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= min &&
        value <= 2147483647 &&
        value !== defaults[p][key]
      )
        delta[key] = value;
    }
    if (Object.keys(delta).length) overrides[p] = delta;
  }
  return overrides;
}
function parse(json: string | null) {
  if (json === null) return {};
  try {
    const data: unknown = JSON.parse(json);
    if (record(data) && data.version === dictionary.version) return sanitize(data.properties);
  } catch {
    /* Malformed storage is equivalent to no overrides. */
  }
  return {};
}
function compile(overrides: Overrides) {
  const rules = { ...defaults };
  for (const p of allTelemetry) if (overrides[p]) rules[p] = { ...defaults[p], ...overrides[p] };
  return rules;
}
export function averagingPreferences(host: Window = window, changed?: () => void) {
  let overrides: Overrides = {};
  try {
    overrides = parse(host.localStorage.getItem(storageKey));
  } catch {
    /* Storage disabled. */
  }
  let rules = compile(overrides);
  function update(next: Overrides) {
    if (JSON.stringify(next) === JSON.stringify(overrides)) return;
    const compiled = compile(next);
    for (const p of allTelemetry)
      if (JSON.stringify(next[p]) === JSON.stringify(overrides[p])) compiled[p] = rules[p];
    overrides = next;
    rules = compiled;
    changed?.();
  }
  function refresh(event: StorageEvent) {
    if (event.key !== null && event.key !== storageKey) return;
    if (event.storageArea && event.storageArea !== host.localStorage) return;
    update(parse(event.newValue));
  }
  host.addEventListener("storage", refresh);
  return {
    get rules() {
      return rules;
    },
    dispose() {
      host.removeEventListener("storage", refresh);
    },
    set(property: Property, patch: Changes | null) {
      const next = sanitize({
        ...overrides,
        [property]: patch === null ? {} : { ...overrides[property], ...patch },
      });
      if (JSON.stringify(next) === JSON.stringify(overrides)) return;
      update(next);
      try {
        if (Object.keys(next).length)
          host.localStorage.setItem(
            storageKey,
            JSON.stringify({ version: dictionary.version, properties: next }),
          );
        else host.localStorage.removeItem(storageKey);
      } catch {
        /* Keep the in-memory choices. */
      }
    },
  };
}
export function batchPolicy(rule: Rule, periodMs: number) {
  const interval = periodMs / rule.targetPoints;
  const average = rule.mode === "mean" && interval > rule.bufferMs;
  return { average, span: average ? interval : rule.bufferMs };
}
// Chronological input. Accumulate newest first as in the original descending batch.
export function means(rows: readonly Timed[], rule: Rule): Wire {
  const newest = rows.at(-1)!.wire;
  const sums: Record<string, number | null> = {};
  for (const field of rule.fields) if (Object.hasOwn(newest, field)) sums[field] = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    const wire = rows[i]!.wire;
    for (const field of rule.fields) {
      const sum = sums[field];
      if (sum == null) continue;
      const value = wire[field];
      sums[field] = typeof value === "number" && Number.isFinite(value) ? sum + value : null;
    }
  }
  for (const field of rule.fields) {
    const sum = sums[field];
    if (sum != null) sums[field] = sum / rows.length;
  }
  return sums;
}
export function temperatureBuckets(points: readonly Timed[], periodMs: number, rule: Rule) {
  const result = new Map<number, Timed>();
  if (!rule.tileBuckets || !(periodMs > 0)) return result;
  const width = periodMs / rule.tileBuckets;
  for (const point of points) {
    const key = Math.floor(point.deviceTime / width);
    if (point.deviceTime > (result.get(key)?.deviceTime ?? -Infinity)) result.set(key, point);
  }
  return result;
}
