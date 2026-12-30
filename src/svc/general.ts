import { config } from "../config";

export class ApiError extends Error {
  constructor(
    readonly kind: "network" | "http" | "invalid-response",
    readonly status?: number,
    readonly payload?: unknown,
  ) {
    super("API request failed (" + kind + ")");
  }
}

type Path = `/api/${string}`;

async function request(
  method: "GET" | "POST",
  path: Path,
  token: string | undefined,
  signal?: AbortSignal,
  args?: unknown,
): Promise<unknown> {
  const response = await fetchResponse(method, path, token, signal, args);
  let result: unknown;
  try {
    result = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("invalid-response", response.status);
  }
  if (result && typeof result === "object" && "data" in result) return result.data;
  if (method === "POST") return result;
  throw new ApiError("invalid-response", response.status);
}

export async function fetchResponse(
  method: "GET" | "POST",
  path: Path,
  token: string | undefined,
  signal?: AbortSignal,
  args?: unknown,
  jsonHeader = false,
): Promise<Response> {
  const headers = new Headers({ authorization: `Bearer ${token}` });
  const options: RequestInit = { method, headers, signal: signal ?? null };
  if (
    method === "GET" &&
    (path.startsWith(config.api.history + "?") || path === "/api/admin/getMyBoards")
  )
    options.cache = "no-store";
  if (jsonHeader) headers.set("Content-Type", "application/json");
  if (method === "POST") {
    headers.set("Content-Type", "application/json");
    options.body = JSON.stringify(args);
  }

  let response: Response;
  try {
    response = await fetch(config.connection.origin + path, options);
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("network");
  }

  if (!response.ok) {
    const payload: unknown =
      method === "POST" ? await response.json().catch(() => undefined) : undefined;
    throw new ApiError("http", response.status, payload);
  }
  return response;
}
export const generalSvc = {
  getSvc: (token: string | undefined, path: Path, signal?: AbortSignal) =>
    request("GET", path, token, signal),
  postSvc: (args: unknown, token: string, path: Path, signal?: AbortSignal) =>
    request("POST", path, token, signal, args),
};
