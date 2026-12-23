import { ApiError, generalSvc } from "./general";
import { boardId, record } from "../utils/telemetryRows";
import { validId, type Station } from "./sensorGroupMgmt";

export type SensorTypes = Readonly<Record<string, unknown>> | readonly unknown[];

function isSensorTypes(value: unknown): value is SensorTypes {
  return value !== null && typeof value === "object";
}

export const deviceMgmtSvc = {
  async getMyBoards(token: string, signal: AbortSignal): Promise<Station[]> {
    const data = await generalSvc.getSvc(token, "/api/admin/getMyBoards", signal);
    if (
      !record(data) ||
      !Array.isArray(data.boards) ||
      !data.boards.every(
        (row: unknown): row is Station =>
          record(row) && boardId(row.id) && (row.parentId == null || validId(row.parentId)),
      )
    )
      throw new ApiError("invalid-response");
    return [...new Map(data.boards.map((row) => [row.id, row])).values()];
  },
  async getSensorTypes(token: string | undefined, signal: AbortSignal): Promise<SensorTypes> {
    const types = await generalSvc.getSvc(token, "/api/admin/getSensorTypes", signal);
    if (!isSensorTypes(types)) throw new ApiError("invalid-response");
    return types;
  },
};
