import { boardId, epochMs, record } from "./telemetryRows";

// Pure envelope projection. Fresh receipt, board status and insertion are independent.
export function connectivityRows(message: unknown, nowMs: number) {
  if (!record(message) || !Array.isArray(message.boardInfo)) return [];
  return message.boardInfo.filter(record).flatMap((wire) => {
    if (!boardId(wire.BOARD_ID)) return [];
    const receipt = wire.ts;
    return [
      {
        wire,
        boardId: wire.BOARD_ID,
        boardStatus: wire.BOARD_STATUS,
        sensorConnected: wire.SENSOR_CONNECTED,
        serverReceivedTimestamp: receipt,
        fresh: epochMs(receipt) && nowMs - receipt < 120000,
      },
    ];
  });
}
