import {
  opticalReadings,
  spectrumSources,
  type Optical,
  type ChannelReading,
} from "../opticalPresentation";
import { useRef, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useConnections, useSocketSession } from "../../components/WSMgr";
import { useSetting } from "../../context/SettingsContext";
import { config } from "../../config";
import { ApiError } from "../../svc/general";
import { type ChartHistory, type Streams } from "../../svc/chartHistory";
import { type Property } from "../telemetryProperties";
import { formatHistory, type Point } from "../formatTelemetry";
import type { Timed } from "../telemetryRows";

import { metricUnit, propertyByParam, type Units, type TabId } from "../registry";

const formatted = new WeakMap<readonly Timed[], { unit: string | undefined; points: Point[] }>();
function historyPoints(rows: readonly Timed[], units: Units) {
  const old = formatted.get(rows);
  const unit = rows.length ? metricUnit(rows[0]!.property, units) : undefined;
  if (old && old.unit === unit) return old.points;
  const points = formatHistory(rows, units);
  formatted.set(rows, { unit, points });
  return points;
}
export const tabs = config.capabilities.telemetry.tabs.map((tab) => ({
  ...tab,
  properties:
    tab.id === "ABS" || tab.id === "T90" ? [...tab.properties, "UV" as const] : tab.properties,
}));
export type Tab = (typeof tabs)[number];
export const tile = (id: TabId) => id === "grid" || id === "compact";
type Result = { streams?: Streams; error?: string };
function failure(error: unknown) {
  return error instanceof ApiError && error.kind === "invalid-response"
    ? "Historical data unavailable"
    : "Unable to load telemetry from server";
}
function timeFormat(from: number, to: number) {
  const local = (n: number) => n - new Date(n).getTimezoneOffset() * 60000;
  return local(to) - local(from) >= 172800000 ? "DD/MM HH:mm:ss" : "HH:mm:ss";
}

const idle = () => () => {};
const none: readonly Property[] = [];
const tileMetrics: Property[] = config.capabilities.telemetry.graphs.map(
  (g) => propertyByParam[g.param],
);
if (tileMetrics.includes("ABS")) tileMetrics.push("UV");
const backfillMetrics = [...new Set(tabs.flatMap((t) => t.properties))];
type Data = Partial<Record<Property, Point[]>>;
function useMetrics(boardId: string, properties: readonly Property[]) {
  const session = useSocketSession();
  const source = useMemo(() => {
    let previous: Data = {};
    return {
      subscribe: (fn: () => void) => session?.subscribeMetrics(properties, fn) ?? idle(),
      snapshot() {
        if (!session) return previous;
        let next: Data | undefined;
        for (const p of properties) {
          const points = session.readPoints(boardId, p);
          if (points.length ? previous[p] === points : !previous[p]) continue;
          next ??= { ...previous };
          if (points.length) next[p] = points;
          else delete next[p];
        }
        if (next) previous = next;
        return previous;
      },
    };
  }, [session, properties, boardId]);
  return useSyncExternalStore(source.subscribe, source.snapshot);
}

export function useChartData(
  boardId: string,
  tab: Tab,
  cache: ChartHistory,
  visible = true,
  listMetrics: readonly Property[] = none,
) {
  const session = useSocketSession();
  const connections = useConnections();

  const isStatic = useSetting("isStatic");
  const period = useSetting("period");
  const units = useSetting("units");
  const { from, to } = useSetting("dates");
  const subscribe = session?.subscribe ?? idle;
  const generation = useSyncExternalStore(subscribe, () =>
    isStatic ? undefined : session?.getTelemetry().generation,
  );
  const moving = visible && !isStatic && tab.id !== "compact";
  const liveWindow = useSyncExternalStore(moving ? subscribe : idle, () =>
    moving ? session?.getTelemetry().window : null,
  );
  const properties = !visible
    ? none
    : tile(tab.id)
      ? tileMetrics
      : tab.id === "list"
        ? listMetrics
        : tab.id === "ABS" || tab.id === "T90"
          ? spectrumSources[tab.id]
          : tab.properties;
  const live = useMetrics(boardId, isStatic ? none : properties);
  // A live backfill belongs to the board and period, independent of the visible tab.
  const selected = isStatic ? (tile(tab.id) ? tabs[0]!.properties : tab.properties) : null;
  const start = isStatic ? from : null,
    end = isStatic ? to : null;
  const recovery = isStatic ? undefined : connections?.recovery;
  const windowSeconds = isStatic ? null : period;
  const active = useMemo(() => {
    if (selected && start !== null && end !== null)
      return {
        kind: "static" as const,
        cache,
        boardId,
        properties: selected,
        from: start,
        to: end,
      };
    if (!session || generation === undefined || !windowSeconds) return null;
    return {
      kind: "live" as const,
      session,
      generation,
      boardId,
      period: windowSeconds,
      cache,
      recovery,
    };
  }, [session, generation, boardId, windowSeconds, recovery, cache, selected, start, end]);
  // Keep one working set across tab changes, including explicitly empty streams.
  const loaded = useRef<{
    owner: Extract<NonNullable<typeof active>, { kind: "static" }>;
    streams: Streams;
    complete: Set<Property>;
  } | null>(null);
  const [completed, setCompleted] = useState<{ owner: typeof active; result: Result }>();
  useEffect(() => {
    if (active?.kind !== "static") loaded.current = null;
    if (!active) return;
    let current = true;
    const done = (result: Result) => {
      if (current) setCompleted({ owner: active, result });
    };
    const fail = (err: unknown) => done({ error: failure(err) });
    const { boardId } = active;
    const limit = config.api.queryLimit;
    if (active.kind === "static") {
      const { properties, from, to } = active;
      const last = loaded.current;
      const previous =
        last &&
        last.owner.cache === active.cache &&
        last.owner.boardId === boardId &&
        last.owner.from === from &&
        last.owner.to === to
          ? last
          : null;
      const needed = properties.filter((p) => !previous?.complete.has(p));
      if (!needed.length && previous) {
        done({ streams: previous.streams });
        return;
      }
      const lease = active.cache.acquire({
        boardId,
        tsFrom: from,
        tsUntil: to,
        limit,
        propNames: needed,
      });
      void lease.promise.then((fresh) => {
        if (!current) return;
        const streams = new Map(previous?.streams),
          complete = new Set(previous?.complete);
        for (const p of needed) {
          const rows = fresh.get(p);
          if (rows) streams.set(p, rows);
          else streams.delete(p);
          if (rows && lease.status.get(p) !== "incomplete") complete.add(p);
        }
        loaded.current = { owner: active, streams, complete };
        done({ streams });
      }, fail);
      return () => {
        current = false;
        lease.release();
      };
    }
    const { session, generation } = active;
    const coverage = session.coverage();
    if (coverage.boardId !== boardId || coverage.generation !== generation) return;
    const to = coverage.window?.to ?? Date.now();
    const from = coverage.window?.from ?? to - active.period * 1000;
    // After interruption include the delayed tail. Publication still gates it by UT64.
    const until = active.recovery && config.liveTimeline.mode === "continuous" ? Date.now() : to;
    const lease = active.cache.acquire({
      boardId,
      tsFrom: from,
      tsUntil: until,
      limit,
      propNames: backfillMetrics,
    });
    void lease.promise.then((streams) => {
      if (!current) return;
      session.dispatch({
        type: "backfill",
        generation,
        periodMs: active.period * 1000,
        streams,
        status: lease.status,
        from,
        to: until,
      });
      done({});
    }, fail);
    return () => {
      current = false;
      lease.release();
    };
  }, [active]);
  const result = completed?.owner === active ? completed?.result : undefined;
  const streams = result?.streams;
  const data = useMemo(() => {
    if (!isStatic) return live;
    const points: Data = {};
    for (const p of properties) {
      const rows = streams?.get(p);
      if (rows?.length) points[p] = historyPoints(rows, units);
    }
    return points;
  }, [live, properties, streams, isStatic, units]);
  // Availability follows released data even when a metric has no presentation subscriber.
  // Static reads keep the composite query intact across legend edits.
  const available = useMemo(() => {
    if (tab.id !== "list") return;
    const result = new Set<Property>();
    if (visible)
      for (const p of tab.properties) {
        if (
          isStatic
            ? streams?.get(p)?.some((r) => r.deviceTime >= from && r.deviceTime <= to)
            : session?.hasPoints(boardId, p)
        )
          result.add(p);
      }
    return result;
  }, [tab, visible, isStatic, streams, from, to, session, boardId, liveWindow]);
  const optical = properties.includes("ABS") || properties.includes("T90");
  const clock = useSyncExternalStore(optical && !isStatic ? subscribe : idle, () =>
    optical && !isStatic ? session?.getTelemetry().opticalClock : undefined,
  );
  const channels: Partial<Record<Optical, ChannelReading[]>> = {};
  if (optical && (!isStatic || tile(tab.id)))
    for (const p of ["ABS", "T90", "UV"] as const) {
      if (!properties.includes(p)) continue;
      channels[p] = opticalReadings(
        p,
        data[p] ?? [],
        isStatic ? to : (clock ?? session?.getTelemetry().window?.to ?? -Infinity),
        !isStatic && session
          ? { read: session.wavelength, persistenceMs: config.opticalPersistenceMs }
          : undefined,
      );
    }
  const isNoData =
    properties.every((p) => !data[p]?.length) &&
    !Object.values(channels).some((list) => list.length);
  return {
    units,
    ...(active?.kind === "static" ? { history: active } : {}),
    ...(available ? { available } : {}),
    window: isStatic
      ? { from, to, mode: "history" as const }
      : liveWindow
        ? { ...liveWindow, mode: "live" as const, scope: boardId + "/" + generation }
        : null,
    data,
    channels,
    isNoData,
    isLoading: !!active && !result && isNoData,
    error: isNoData ? result?.error : undefined,
    timeFormat: isStatic ? timeFormat(from, to) : "HH:mm:ss",
  };
}
