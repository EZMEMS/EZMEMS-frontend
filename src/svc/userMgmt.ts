import { ApiError, generalSvc } from "./general";

export const userMgmtSvc = {
  async getNewSessionUUID(signal: AbortSignal) {
    // The initial session request uses an empty bearer argument.
    const result = await generalSvc.getSvc("", "/api/admin/getNewSessionUUID", signal);
    if (
      !result ||
      typeof result !== "object" ||
      !("sessionUUID" in result) ||
      typeof result.sessionUUID !== "string" ||
      !result.sessionUUID.trim()
    ) {
      throw new ApiError("invalid-response");
    }
    return result.sessionUUID;
  },
};
