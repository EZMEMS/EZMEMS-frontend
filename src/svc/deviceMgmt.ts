import { ApiError, generalSvc } from "./general";

export type SensorTypes = Readonly<Record<string, unknown>> | readonly unknown[];

function isSensorTypes(value: unknown): value is SensorTypes {
  return value !== null && typeof value === "object";
}

export const deviceMgmtSvc = {
  async getSensorTypes(token: string | undefined, signal: AbortSignal): Promise<SensorTypes> {
    const types = await generalSvc.getSvc(token, "/api/admin/getSensorTypes", signal);
    if (!isSensorTypes(types)) throw new ApiError("invalid-response");
    return types;
  },
};
