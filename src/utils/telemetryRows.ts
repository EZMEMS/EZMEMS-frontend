import { allTelemetry, isTelemetryProperty, type Property } from "./telemetryProperties";

export type Wire = Readonly<Record<string, unknown>>;
export type Id = string | number;
export interface Source {
  boardId: Id;
  sourceId?: Id;
}
export interface Sample extends Source {
  property: Property;
  wire: Wire;
  deviceTimestamp: unknown;
  serverReceivedTimestamp: unknown;
}
export type Timed = Sample & { deviceTimestamp: number };
export function record(value: unknown): value is Wire {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function validId(value: unknown): value is Id {
  return typeof value === "string" ? value.trim() !== "" : Number.isSafeInteger(value);
}
export function streamKey(row: Sample) {
  return JSON.stringify([row.boardId, row.sourceId, row.property]);
}
export function timed(sample: Sample): sample is Timed {
  const t = sample.deviceTimestamp;
  return typeof t === "number" && Number.isFinite(t) && Math.abs(t) <= Number.MAX_SAFE_INTEGER;
}
// Explicit context may supply identity omitted by a board-scoped history response.
// No controller-specific coercion or guessing when identities disagree.
function sample(wire: Wire, property: Property, context?: Source): Sample | undefined {
  const boardId = Object.hasOwn(wire, "BOARD_ID") ? wire.BOARD_ID : context?.boardId;
  const sourceId = Object.hasOwn(wire, "SENSOR_ID") ? wire.SENSOR_ID : context?.sourceId;
  if (!validId(boardId) || (context && context.boardId !== boardId)) return;
  if (
    (sourceId !== undefined && !validId(sourceId)) ||
    (context?.sourceId !== undefined && context.sourceId !== sourceId)
  )
    return;
  return {
    boardId,
    ...(sourceId === undefined ? {} : { sourceId }),
    property,
    wire,
    deviceTimestamp: wire.UT64,
    serverReceivedTimestamp: wire.ts,
  };
}
export function liveSamples(wire: unknown, context?: Source): Sample[] {
  if (!record(wire) || !Object.hasOwn(wire, "BOARD_ID")) return [];
  const plural = Object.hasOwn(wire, "propNames");
  const names = plural ? wire.propNames : [wire.propName];
  if (!Array.isArray(names) || !names.every(isTelemetryProperty)) return [];
  const unique = new Set(names);
  if (
    plural &&
    Object.hasOwn(wire, "propName") &&
    (unique.size !== 1 || !unique.has(wire.propName as Property))
  )
    return [];
  const result: Sample[] = [];
  for (const property of unique) {
    const row = sample(wire, property, context);
    if (row) result.push(row);
  }
  return result;
}
export function historyStreams(results: unknown, context: Source) {
  const streams = new Map<string, Timed[]>();
  if (!record(results)) return streams;
  for (const property of allTelemetry) {
    const rows = results[property];
    if (!Array.isArray(rows) || !Object.hasOwn(results, property)) continue;
    for (const wire of rows) {
      if (
        !record(wire) ||
        ("propName" in wire && wire.propName !== property) ||
        ("propNames" in wire &&
          (!Array.isArray(wire.propNames) ||
            !wire.propNames.every(isTelemetryProperty) ||
            !wire.propNames.includes(property)))
      )
        continue;
      const row = sample(wire, property, context);
      if (!row || !timed(row)) continue;
      const key = streamKey(row);
      const list = streams.get(key);
      if (list) list.push(row);
      else streams.set(key, [row]);
    }
  }
  for (const rows of streams.values()) {
    rows.sort((a, b) => b.deviceTimestamp - a.deviceTimestamp);
    let count = 0;
    for (const row of rows)
      if (rows[count - 1]?.deviceTimestamp !== row.deviceTimestamp) rows[count++] = row;
    rows.length = count;
  }
  return streams;
}
