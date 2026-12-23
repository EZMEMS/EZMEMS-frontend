import { ApiError, generalSvc } from "./general";
import { record } from "../utils/telemetryRows";

export type AssetId = string | number;
export interface Asset {
  id: AssetId;
  name: string;
  parentId?: AssetId | null;
}
export interface Station {
  id: string;
  parentId?: AssetId | null;
}
export interface Hierarchy {
  assets: Asset[];
  stations: Station[];
}

export function validId(value: unknown): value is AssetId {
  return typeof value === "string" || (typeof value === "number" && Number.isSafeInteger(value));
}
function asset(value: unknown): value is Asset {
  return (
    record(value) &&
    validId(value.id) &&
    typeof value.name === "string" &&
    (value.parentId == null || validId(value.parentId))
  );
}
export const sensorGroupMgmtSvc = {
  async loadHierarchyById(token: string, signal: AbortSignal): Promise<Asset[]> {
    const data = await generalSvc.postSvc(
      {},
      token,
      "/api/admin/getSensorGroupHierarchyById",
      signal,
    );
    if (!record(data) || !Array.isArray(data.assetHierarchy) || !data.assetHierarchy.every(asset))
      throw new ApiError("invalid-response");
    return data.assetHierarchy;
  },
};
