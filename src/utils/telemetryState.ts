import { config } from "../config";
import type { TelemetryConfig } from "../config/types";
import type { Rules } from "./averaging";
import type { Coverage, Streams } from "../svc/chartHistory";
import { formatTelemetry, formatHistory, type Point } from "./formatTelemetry";
import { LiveStream, type Reading } from "./liveStream";
import { liveWindow, TimeQueue } from "./liveWindow";
import { metricUnit, paramByProperty, type Units } from "./registry";
import type { Property } from "./telemetryProperties";
import {
  historyStreams,
  futureDeviceTime,
  liveSamples,
  record,
  timed,
  type Board,
  type Timed,
} from "./telemetryRows";

interface State {
  selection: Board | null;
  generation: number;
  mode: "live" | "static";
  periodMs: number;
  units: Units;
  opticalClock?: number | undefined;
  latestLiveTime: number | null;
  latestHistoryTime: number | null;
  window: { from: number; to: number } | null;
}
export type Action =
  | { type: "select"; selection: Board | null }
  | { type: "mode"; mode: State["mode"] }
  | { type: "period"; periodMs: number }
  | { type: "units"; units: Units }
  | { type: "reset" | "refresh" | "flush" | "tick" | "replay" }
  | {
      type: "backfill";
      generation: number;
      periodMs: number;
      streams: Streams;
      status: ReadonlyMap<Property, Coverage>;
      from: number;
      to: number;
    }
  | { type: "history"; generation: number; results: unknown }
  | { type: "live"; generation: number; wire: unknown };

const empty: Point[] = [];
Object.freeze(empty);
type Stream = {
  property: Property;
  live: LiveStream;
  history: TimeQueue<Timed>;
  projection?: TimeQueue<Point> | undefined;
  historyEnd: number;
  historyChannels?: Map<string, Reading>;
  points?: Point[] | undefined;
};
function valid(p: Point) {
  const id = p.sample.property;
  if (p.spectrum) return p.spectrum.some((c) => c.value !== null);
  if (id === "ACC") return Object.values(p.values).some(Number.isFinite);
  return Number.isFinite(p.values[paramByProperty[id]]);
}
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
  policy?: Pick<TelemetryConfig, "liveTimeline" | "opticalPersistenceMs">;
  now?: () => number;
}) {
  const clock = options.now ?? Date.now;
  const { liveTimeline, opticalPersistenceMs } = options.policy ?? config;
  const streams = new Map<Property, Stream>();
  const reductions = new Map<
    Property,
    {
      from: number;
      to: number;
      status: Coverage;
      first?: number | undefined;
      last?: number | undefined;
    }
  >();
  let latest: number | null = null;
  let lastClock = clock();
  let issues = diagnostics();
  let state: State = {
    selection: null,
    generation: 0,
    mode: "live",
    periodMs: validatePeriod(options.periodMs),
    units: {},
    latestLiveTime: null,
    latestHistoryTime: null,
    window: null,
  };

  function bounds(now: number) {
    return state.mode === "live" && state.selection
      ? liveWindow(liveTimeline, now, latest ?? state.latestHistoryTime, state.periodMs)
      : null;
  }
  function reset() {
    streams.clear();
    reductions.clear();
    latest = null;
    lastClock = clock();
    issues = diagnostics();
    state = {
      ...state,
      generation: state.generation + 1,
      opticalClock: undefined,
      latestLiveTime: null,
      latestHistoryTime: null,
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
        history: new TimeQueue<Timed>((p) => p.deviceTime),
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
    if (futureDeviceTime(time, now, state.periodMs)) {
      issues.future++;
      return;
    }
    const domain = bounds(now);
    const left = domain?.from ?? -Infinity;
    if (time < left && time <= (domain?.to ?? -Infinity) - opticalPersistenceMs) {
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

  function expire(channels: Map<string, Reading>, to: number) {
    for (const [field, reading] of channels)
      if (to - reading.deviceTime >= opticalPersistenceMs) channels.delete(field);
  }
  function rewindHolds(channels: Map<string, Reading>, queue: TimeQueue<Timed>, to: number) {
    if (!queue.length) return;
    const first = queue.at(queue.first).deviceTime;
    for (const [field, reading] of channels)
      if (reading.deviceTime > to && reading.deviceTime >= first) channels.delete(field);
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
      rebuild || rewind || window?.to !== state.window?.to || latest !== state.latestLiveTime;
    let optical = false;
    for (const s of streams.values()) {
      const rule = options.preferences.rules[s.property];
      // A newer optical hold would otherwise mask older retained observations on rewind.
      // Only drop holds we can recover later from the original queues.
      if (rewind) {
        rewindHolds(s.live.channels, s.live.raw, to);
        if (s.historyChannels) rewindHolds(s.historyChannels, s.history, to);
      }
      const liveChanged = s.live.advance(now, from, to, state.periodMs, rule, rebuild || rewind);
      const previous = s.historyEnd;
      if (rewind || rebuild || to < (state.window?.to ?? -Infinity)) s.historyEnd = s.history.first;
      const first = s.historyEnd;
      while (s.historyEnd < s.history.end && s.history.at(s.historyEnd).deviceTime <= to)
        s.historyEnd++;
      // Newest first avoids allocating superseded holds for a dense backfill.
      if (s.historyChannels) {
        for (let i = s.historyEnd - 1; i >= first; i--) {
          const row = s.history.at(i);
          if (to - row.deviceTime >= opticalPersistenceMs) break;
          s.live.hold(row, s.historyChannels);
        }
      }
      if (s.live.channels.size) expire(s.live.channels, to);
      if (s.historyChannels) expire(s.historyChannels, to);
      if (s.live.channels.size || s.historyChannels?.size) optical = true;
      const historyTrimmed =
        s.history.length > 0 &&
        s.history.at(s.history.first).deviceTime < from &&
        s.history.trim(from);
      if (historyTrimmed) s.projection?.trim(from);
      s.historyEnd = Math.max(s.history.first, s.historyEnd);
      if (liveChanged || historyTrimmed || s.historyEnd !== previous) {
        s.points = undefined;
        changed = true;
      }
    }
    const opticalClock = optical ? to : undefined;
    if (changed || state.opticalClock !== opticalClock)
      state = { ...state, window, latestLiveTime: latest, opticalClock };
  }

  function merge(results: Streams) {
    if (state.mode === "static") streams.clear();
    let high = state.mode === "static" ? null : state.latestHistoryTime;
    const ceiling = state.mode === "live" ? clock() + state.periodMs : Infinity;
    // Replace each reduction as a unit. Interleaving two limits or ranges could
    // present multiple aggregates over the same measurements.
    for (const [property, rows] of results) {
      const s = getStream(property);
      const sorted = rows.filter((r) => r.deviceTime <= ceiling);
      if (sorted.length) high = Math.max(high ?? sorted[0]!.deviceTime, sorted[0]!.deviceTime);
      s.history = new TimeQueue<Timed>((p) => p.deviceTime);
      for (let i = sorted.length - 1; i >= 0; i--) s.history.push(sorted[i]!);
      s.projection = undefined;
      s.historyEnd = 0;
      if (property === "ABS" || property === "T90" || property === "UV")
        s.historyChannels = new Map();
      s.points = undefined;
    }
    state = { ...state, latestHistoryTime: high };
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
          if (metricUnit(s.property, state.units) === metricUnit(s.property, action.units))
            continue;
          s.live.invalidateUnits();
          s.projection = undefined;
          s.points = undefined;
        }
        state = { ...state, units: action.units };
        break;
      case "history":
        if (action.generation === state.generation && state.selection && record(action.results))
          merge(historyStreams(action.results, state.selection));
        break;
      case "backfill":
        if (
          action.generation !== state.generation ||
          state.mode !== "live" ||
          state.periodMs !== action.periodMs ||
          !state.selection
        )
          break;
        for (const [p, status] of action.status) {
          const rows = action.streams.get(p);
          reductions.set(p, {
            from: action.from,
            to: action.to,
            status,
            first: rows?.at(-1)?.deviceTime,
            last: rows?.[0]?.deviceTime,
          });
        }
        merge(action.streams);
        break;
      case "live":
        if (state.mode === "live" && state.selection && action.generation === state.generation)
          ingest(action.wire, state.selection);
        break;
    }
    return state;
  }

  function projection(s: Stream) {
    if (!s.projection) {
      s.projection = new TimeQueue<Point>((p) => p.timestamp);
      for (const point of formatHistory(s.history.slice().reverse(), state.units))
        s.projection.push(point);
    }
    return s.projection;
  }
  function readPoints(boardId: string, property: Property) {
    const s = state.selection?.boardId === boardId ? streams.get(property) : undefined;
    if (!s) return empty;
    if (s.points) return s.points;
    const { live } = s;
    const count = s.historyEnd - s.history.first;
    if (!count) {
      const { display, tail } = live;
      if (!display.length && !tail) return (s.points = empty);
      return (s.points = live.vector(state.units));
    }
    const history = projection(s);
    const historyEnd = history.first + count;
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
        if (
          i >= live.released ||
          live.raw.at(i).deviceTime !== point.timestamp ||
          !valid(formatTelemetry(live.raw.at(i), state.units))
        )
          points.push(point);
      }
    }
    function append(point: Point) {
      historyUntil(point.timestamp);
      if (h < historyEnd && history.at(h).timestamp === point.timestamp) {
        const old = history.at(h++);
        if (!valid(point) && valid(old)) point = old;
      }
      points.push(point);
    }
    for (let i = live.display.first; i < live.display.end; i++)
      append(live.project(live.display.at(i), state.units));
    if (live.tail) append(live.project(live.tail, state.units));
    historyUntil(Infinity);
    return (s.points = points);
  }
  return {
    get state(): Readonly<State> {
      return state;
    },
    dispatch,
    readPoints,
    // The list legend needs presence, never a projection of a hidden stream.
    hasPoints(boardId: string, property: Property) {
      const stream = state.selection?.boardId === boardId ? streams.get(property) : undefined;
      return (
        !!stream &&
        (stream.historyEnd > stream.history.first ||
          stream.live.display.length > 0 ||
          !!stream.live.tail)
      );
    },
    *prepare(property: Property) {
      const stream = streams.get(property);
      if (stream && !stream.points) yield* stream.live.prepare(state.units);
    },
    diagnostics: () => ({ ...issues }),
    // A3 input. The observed extent cannot establish completeness between packets.
    coverage(property?: Property) {
      const q = property && streams.get(property)?.live.raw;
      const first = q?.length ? q.at(q.first).deviceTime : null;
      const last = q?.length ? q.at(q.end - 1).deviceTime : null;
      const w = state.window;
      return {
        boardId: state.selection?.boardId,
        generation: state.generation,
        first,
        last,
        historical: property && reductions.get(property),
        window: w,
        missingPrefix:
          w && (first === null || first > w.from)
            ? { from: w.from, to: Math.min(w.to, first ?? w.to) }
            : null,
      };
    },
    wavelength(property: Property, field: string) {
      const stream = streams.get(property);
      const at = state.window?.to;
      if (!stream || at === undefined) return;
      const live = stream.live.channels.get(field);
      const history = stream.historyChannels?.get(field);
      if (
        history &&
        history.deviceTime <= at &&
        (!live || live.deviceTime > at || history.deviceTime > live.deviceTime)
      )
        return history;
      return live && live.deviceTime <= at ? live : undefined;
    },
    *activeStreams() {
      if (!state.selection) return;
      for (const s of streams.values())
        if (
          s.live.raw.length ||
          s.history.length ||
          s.live.channels.size ||
          s.historyChannels?.size
        )
          yield { ...state.selection, property: s.property };
    },
    // Diagnostic snapshots materialize contributors on demand only.
    read(source: Board, property: Property) {
      const s = state.selection?.boardId === source.boardId ? streams.get(property) : undefined;
      const history = s?.history.length ? projection(s) : undefined;
      const live = s?.live;
      const groups = live?.display.slice() ?? [];
      if (live?.tail) groups.push(live.tail);
      const display = groups.map((g) => ({
        point: live!.project(g, state.units),
        measurements: g.measurements,
        contributors: live!.raw.slice(g.first, g.end),
      }));
      return {
        raw: live?.raw.slice().reverse() ?? [],
        display,
        history:
          history && s
            ? history.slice(history.first, history.first + s.historyEnd - s.history.first)
            : [],
        pending: live?.pending ?? 0,
      };
    },
  };
}
