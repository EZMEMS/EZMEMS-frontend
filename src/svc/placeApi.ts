import { ApiError, failedResponse, generalSvc } from "./general";
import { record } from "../utils/telemetryRows";

export type PlaceId = string | number;
export interface Place {
  id: PlaceId;
  name: string;
  description?: string;
  parentPlaceId: PlaceId | null;
}

export function isPlaceId(value: unknown): value is PlaceId {
  return typeof value === "string" ? !!value.trim() : Number.isSafeInteger(value);
}

function readPlace(row: unknown): Place {
  if (!record(row) || !isPlaceId(row.id) || typeof row.name !== "string" || !row.name.trim())
    throw new ApiError("invalid-response");
  // Only an absent canonical field permits the legacy fallback. Null identifies the root.
  const parentPlaceId = Object.hasOwn(row, "parentPlaceId") ? row.parentPlaceId : row.parentId;
  if (parentPlaceId !== null && !isPlaceId(parentPlaceId)) throw new ApiError("invalid-response");
  if (row.description != null && typeof row.description !== "string")
    throw new ApiError("invalid-response");
  return { id: row.id, name: row.name, parentPlaceId, description: row.description ?? "" };
}

export const placeApi = {
  async list(token: string, signal: AbortSignal): Promise<Place[]> {
    const data = await generalSvc.postSvc(
      {},
      token,
      "/api/admin/getSensorGroupHierarchyById",
      signal,
    );
    // B01: data.places is incomplete.
    if (!record(data) || failedResponse(data) || !Array.isArray(data.assetHierarchy))
      throw new ApiError("invalid-response");
    return data.assetHierarchy.map(readPlace);
  },
};
