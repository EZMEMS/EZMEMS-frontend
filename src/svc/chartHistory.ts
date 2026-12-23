import { createTelemetryQuery, history, type Query } from "./telemetryMgmt";
import { ApiError } from "./general";
import { record, historyStreams, type Timed } from "../utils/telemetryRows";
import type { Property } from "../utils/telemetryProperties";
import type { Auth } from "../context/AuthContext";

export type ChartQuery = Omit<Query, "propNames"> & { propNames: readonly Property[] };
export type Streams = ReadonlyMap<Property, readonly Timed[]>;
type Entry = { streams: Streams; expires: number; range: string };
type Pending = { controller: AbortController; readers: number; promise: Promise<Streams> };

export async function requestRows(auth: Auth, query: ChartQuery, signal: AbortSignal) {
  const token = await auth.getAccessTokenSilently(signal);
  signal.throwIfAborted();
  const { results, error } = await history(query, token, signal);
  signal.throwIfAborted();
  if (error || !record(results)) throw new ApiError("invalid-response");
  const rows: Partial<Record<Property, unknown[]>> = {};
  for (const p of query.propNames) {
    const list = results[p];
    if (list === undefined) continue;
    if (!Array.isArray(list)) throw new ApiError("invalid-response");
    rows[p] = list;
  }
  return rows;
}

// One owner per authenticated telemetry layout. Only complete property sets are reusable.
export function createChartHistory(auth: Auth) {
  const cache = new Map<string, Entry>();
  const pending = new Map<string, Pending>();
  function acquire(query: ChartQuery) {
    const key = createTelemetryQuery(query).toString();
    const range = createTelemetryQuery({ ...query, propNames: null }).toString();
    const now = Date.now();
    for (const [id, entry] of [...cache].reverse()) {
      if (entry.expires <= now) {
        cache.delete(id);
        continue;
      }
      if (entry.range === range && query.propNames.every((p) => entry.streams.has(p))) {
        cache.delete(id);
        cache.set(id, entry);
        return { promise: Promise.resolve(entry.streams), release: () => {} };
      }
    }
    let job = pending.get(key);
    if (!job) {
      const controller = new AbortController();
      const { signal } = controller;
      const promise = Promise.resolve()
        .then(async () => {
          signal.throwIfAborted();
          const rows = await requestRows(auth, query, signal);
          signal.throwIfAborted();
          const streams = historyStreams(rows, query);
          if (
            query.propNames.every(
              (p) => rows[p]?.length && rows[p]?.length === streams.get(p)?.length,
            )
          ) {
            if (cache.size >= 8) cache.delete(cache.keys().next().value!);
            cache.set(key, { range, streams, expires: Date.now() + 30000 });
          }
          return streams;
        })
        .finally(() => {
          if (pending.get(key)?.controller === controller) pending.delete(key);
        });
      job = { controller, readers: 0, promise };
      pending.set(key, job);
    }
    const shared = job;
    shared.readers++;
    let released = false;
    return {
      promise: shared.promise,
      release() {
        if (released) return;
        released = true;
        if (--shared.readers === 0 && pending.get(key) === shared) {
          pending.delete(key);
          shared.controller.abort();
        }
      },
    };
  }
  return { acquire };
}
export type ChartHistory = ReturnType<typeof createChartHistory>;
