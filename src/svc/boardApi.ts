import { ApiError, generalSvc } from "./general";
import { boardId, record } from "../utils/telemetryRows";
import { isPlaceId, type PlaceId } from "./placeApi";

export interface Station {
  id: string;
  createdAt?: string | number | undefined;
  placeId: PlaceId | null;
}

// Both JSON arrays and keyed dictionaries support the numeric fluidic lookup.
export type SensorTypes = Readonly<Record<number, unknown>>;

function isSensorTypes(value: unknown): value is SensorTypes {
  return value !== null && typeof value === "object";
}

export const boardApi = {
  async list(token: string, signal: AbortSignal): Promise<Station[]> {
    const data = await generalSvc.getSvc(token, "/api/admin/getMyBoards", signal);
    if (!record(data) || !Array.isArray(data.boards)) throw new ApiError("invalid-response");
    const ids = new Set<string>();
    return data.boards.map((row: unknown) => {
      if (
        !record(row) ||
        !boardId(row.id) ||
        ids.has(row.id) ||
        (row.parentId != null && !isPlaceId(row.parentId))
      )
        throw new ApiError("invalid-response");
      ids.add(row.id);
      const createdAt =
        typeof row.createdAt === "string" || typeof row.createdAt === "number"
          ? row.createdAt
          : undefined;
      return { id: row.id, placeId: row.parentId ?? null, createdAt };
    });
  },
  async getSensorTypes(token: string | undefined, signal: AbortSignal): Promise<SensorTypes> {
    const types = await generalSvc.getSvc(token, "/api/admin/getSensorTypes", signal);
    if (!isSensorTypes(types)) throw new ApiError("invalid-response");
    return types;
  },
};
