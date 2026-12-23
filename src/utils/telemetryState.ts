import { batchPolicy, means, type Rules, type Rule } from "./averaging";
import { bridgeGaps, formatTelemetry, type Point } from "./formatTelemetry";
import type { Units } from "./registry";
import type { Property } from "./telemetryProperties";
import {
  historyStreams,
  liveSamples,
  record,
  timed,
  type Board,
  type Timed,
  type Wire,
} from "./telemetryRows";

interface State {
  selection: Board | null;
  generation: number;
  mode: "live" | "static";
  periodMs: number;
  units: Units;
  updatedTS: number | null;
  updatedPropName: Property | null;
  latestHistoryTS: number | null;
}
export type Action =
  | { type: "select"; selection: Board | null }
  | { type: "mode"; mode: State["mode"] }
  | { type: "period"; periodMs: number }
  | { type: "units"; units: Units }
  | { type: "reset" | "refresh" | "resetPending" }
  | { type: "history"; generation: number; results: unknown }
  | { type: "live"; generation: number; wire: unknown };

interface Display {
  point: Point;
  measurements?: Wire;
  contributors?: readonly Timed[];
}
// Append chronologically. Release expired references and compact only after
// consuming at least half of the backing array.
class WindowRows<T> {
  private data: (T | undefined)[] = [];
  private start = 0;
  constructor(private time: (row: T) => number) {}
  push(row: T) {
    this.data.push(row);
  }
  trim(before: number) {
    const previous = this.start;
    while (this.start < this.data.length && this.time(this.data[this.start]!) < before)
      this.data[this.start++] = undefined;
    const changed = previous !== this.start;
    if (this.start && this.start * 2 >= this.data.length) {
      this.data = this.data.slice(this.start);
      this.start = 0;
    }
    return changed;
  }

  *values() {
    for (let i = this.start; i < this.data.length; i++) yield this.data[i]!;
  }
}
function stream(property: Property) {
  return {
    property,
    high: -Infinity,
    points: undefined as Point[] | undefined,
    raw: new WindowRows<Timed>((r) => r.deviceTimestamp),
    display: new WindowRows<Display>((d) => d.point.timestamp),
    pending: [] as Timed[],
    rule: null as Rule | null,
  };
}
type Stream = ReturnType<typeof stream>;
function rebuild(s: Stream, units: Units, rule: Rule) {
  s.points = undefined;
  const display = [...s.display.values()];
  const points = display.map(
    (d) => (d.point = formatTelemetry(d.point.sample, units, d.measurements)),
  );
  bridgeGaps(points, rule);
}
function validatePeriod(period: number) {
  if (!Number.isFinite(period) || period <= 0) throw new RangeError("Invalid telemetry period");
  return period;
}
// Own mutable buffers outside React. The reducer publishes fresh metadata on
// completed batches. Dispatch once per event, never from render.
export function createTelemetryStore(options: {
  periodMs: number;
  preferences: { readonly rules: Rules };

  retentionScope: "board" | "stream";
}) {
  const streams = new Map<Property, Stream>();
  let state: State = {
    selection: null,
    generation: 0,
    mode: "live",
    periodMs: validatePeriod(options.periodMs),
    units: {},
    updatedTS: null,
    updatedPropName: null,
    latestHistoryTS: null,
  };
  function reset(next: State) {
    streams.clear();
    return {
      ...next,
      generation: next.generation + 1,
      updatedTS: null,
      updatedPropName: null,
      latestHistoryTS: null,
    };
  }
  function getStream(key: Property) {
    let s = streams.get(key);
    if (!s) {
      s = stream(key);
      streams.set(key, s);
    }
    return s;
  }
  function threshold(s: Stream, latest: number, period: number) {
    const rule = s.rule ?? options.preferences.rules[s.property];
    return (
      (options.retentionScope === "board" ? latest : s.high) - Math.max(period, rule.minRetentionMs)
    );
  }
  function prune(latest: number, period: number) {
    for (const [key, s] of streams) {
      const before = threshold(s, latest, period);
      s.raw.trim(before);
      if (s.display.trim(before)) s.points = undefined;
      if (s.pending.length && s.pending[0]!.deviceTimestamp < before) {
        s.pending = s.pending.filter((r) => r.deviceTimestamp >= before);
        if (!s.pending.length) s.rule = null;
      }
      // Keep the high-water mark across period expansion, until an explicit reset.
      if (s.high === -Infinity && !s.pending.length) streams.delete(key);
    }
  }
  function append(row: Timed, current: State) {
    const key = row.property;
    const existing = streams.get(key);
    if (
      !existing &&
      options.retentionScope === "board" &&
      current.updatedTS !== null &&
      row.deviceTimestamp <
        current.updatedTS -
          Math.max(current.periodMs, options.preferences.rules[row.property].minRetentionMs)
    )
      return current;
    const s = existing ?? getStream(key);
    const time = row.deviceTimestamp;
    const before = threshold(s, current.updatedTS ?? time, current.periodMs);
    if (time <= s.high || time < before || time <= (s.pending.at(-1)?.deviceTimestamp ?? -Infinity))
      return current;
    const rule = (s.rule ??= options.preferences.rules[row.property]);
    s.pending.push(row);
    const policy = batchPolicy(rule, current.periodMs);
    if (time - s.pending[0]!.deviceTimestamp < policy.span) return current;
    const latest = Math.max(current.updatedTS ?? time, time);
    const cutoff = Math.max(before, time - Math.max(current.periodMs, rule.minRetentionMs));
    const rows =
      s.pending[0]!.deviceTimestamp < cutoff
        ? s.pending.filter((r) => r.deviceTimestamp >= cutoff)
        : s.pending;
    s.high = time;
    s.pending = [];
    s.rule = null;
    for (const raw of rows) s.raw.push(raw);
    s.points = undefined;
    if (policy.average) {
      const measurements = means(rows, rule);
      s.display.push({
        point: formatTelemetry(row, current.units, measurements),
        measurements,
        contributors: rows,
      });
    } else for (const raw of rows) s.display.push({ point: formatTelemetry(raw, current.units) });
    prune(latest, current.periodMs);
    return { ...current, updatedTS: latest, updatedPropName: row.property };
  }
  function merge(results: Wire, selection: Board) {
    const incoming = historyStreams(results, selection);
    if (state.mode === "static") streams.clear();
    let latest: number | null = state.mode === "static" ? null : state.updatedTS;
    let updated: Property | null = null;
    for (const [key, rows] of incoming) {
      const first = rows[0]!;
      const s = getStream(key);
      const raw = new Map<number, Timed>();
      for (const r of s.raw.values()) raw.set(r.deviceTimestamp, r);
      const shown = [...s.display.values()].map((d) => ({
        ...d,
        point: formatTelemetry(d.point.sample, state.units, d.measurements),
      }));
      // History closes the overlapping portion of a pending batch. Keep those live
      // rows at original precision and start the next average above the history head.
      if (s.pending.length && s.pending[0]!.deviceTimestamp <= first.deviceTimestamp) {
        for (const row of s.pending) {
          if (row.deviceTimestamp > first.deviceTimestamp) break;
          raw.set(row.deviceTimestamp, row);
          shown.push({ point: formatTelemetry(row, state.units) });
        }
        s.pending = s.pending.filter((row) => row.deviceTimestamp > first.deviceTimestamp);
        if (!s.pending.length) s.rule = null;
      }
      s.high = Math.max(s.high, first.deviceTimestamp);
      for (const row of rows) {
        if (raw.has(row.deviceTimestamp)) continue;
        raw.set(row.deviceTimestamp, row);
        shown.push({ point: formatTelemetry(row, state.units) });
      }

      latest = Math.max(latest ?? s.high, s.high);
      updated ??= s.property;
      s.raw = new WindowRows((r) => r.deviceTimestamp);
      for (const row of [...raw.values()].sort((a, b) => a.deviceTimestamp - b.deviceTimestamp))
        s.raw.push(row);
      s.points = undefined;
      s.display = new WindowRows((d) => d.point.timestamp);
      for (const item of shown.sort((a, b) => a.point.timestamp - b.point.timestamp))
        s.display.push(item);
      bridgeGaps(
        shown.map((d) => d.point),
        options.preferences.rules[s.property],
      );
    }
    if (latest !== null) prune(latest, state.periodMs);
    return {
      ...state,
      updatedTS: latest,
      latestHistoryTS: latest,
      updatedPropName: updated ?? (state.mode === "static" ? null : state.updatedPropName),
    };
  }
  function reduce(action: Action): State {
    switch (action.type) {
      case "select": {
        const a = action.selection,
          b = state.selection;
        return a?.boardId === b?.boardId ? state : reset({ ...state, selection: a });
      }
      case "mode":
        return state.mode === action.mode ? state : reset({ ...state, mode: action.mode });
      case "reset":
        return reset(state);
      case "resetPending":
      case "refresh":
        for (const s of streams.values()) {
          s.pending = [];
          s.rule = null;
        }
        return action.type === "refresh" ? { ...state, generation: state.generation + 1 } : state;
      case "period": {
        const periodMs = validatePeriod(action.periodMs);
        if (state.updatedTS !== null) prune(state.updatedTS, periodMs);
        return { ...state, periodMs };
      }
      case "units":
        for (const s of streams.values())
          rebuild(s, action.units, options.preferences.rules[s.property]);
        return { ...state, units: action.units };
      case "history":
        return action.generation === state.generation && state.selection && record(action.results)
          ? merge(action.results, state.selection)
          : state;
      case "live": {
        if (state.mode !== "live" || !state.selection || action.generation !== state.generation)
          return state;
        let next = state;
        for (const row of liveSamples(action.wire, state.selection))
          if (timed(row)) next = append(row, next);
        return next;
      }
    }
  }
  return {
    get state(): Readonly<State> {
      return state;
    },
    dispatch(action: Action) {
      state = reduce(action);
      return state;
    },
    *activeStreams() {
      for (const s of streams.values()) {
        const row = s.raw.values().next().value ?? s.pending[0];
        if (row)
          yield {
            boardId: row.boardId,

            property: s.property,
          };
      }
    },
    // Materialize snapshots only on explicit reads, never during sample ingestion.
    readPoints(boardId: string, property: Property) {
      const stream = state.selection?.boardId === boardId ? streams.get(property) : undefined;
      return stream
        ? (stream.points ??= Array.from(stream.display.values(), (item) => item.point))
        : [];
    },
    read(source: Board, property: Property) {
      const s = state.selection?.boardId === source.boardId ? streams.get(property) : undefined;
      return {
        raw: s ? [...s.raw.values()].reverse() : [],
        display: s ? [...s.display.values()] : [],
        pending: s?.pending.length ?? 0,
      };
    },
  };
}
