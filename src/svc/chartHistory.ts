import { createTelemetryQuery, history, type Query } from "./telemetryMgmt";
import { ApiError } from "./general";
import { record, historyStreams, type Timed } from "../utils/telemetryRows";
import type { Property } from "../utils/telemetryProperties";
import type { Auth } from "../context/AuthContext";

export type ChartQuery = Omit<Query, "propNames"> & { propNames: readonly Property[] };
export type Streams = ReadonlyMap<Property, readonly Timed[]>;
type Entry = { range: string; streams: Streams; expires: number };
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
  const { results, error } = await history(query, token, signal);
  signal.throwIfAborted();
  if (error || !record(results)) throw new ApiError("invalid-response");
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
  const reusable = new Map<Property, readonly Timed[]>();
  for (const p of query.propNames) {
    const list = raw[p];
    if (!list) continue;
    if (!list.length) streams.set(p, []);
    const rows = streams.get(p);
    // Partial arrays are useful to the current reader but cannot certify a cache hit.
    if (rows && rows.length === list.length) reusable.set(p, rows);
    else incomplete.add(p);
  }
  return { streams, reusable, incomplete };
}

// Scope is the authenticated session owning this instance. A cache entry represents
// one completed reduction. Metric arrays can be shared across exact range/limit hits.
export function createChartHistory(auth: Auth, { capacity = 8, ttlMs = 30000 } = {}) {
  if (
    !Number.isSafeInteger(capacity) ||
    capacity < 0 ||
    !Number.isFinite(ttlMs) ||
    ttlMs < 0 ||
    ttlMs > 2147483647
  )
    throw new RangeError("Invalid history cache policy");
  const cache = new Map<string, Entry>();
  const pending = new Set<Job>();
  let sequence = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function expire() {
    clearTimeout(timer);
    timer = undefined;
    const now = Date.now();
    let next = Infinity;
    for (const [id, entry] of cache) {
      if (entry.expires <= now) cache.delete(id);
      else next = Math.min(next, entry.expires);
    }
    if (next !== Infinity) timer = setTimeout(expire, next - now);
  }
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
          const { streams, reusable, incomplete } = await fetchStreams(
            auth,
            { ...query, propNames: [...metrics] },
            signal,
          );
          signal.throwIfAborted();
          job.incomplete = incomplete;
          if (reusable.size && capacity > 0 && ttlMs > 0) {
            expire();
            if (cache.size >= capacity) cache.delete(cache.keys().next().value!);
            cache.set(String(++sequence), {
              range,
              streams: reusable.size === streams.size ? streams : reusable,
              expires: Date.now() + ttlMs,
            });
            expire();
          }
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
    const cached: Streams[] = [];
    const jobs = new Set<Job>();
    expire();
    for (const [id, entry] of [...cache].reverse()) {
      if (entry.range !== range) continue;
      let hit = false;
      for (const p of entry.streams.keys()) if (needed.delete(p)) hit = true;
      if (hit) {
        cached.push(entry.streams);
        cache.delete(id);
        cache.set(id, entry);
      }
    }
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
    const promise = Promise.all([...jobs].map((j) => j.promise)).then(
      (fetched) => {
        const sources = [...cached, ...fetched];
        const result = new Map<Property, readonly Timed[]>();
        for (const p of query.propNames) {
          const rows = sources.find((s) => s.has(p))?.get(p);
          if (rows) result.set(p, rows);
          const partial = [...jobs].some((j) => j.incomplete.has(p));
          status.set(
            p,
            partial ? "incomplete" : !rows ? "unknown" : rows.length ? "returned" : "empty",
          );
        }
        return sources.length === 1 ? sources[0]! : result;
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
    clearTimeout(timer);
    timer = undefined;
    for (const job of pending) job.controller.abort();
    pending.clear();
    cache.clear();
  }
  return {
    acquire,
    clear,
    get size() {
      return cache.size;
    },
  };
}
export type ChartHistory = ReturnType<typeof createChartHistory>;
