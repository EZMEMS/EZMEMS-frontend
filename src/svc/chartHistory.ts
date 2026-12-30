import { createTelemetryQuery, history, type Query } from "./telemetryMgmt";
import { ApiError, failedResponse } from "./general";
import { record, historyStreams, type Timed } from "../utils/telemetryRows";
import type { Property } from "../utils/telemetryProperties";
import type { Auth } from "../context/AuthContext";

export type ChartQuery = Omit<Query, "propNames"> & { propNames: readonly Property[] };
export type Streams = ReadonlyMap<Property, readonly Timed[]>;
type Job = {
  range: string;
  metrics: Set<Property>;
  incomplete: Set<Property>;
  readers: number;
  started: boolean;
  controller: AbortController;
  promise: Promise<Streams>;
};
export type Coverage = "requested" | "returned" | "empty" | "incomplete" | "unknown";

async function fetchStreams(auth: Auth, query: ChartQuery, signal: AbortSignal) {
  const token = await auth.getAccessTokenSilently(signal);
  signal.throwIfAborted();
  const response = await history(query, token, signal);
  const { results } = response;
  signal.throwIfAborted();
  if (failedResponse(response) || !record(results)) throw new ApiError("invalid-response");
  const incomplete = new Set<Property>();
  const raw: Partial<Record<Property, unknown[]>> = {};
  for (const p of query.propNames) {
    const list = results[p];
    if (list === undefined) continue;
    if (!Array.isArray(list)) {
      incomplete.add(p);
      continue;
    }
    raw[p] = list;
  }
  if (incomplete.size && !Object.keys(raw).length) throw new ApiError("invalid-response");
  const streams = historyStreams(raw, query);
  for (const p of query.propNames) {
    const list = raw[p];
    if (!list) continue;
    if (!list.length) streams.set(p, []);
    const rows = streams.get(p);
    if (!rows || rows.length !== list.length) incomplete.add(p);
  }
  return { streams, incomplete };
}

// Only concurrent readers share work. Loaded rows belong to the view.
export function createChartHistory(auth: Auth) {
  const pending = new Set<Job>();
  function createJob(query: ChartQuery, range: string, metrics: Set<Property>) {
    const controller = new AbortController();
    const { signal } = controller;
    const job: Job = {
      controller,
      range,
      metrics,
      incomplete: new Set(),
      started: false,
      readers: 0,
      promise: Promise.resolve()
        .then(async () => {
          signal.throwIfAborted();
          job.started = true;
          const { streams, incomplete } = await fetchStreams(
            auth,
            { ...query, propNames: [...metrics] },
            signal,
          );
          signal.throwIfAborted();
          job.incomplete = incomplete;
          return streams;
        })
        .finally(() => pending.delete(job)),
    };
    pending.add(job);
    return job;
  }
  function acquire(query: ChartQuery) {
    const range = createTelemetryQuery({ ...query, propNames: null }).toString();
    const needed = new Set(query.propNames);
    const status = new Map<Property, Coverage>();
    const jobs = new Set<Job>();
    let queued: Job | undefined;
    for (const job of pending) {
      if (job.range !== range) continue;
      if (!job.started) queued = job;
      for (const p of job.metrics) if (needed.delete(p)) jobs.add(job);
    }
    if (needed.size) {
      if (queued) for (const p of needed) queued.metrics.add(p);
      jobs.add(queued ?? createJob(query, range, needed));
    }
    for (const job of jobs) job.readers++;
    for (const p of query.propNames) status.set(p, "requested");
    const batch = [...jobs];
    const promise = Promise.all(batch.map((j) => j.promise)).then(
      (sources) => {
        const result = new Map<Property, readonly Timed[]>();
        for (const p of query.propNames) {
          const rows = sources.find((s) => s.has(p))?.get(p);
          if (rows) result.set(p, rows);
          const partial = batch.some((j) => j.incomplete.has(p));
          status.set(
            p,
            partial ? "incomplete" : !rows ? "unknown" : rows.length ? "returned" : "empty",
          );
        }
        // A single shared request can still be a superset of this reader's metrics.
        return result;
      },
      (error: unknown) => {
        for (const p of query.propNames) status.set(p, "unknown");
        throw error;
      },
    );
    let released = false;
    return {
      promise,
      status,
      release() {
        if (released) return;
        released = true;
        for (const job of jobs)
          if (--job.readers === 0 && pending.delete(job)) job.controller.abort();
      },
    };
  }
  function clear() {
    for (const job of pending) job.controller.abort();
    pending.clear();
  }
  return {
    acquire,
    clear,
  };
}
export type ChartHistory = ReturnType<typeof createChartHistory>;
