import { allTelemetry, isTelemetryProperty, type Property } from "./telemetryProperties";

export type Wire = Readonly<Record<string, unknown>>;
export interface Board {
  boardId: string;
}
export interface Sample extends Board {
  property: Property;
  wire: Wire;
  deviceTime: unknown;
  receivedAt: unknown;
}
export type Timed = Sample & { deviceTime: number };
export function record(value: unknown): value is Wire {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
export function boardId(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}
export function epochMs(t: unknown): t is number {
  return typeof t === "number" && Number.isFinite(t) && Math.abs(t) <= Number.MAX_SAFE_INTEGER;
}
// A device may lead the delayed display, but a jump beyond the current
// acquisition period must not pin either the chart or the device readout.
export function futureDeviceTime(time: number, now: number, periodMs: number) {
  return time > now + periodMs || time > 8640000000000000;
}
export function timed(sample: Sample): sample is Timed {
  return epochMs(sample.deviceTime);
}
function sample(wire: Wire, property: Property, boardId: string): Sample {
  return { boardId, property, wire, deviceTime: wire.UT64, receivedAt: wire.ts };
}
export function liveSamples(wire: unknown, selection?: Board): Sample[] {
  if (
    !record(wire) ||
    !boardId(wire.BOARD_ID) ||
    (selection && selection.boardId !== wire.BOARD_ID) ||
    !Array.isArray(wire.propNames)
  )
    return [];
  const result: Sample[] = [];
  for (const property of new Set(wire.propNames)) {
    if (isTelemetryProperty(property)) result.push(sample(wire, property, wire.BOARD_ID));
  }
  return result;
}
export function historyStreams(results: unknown, context: Board) {
  const streams = new Map<Property, Timed[]>();
  if (!record(results) || !boardId(context.boardId)) return streams;
  for (const property of allTelemetry) {
    const rows = results[property];
    if (!Array.isArray(rows) || !Object.hasOwn(results, property)) continue;
    const list: Timed[] = [];
    for (const wire of rows) {
      if (!record(wire) || ("BOARD_ID" in wire && wire.BOARD_ID !== context.boardId)) continue;
      const row = sample(wire, property, context.boardId);
      if (timed(row)) list.push(row);
    }
    if (!list.length) continue;
    list.sort((a, b) => b.deviceTime - a.deviceTime);
    let count = 0;
    for (const row of list) if (list[count - 1]?.deviceTime !== row.deviceTime) list[count++] = row;
    list.length = count;
    streams.set(property, list);
  }
  return streams;
}
