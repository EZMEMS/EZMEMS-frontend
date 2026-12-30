import { config } from "../config";
import { boardId, epochMs, record, type Wire } from "./telemetryRows";

// D23. Keep firmware and controller status fields independent of identity.
export function validSensor(value: unknown) {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value !== 0xffffffff
    ? value
    : undefined;
}

// Pure envelope projection. Fresh receipt, board status and insertion are independent.
export function connectivityRows(
  message: unknown,
  nowMs: number,
  offlineMs = config.connection.offlineMs,
) {
  if (!record(message) || !Array.isArray(message.boardInfo)) return [];
  const merged = new Map<string, Wire>();
  for (const row of message.boardInfo) {
    if (!record(row) || !boardId(row.BOARD_ID)) continue;
    const prior = merged.get(row.BOARD_ID);
    if (prior && epochMs(prior.ts) && epochMs(row.ts) && row.ts < prior.ts) continue;
    merged.set(row.BOARD_ID, prior ? { ...prior, ...row } : row);
  }
  return Array.from(merged, ([id, wire]) => {
    const receipt = wire.ts;
    return {
      wire,
      boardId: id,
      boardStatus: typeof wire.BOARD_STATUS === "number" ? wire.BOARD_STATUS : undefined,
      sensorConnected:
        typeof wire.SENSOR_CONNECTED === "boolean" ? wire.SENSOR_CONNECTED : undefined,
      receivedAt: receipt,
      fresh: epochMs(receipt) && Math.abs(nowMs - receipt) < offlineMs,
    };
  });
}
