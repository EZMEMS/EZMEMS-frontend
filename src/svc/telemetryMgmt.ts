import { config } from "../config";
import { ApiError, fetchResponse } from "./general";
import { allTelemetry, type Property } from "../utils/telemetryProperties";

export interface RangeQuery {
  boardId: string;
  tsFrom: number;
  tsUntil: number;
}
export interface Query extends RangeQuery {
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
    boardId,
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

export interface Transfer {
  signal: AbortSignal;
  progress: (percent: number) => void;
}
const extensions: Record<string, string> = {
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
  "application/gzip": "csv.gz",
  "application/x-gzip": "csv.gz",
  "text/csv": "csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-excel": "xls",
};
function clean(name: string) {
  return name
    .replace(/[\p{Cc}\p{Cf}<>:"/\\|?*]/gu, "_")
    .trim()
    .replace(/[. ]+$/, "");
}
export function fileName(headers: Headers, fallback: string) {
  const disposition = headers.get("Content-Disposition") ?? "";
  const encoded = /(?:^|;)\s*filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i.exec(disposition);
  let name = "";
  if (encoded)
    try {
      name = decodeURIComponent(encoded[1]!.trim());
    } catch {
      /* use plain filename */
    }
  const plain = /(?:^|;)\s*filename\s*=\s*(?:"([^"]*)"|([^;]*))/i.exec(disposition);
  const supplied = clean((name || plain?.[1] || plain?.[2] || "").split(/[/\\]/).at(-1) ?? "");
  if (supplied) return supplied;
  const type = headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
  const ext = type && extensions[type];
  return clean(ext ? fallback.replace(/\.(xlsx|zip|csv\.gz)$/i, "." + ext) : fallback);
}
async function download(response: Response, name: string, transfer?: Transfer) {
  const { headers, body } = response;
  const type = headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!body || type.includes("json") || type === "text/html") {
    await body?.cancel();
    throw new ApiError("invalid-response");
  }
  const total = headers.has("content-encoding") ? 0 : Number(headers.get("content-length"));
  let received = 0;
  const source =
    total > 0 && transfer
      ? new Response(
          body.pipeThrough(
            new TransformStream<Uint8Array, Uint8Array>({
              transform(chunk, controller) {
                received += chunk.length;
                transfer.progress(Math.min(99, Math.floor((received * 100) / total)));
                controller.enqueue(chunk);
              },
            }),
          ),
          { headers },
        )
      : response;
  const blob = await source.blob();
  transfer?.signal.throwIfAborted();
  if (!blob.size || (total > 0 && blob.size !== total)) throw new ApiError("invalid-response");
  // Some endpoints return a JSON error with a generic binary or text content type.
  const lead = await blob.slice(0, 512).text();
  if (/^\s*(?:\{[\s\S]*?"(?:error|errors|message|success)"\s*:|<!doctype html|<html)/i.test(lead))
    throw new ApiError("invalid-response");
  transfer?.signal.throwIfAborted();
  saveBlob(blob, fileName(headers, name));
}
export async function downloadTelemetry(
  range: RangeQuery,
  token: string,
  name = "telemetry.csv.gz",
  transfer?: Transfer,
) {
  const { boardId, tsFrom, tsUntil } = range;
  if (
    !boardId.trim() ||
    ![tsFrom, tsUntil].every((t) => Number.isSafeInteger(t) && Math.abs(t) <= 8640000000000000) ||
    tsFrom > tsUntil
  )
    throw new RangeError("Invalid export range");
  const query = {
    boardId,
    tsFrom,
    tsUntil,
    propNames: allTelemetry,
    limit: config.api.exportLimit,
  };
  return download(
    await fetchResponse(
      "GET",
      (config.api.history + "?" + createTelemetryQuery(query, true)) as `/api/${string}`,
      token,
      transfer?.signal,
      undefined,
      true,
    ),
    name,
    transfer,
  );
}
export async function downloadRecording(
  recordingId: string | number,
  token: string,
  name = "recording.zip",
  transfer?: Transfer,
) {
  return download(
    await fetchResponse("POST", "/api/recordings/downloadRecording", token, transfer?.signal, {
      recordingId,
    }),
    name,
    transfer,
  );
}
