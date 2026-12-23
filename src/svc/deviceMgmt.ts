import { ApiError, generalSvc } from "./general";

export type SensorTypes = Readonly<Record<string, unknown>> | readonly unknown[];

export const deviceMgmtSvc = {
  async getSensorTypes(token: string | undefined, signal: AbortSignal): Promise<SensorTypes> {
    const types = await generalSvc.getSvc(token, "/api/admin/getSensorTypes", signal);
    if (!types || typeof types !== "object") throw new ApiError("invalid-response");
    return Array.isArray(types) ? types : Object.fromEntries(Object.entries(types));
  },
};
