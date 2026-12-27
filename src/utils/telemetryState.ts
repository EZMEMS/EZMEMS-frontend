import { config } from "../config";
import type { TelemetryConfig } from "../config/types";
import type { Rules } from "./averaging";
import { formatHistory, type Point } from "./formatTelemetry";
import { LiveStream } from "./liveStream";
import { liveWindow, TimeQueue } from "./liveWindow";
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
  latestHistoryTS: number | null;
  window: { from: number; to: number } | null;
}
export type Action =
  | { type: "select"; selection: Board | null }
  | { type: "mode"; mode: State["mode"] }
  | { type: "period"; periodMs: number }
  | { type: "units"; units: Units }
  | { type: "reset" | "refresh" | "flush" | "tick" | "replay" }
  | { type: "history"; generation: number; results: unknown }
  | { type: "live"; generation: number; wire: unknown };

type Stream = {
  property: Property;
  live: LiveStream;
  history: TimeQueue<Point>;
  historyEnd: number;
  points?: Point[] | undefined;
};
function validatePeriod(period: number) {
  if (!Number.isFinite(period) || period <= 0) throw new RangeError("Invalid telemetry period");
  return period;
}
function diagnostics() {
  return {
    invalid: 0,
    outside: 0,
    future: 0,
    late: 0,
    duplicate: 0,
    conflict: 0,
    overflow: 0,
    pcRegressions: 0,
  };
}

// Keep one shared projection per message, including field presence and scalar diagnostics.
// In particular, don't pin arbitrary backend objects or duplicate the frame per metric.
function compact(rows: Timed[], rules: Rules) {
  const wire = rows[0]!.wire;
  const fields: Record<string, unknown> = {};
  function copy(key: string) {
    if (!Object.hasOwn(wire, key)) return;
    const v = wire[key];
    fields[key] = typeof v === "object" && v !== null ? NaN : v;
  }
  for (const key of ["BOARD_ID", "SENSOR_ID", "UT64", "ts", "status", "BOARD_STATUS"]) copy(key);
  for (const row of rows) {
    for (const field of rules[row.property].fields) copy(field);
    if (row.property === "FLW" || row.property === "PRS") copy(row.property + "_INDICATOR");
    row.wire = fields;
  }
}

export function createTelemetryStore(options: {
  periodMs: number;
  preferences: { readonly rules: Rules };
  policy?: TelemetryConfig;
  acceptsLiveSource?: (wire: Wire) => boolean;
  now?: () => number;
}) {
  const clock = options.now ?? Date.now;
  const { liveTimeline, opticalPersistenceMs } = options.policy ?? config;
  const streams = new Map<Property, Stream>();
  let latest: number | null = null;
  let lastClock = clock();
  let issues = diagnostics();
  let state: State = {
    selection: null,
    generation: 0,
    mode: "live",
    periodMs: validatePeriod(options.periodMs),
    units: {},
    updatedTS: null,
    latestHistoryTS: null,
    window: null,
  };

  function bounds(now: number) {
    return state.mode === "live" && state.selection
      ? liveWindow(liveTimeline, now, latest ?? state.latestHistoryTS, state.periodMs)
      : null;
  }
  function reset() {
    streams.clear();
    latest = null;
    lastClock = clock();
    issues = diagnostics();
    state = {
      ...state,
      generation: state.generation + 1,
      updatedTS: null,
      latestHistoryTS: null,
      window: null,
    };
    state.window = bounds(lastClock);
  }
  function getStream(property: Property) {
    let s = streams.get(property);
    if (!s) {
      s = {
        property,
        live: new LiveStream(property, options.preferences.rules[property]),
        history: new TimeQueue<Point>((p) => p.timestamp),
        historyEnd: 0,
      };
      streams.set(property, s);
    }
    return s;
  }

  function ingest(wire: unknown, selection: Board) {
    const samples = liveSamples(wire, selection);
    if (!samples.length) return;
    const rows = samples.filter(timed);
    if (!rows.length) {
      issues.invalid++;
      return;
    }
    const time = rows[0]!.deviceTime;
    const now = clock();
    // A synchronized device can lead the *display*. Reject implausible forward
    // jumps before they can evict a freeze window. Never infer a reset from lag.
    if (time > now + state.periodMs || time > 8640000000000000) {
      issues.future++;
      return;
    }
    const left = bounds(now)?.from ?? -Infinity;
    if (time < left && time <= now - opticalPersistenceMs) {
      issues.outside++;
      return;
    }
    compact(rows, options.preferences.rules);
    const delay = liveTimeline.mode === "continuous" ? liveTimeline.delayMs : 0;
    // Per metric safety ceiling above the entire supported aggregate workload.
    const limit = Math.ceil(((2 * state.periodMs + delay + 1000) * 64) / 1000);
    for (const row of rows) {
      if (time < left) {
        issues.outside++;
        if (row.property === "ABS" || row.property === "T90" || row.property === "UV")
          getStream(row.property).live.hold(row);
        continue;
      }
      const s = getStream(row.property);
      const result = s.live.admit(row, now, limit);
      if (result !== "accepted") issues[result]++;
      if (result === "late" || result === "accepted") latest = Math.max(latest ?? time, time);
    }
  }

  function publish(rebuild = false) {
    const now = clock();
    const window = bounds(now);
    if (!window && state.mode === "live") return;
    const from = window?.from ?? -Infinity,
      to = window?.to ?? Infinity;
    const rewind = now < lastClock;
    if (rewind) issues.pcRegressions++;
    lastClock = now;
    let changed =
      rebuild || rewind || window?.to !== state.window?.to || latest !== state.updatedTS;
    for (const s of streams.values()) {
      const rule = options.preferences.rules[s.property];
      const liveChanged = s.live.advance(
        now,
        from,
        to,
        state.periodMs,
        state.units,
        rule,
        rebuild || rewind,
      );
      for (const [field, reading] of s.live.channels)
        if (now - reading.deviceTime >= opticalPersistenceMs) s.live.channels.delete(field);
      const historyTrimmed =
        s.history.length > 0 &&
        s.history.at(s.history.first).timestamp < from &&
        s.history.trim(from);
      const previous = s.historyEnd;
      if (rewind || rebuild || to < (state.window?.to ?? -Infinity)) s.historyEnd = s.history.first;
      s.historyEnd = Math.max(s.history.first, s.historyEnd);
      while (s.historyEnd < s.history.end && s.history.at(s.historyEnd).timestamp <= to)
        s.historyEnd++;
      if (liveChanged || historyTrimmed || s.historyEnd !== previous) {
        s.points = undefined;
        changed = true;
      }
    }
    if (changed) state = { ...state, window, updatedTS: latest };
  }

  function merge(results: Wire, selection: Board) {
    if (state.mode === "static") streams.clear();
    let high = state.mode === "static" ? null : state.latestHistoryTS;
    const accept = state.mode === "live" ? options.acceptsLiveSource : undefined;
    for (const [property, rows] of historyStreams(results, selection, accept)) {
      const s = getStream(property);
      const byTime = new Map<number, Timed>();
      const ceiling = state.mode === "live" ? clock() + state.periodMs : Infinity;
      for (const r of rows) if (r.deviceTime <= ceiling) byTime.set(r.deviceTime, r);
      if (!byTime.size) continue;
      for (const p of s.history.slice()) byTime.set(p.timestamp, p.sample);
      const sorted = [...byTime.values()].sort((a, b) => b.deviceTime - a.deviceTime);
      high = Math.max(high ?? sorted[0]!.deviceTime, sorted[0]!.deviceTime);
      s.history = new TimeQueue<Point>((p) => p.timestamp);
      for (const p of formatHistory(sorted, state.units, options.preferences.rules[property]))
        s.history.push(p);
      s.historyEnd = 0;
      s.points = undefined;
    }
    state = { ...state, latestHistoryTS: high };
    publish();
  }

  function dispatch(action: Action) {
    switch (action.type) {
      case "select":
        if (action.selection?.boardId !== state.selection?.boardId) {
          state = { ...state, selection: action.selection };
          reset();
        }
        break;
      case "mode":
        if (action.mode !== state.mode) {
          state = { ...state, mode: action.mode };
          reset();
        }
        break;
      case "reset":
        reset();
        break;
      case "refresh":
        state = { ...state, generation: state.generation + 1 };
        break;
      case "flush":
        for (const s of streams.values()) s.live.release();
        publish();
        break;
      case "period":
        state = { ...state, periodMs: validatePeriod(action.periodMs) };
        publish(true);
        break;
      case "replay":
        publish(true);
        break;
      case "tick":
        if (state.mode === "live" && state.selection) publish();
        break;
      case "units":
        for (const s of streams.values()) {
          s.live.reformat(action.units);
          if (s.history.length) {
            const rows = s.history
              .slice()
              .reverse()
              .map((p) => p.sample);
            s.historyEnd -= s.history.first;
            s.history = new TimeQueue<Point>((p) => p.timestamp);
            for (const p of formatHistory(
              rows,
              action.units,
              options.preferences.rules[s.property],
            ))
              s.history.push(p);
          }
          s.points = undefined;
        }
        state = { ...state, units: action.units };
        break;
      case "history":
        if (action.generation === state.generation && state.selection && record(action.results))
          merge(action.results, state.selection);
        break;
      case "live":
        if (state.mode === "live" && state.selection && action.generation === state.generation)
          ingest(action.wire, state.selection);
        break;
    }
    return state;
  }

  function readPoints(boardId: string, property: Property) {
    const s = state.selection?.boardId === boardId ? streams.get(property) : undefined;
    if (!s) return [];
    if (s.points) return s.points;
    const { live, history, historyEnd } = s;
    if (history.first === historyEnd) {
      const { display, tail } = live;
      const vector = new Array<Point>(display.length + Number(!!tail));
      for (let i = display.first; i < display.end; i++)
        vector[i - display.first] = display.at(i).point;
      if (tail) vector[display.length] = tail.point;
      return (s.points = vector);
    }
    const points: Point[] = [];
    let h = history.first;
    function historyUntil(t: number) {
      while (h < historyEnd && history.at(h).timestamp < t) {
        const point = history.at(h++);
        if (!live.raw.length || point.timestamp < live.raw.at(live.raw.first).deviceTime) {
          points.push(point);
          continue;
        }
        const i = live.raw.lowerBound(point.timestamp);
        if (i >= live.released || live.raw.at(i).deviceTime !== point.timestamp) points.push(point);
      }
    }
    for (let i = live.display.first; i < live.display.end; i++) {
      const point = live.display.at(i).point;
      historyUntil(point.timestamp);
      points.push(point);
    }
    if (live.tail) {
      historyUntil(live.tail.point.timestamp);
      points.push(live.tail.point);
    }
    historyUntil(Infinity);
    return (s.points = points);
  }
  return {
    get state(): Readonly<State> {
      return state;
    },
    dispatch,
    readPoints,
    diagnostics: () => ({ ...issues }),
    // A3 input. The observed extent cannot establish completeness between packets.
    coverage(property: Property) {
      const q = streams.get(property)?.live.raw;
      const first = q?.length ? q.at(q.first).deviceTime : null;
      const last = q?.length ? q.at(q.end - 1).deviceTime : null;
      const w = state.window;
      return {
        boardId: state.selection?.boardId,
        generation: state.generation,
        first,
        last,
        window: w,
        missingPrefix:
          w && (first === null || first > w.from)
            ? { from: w.from, to: Math.min(w.to, first ?? w.to) }
            : null,
      };
    },
    wavelength(property: Property, field: string) {
      const reading = streams.get(property)?.live.channels.get(field);
      return reading &&
        clock() - reading.deviceTime < opticalPersistenceMs &&
        reading.deviceTime <= (state.window?.to ?? -Infinity)
        ? reading
        : undefined;
    },
    *activeStreams() {
      if (!state.selection) return;
      for (const s of streams.values())
        if (s.live.raw.length || s.history.length || s.live.channels.size)
          yield { ...state.selection, property: s.property };
    },
    // Diagnostic snapshots materialize contributors on demand only.
    read(source: Board, property: Property) {
      const s = state.selection?.boardId === source.boardId ? streams.get(property) : undefined;
      const live = s?.live;
      const groups = live?.display.slice() ?? [];
      if (live?.tail) groups.push(live.tail);
      const display = groups.map((g) => ({
        point: g.point,
        measurements: g.measurements,
        contributors: live!.raw.slice(g.first, g.end),
      }));
      return {
        raw: live?.raw.slice().reverse() ?? [],
        display,
        history: s?.history.slice(s.history.first, s.historyEnd) ?? [],
        pending: live?.pending ?? 0,
      };
    },
  };
}
