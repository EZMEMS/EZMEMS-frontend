import { defaults } from "../averaging";
import { useEffect, useMemo, useState } from "react";
import { useConnections, useSocketSession, useTelemetryState } from "../../components/WSMgr";
import { useSetting } from "../../context/SettingsContext";
import { config } from "../../config";
import { ApiError } from "../../svc/general";
import { type ChartHistory, type Streams } from "../../svc/chartHistory";
import { allTelemetry, type Property } from "../telemetryProperties";
import { formatHistory, type Point } from "../formatTelemetry";
import type { Timed } from "../telemetryRows";
import type { Rule } from "../averaging";
import type { Units, TabId } from "../registry";

const formatted = new WeakMap<readonly Timed[], { units: Units; rule: Rule; points: Point[] }>();
function historyPoints(rows: readonly Timed[], units: Units, rule: Rule) {
  const old = formatted.get(rows);
  if (old?.units === units && old.rule === rule) return old.points;
  const points = formatHistory(rows, units, rule);
  formatted.set(rows, { units, rule, points });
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

export function useChartData(boardId: string, tab: Tab, cache: ChartHistory) {
  const session = useSocketSession();
  const recovery = useConnections()?.recovery;
  const state = useTelemetryState();
  const isStatic = useSetting("isStatic");
  const period = useSetting("period");
  const units = useSetting("units");
  const { from, to } = useSetting("dates");
  const generation = state?.generation;
  const properties = tile(tab.id) ? tabs[0]!.properties : tab.properties;
  // A live backfill belongs to the board and period, independent of the visible tab.
  const selected = isStatic ? properties : null;
  const start = isStatic ? from : null,
    end = isStatic ? to : null;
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
  const [completed, setCompleted] = useState<{ owner: typeof active; result: Result }>();
  useEffect(() => {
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
      const lease = active.cache.acquire({
        boardId,
        tsFrom: from,
        tsUntil: to,
        limit,
        propNames: properties,
      });
      void lease.promise.then((streams) => done({ streams }), fail);
      return () => {
        current = false;
        lease.release();
      };
    }
    const { session, generation } = active;
    const coverage = session.coverage(allTelemetry[0]!);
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
      propNames: allTelemetry,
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
  const rules = session?.getRules() ?? defaults;
  const data = useMemo(() => {
    const points: Partial<Record<Property, Point[]>> = {};

    for (const p of properties) {
      const rows = streams?.get(p);
      if (isStatic) {
        if (rows) points[p] = historyPoints(rows, units, rules[p]);
      } else if (session && state?.selection?.boardId === boardId) {
        const stream = session.readPoints(boardId, p);
        if (stream.length) points[p] = stream;
      }
    }
    return points;
  }, [session, rules, state, boardId, properties, streams, isStatic, units]);
  const isNoData = properties.every((p) => !data[p]?.length);
  return {
    units,
    window: isStatic ? { from, to } : (state?.window ?? null),
    periodMs: period * 1000,
    buckets: rules.TEMP.tileBuckets ?? defaults.TEMP.tileBuckets!,
    data,
    isNoData,
    isLoading: !!active && !result && isNoData,
    error: isNoData ? result?.error : undefined,
    timeFormat: isStatic ? timeFormat(from, to) : "HH:mm:ss",
  };
}
