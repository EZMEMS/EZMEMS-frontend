import { config } from "../config";
import { ApiError, fetchResponse } from "./general";
import type { Property } from "../utils/telemetryProperties";

export interface RangeQuery {
  boardId: string | number;
  tsFrom: number;
  tsUntil: number;
}
interface Query extends RangeQuery {
  propNames: readonly Property[] | Property | null;
  limit: number;
  props?: string;
}
export function createTelemetryQuery(
  { propNames, boardId, tsFrom, tsUntil, limit, props }: Query,
  download = false,
) {
  const params = new URLSearchParams({
    propNames: typeof propNames === "string" ? propNames : (propNames?.join(",") ?? ""),
    boardId: String(boardId),
    tsFrom: String(tsFrom),
    tsUntil: String(tsUntil),
    limit: String(limit),
    download: String(download),
  });
  if (!download && props) params.set("props", props);
  return params;
}
export async function history(query: Query, token: string, signal?: AbortSignal) {
  const response = await fetchResponse(
    "GET",
    `${config.api.history}?${createTelemetryQuery(query)}`,
    token,
    signal,
  );
  const result: unknown = await response.json().catch((error: unknown) => {
    if (signal?.aborted) throw error;
    throw new ApiError("invalid-response", response.status);
  });
  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result) ||
    !("results" in result || "error" in result)
  )
    throw new ApiError("invalid-response", response.status);
  return result as { error?: unknown; results?: unknown; [key: string]: unknown };
}
export function saveBlob(blob: Blob, name: string) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    link.download = name;
    link.style.display = "none";
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    URL.revokeObjectURL(url);
  }
}
async function download(response: Response, name: string) {
  const blob = await response.blob().catch(() => {
    throw new ApiError("invalid-response", response.status);
  });
  saveBlob(blob, name);
}
export async function downloadTelemetry(
  query: Omit<Query, "props">,
  token: string,
  name = "telemetry.csv.gz",
) {
  return download(
    await fetchResponse(
      "GET",
      `${config.api.history}?${createTelemetryQuery(query, true)}`,
      token,
      undefined,
      undefined,
      true,
    ),
    name,
  );
}
export async function downloadRecording(
  recordingId: string | number,
  token: string,
  name?: string,
) {
  return download(
    await fetchResponse("POST", "/api/recordings/downloadRecording", token, undefined, {
      recordingId,
    }),
    name || "recording.csv.gz",
  );
}
