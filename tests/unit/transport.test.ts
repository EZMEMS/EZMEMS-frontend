import { createElement } from "react";
import { AuthProvider } from "../../src/context/AuthContext";
import { it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  fileName,
  history,
  downloadRecording,
  downloadTelemetry,
  createTelemetryQuery,
} from "../../src/svc/telemetryMgmt";
import useTelemetryDownloader from "../../src/utils/hooks/useTelemetryDownloader";
const query = {
  boardId: "a +/=",
  propNames: ["TEMP", "ACC"],
  tsFrom: 0,
  tsUntil: 20,
  limit: 3,
  props: "a&b",
} as const;
const mock = () => vi.mocked(fetch);
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("preserves the full envelope, encoded selector and signal", async () => {
  const data = { results: { TEMP: [] }, error: null, data: 1 };
  mock().mockResolvedValue(Response.json(data));
  const signal = new AbortController().signal;
  expect(await history(query, "", signal)).toEqual(data);
  expect(mock()).toHaveBeenCalledWith(
    expect.stringContaining(
      "/api/telemetry/get?propNames=TEMP%2CACC&boardId=a+%2B%2F%3D&tsFrom=0&tsUntil=20&limit=3&download=false&props=a%26b",
    ),
    expect.objectContaining({ method: "GET", signal }),
  );
  expect(createTelemetryQuery({ ...query, propNames: null, props: "" }).has("props")).toBe(false);
});
it("rejects malformed responses and HTTP errors", async () => {
  for (const body of ["", "[]", "{}", "null"]) {
    mock().mockResolvedValue(new Response(body));
    await expect(history(query, "")).rejects.toMatchObject({ kind: "invalid-response" });
  }
  mock().mockResolvedValue(new Response(null, { status: 403 }));
  await expect(downloadRecording(0, "")).rejects.toMatchObject({ kind: "http", status: 403 });
});
function blobs() {
  const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:test"),
    revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
  const names: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  mock().mockImplementation(async () => new Response(new Uint8Array([0, 255])));
  return { names, createObjectURL, revokeObjectURL };
}
it("keeps opaque bytes and recording body, cleans links", async () => {
  const { names, createObjectURL, revokeObjectURL } = blobs();
  await downloadRecording(0, "", "name.zip");
  await downloadTelemetry(query, "");
  expect(mock().mock.calls[0]?.[1]?.body).toBe('{"recordingId":0}');
  expect(names).toEqual(["name.zip", "telemetry.csv.gz"]);
  expect(createObjectURL).toHaveBeenCalledWith(expect.objectContaining({ size: 2 }));
  expect(revokeObjectURL).toHaveBeenCalledTimes(2);
  expect(document.querySelector("a")).toBeNull();
});
it("tracks local filenames, timeout, failure and UI stop", async () => {
  vi.useFakeTimers();
  const { names } = blobs();
  const { result } = renderHook(() => useTelemetryDownloader(), {
    wrapper: ({ children }) => createElement(AuthProvider, {}, children),
  });
  const ms = new Date(2020, 0, 1).getTime();
  const start = () => result.current.downloadTelemetry({ tsFrom: ms, tsUntil: ms, boardId: "001" });
  await act(start);
  expect(names[0]).toBe("telemetry_001_from_2020-01-01_00-00-00_to_2020-01-01_00-00-00.xlsx");
  expect(mock().mock.calls[0]?.[0]).toContain("limit=500000&download=true");
  expect(result.current.status).toBe("success");
  act(() => {
    vi.advanceTimersByTime(2750);
  });
  expect(result.current.isDownloading).toBe(false);
  mock().mockRejectedValueOnce(new Error());
  await act(start);
  expect(result.current.status).toBe("failure");
  await act(async () => {
    const pending = start();
    result.current.stopDownload();
    await pending;
  });
  expect(result.current.status).toBe("aborted");
  expect(names).toHaveLength(1);
});

it("prefers UTF-8 and safe server names with media type fallbacks", () => {
  expect(fileName(new Headers({ "Content-Type": "application/gzip" }), "a.xlsx")).toBe("a.gz");
  const name = (value: string) => fileName(new Headers({ "Content-Disposition": value }), "a.xlsx");
  expect(name("attachment; filename=a.csv; filename*=UTF-8''%C2%B5%20test.csv")).toBe("µ test.csv");
  expect(name('attachment; filename="../a;b.zip"')).toBe("a;b.zip");
  expect(fileName(new Headers({ "Content-Type": "text/csv;charset=utf-8" }), "a.xlsx")).toBe(
    "a.csv",
  );
});
it("exports all properties and exact bytes with known-size progress", async () => {
  const { createObjectURL } = blobs();
  const progress = vi.fn(),
    signal = new AbortController().signal;
  mock().mockResolvedValueOnce(
    new Response(Uint8Array.of(0, 255, 17), { headers: { "Content-Length": "3" } }),
  );
  await downloadTelemetry(query, "", undefined, { signal, progress });
  expect(mock().mock.calls[0]?.[0]).toContain(
    "propNames=PRS%2CFLW%2CEC%2CPH%2CTEMP%2CACC%2CT90IR%2CT90VS%2CTDBK%2CTDIR%2CTDVS%2CTDUV%2CABS%2CT90%2CUV&boardId=a+%2B%2F%3D&tsFrom=0&tsUntil=20&limit=500000&download=true",
  );
  expect(progress).toHaveBeenCalled();
  expect(new Uint8Array(await createObjectURL.mock.calls[0]![0].arrayBuffer())).toEqual(
    Uint8Array.of(0, 255, 17),
  );
});
it("blocks invalid ranges, empty or incomplete files and error envelopes", async () => {
  const { names } = blobs();
  await expect(downloadTelemetry({ ...query, tsUntil: -1 }, "")).rejects.toThrow();
  expect(mock()).not.toHaveBeenCalled();
  for (const response of [
    new Response(null),
    new Response(""),
    new Response("a", { headers: { "content-length": "8" } }),
    Response.json({ error: "bad" }),
    new Response('{"error":"bad"}'),
  ]) {
    mock().mockResolvedValueOnce(response);
    await expect(downloadTelemetry(query, "")).rejects.toMatchObject({ kind: "invalid-response" });
  }
  expect(names).toEqual([]);
});

it.each(["stop", "unmount"])(
  "aborts outstanding fetch on %s and discards a late success",
  async (action) => {
    const { names } = blobs();
    const ui = renderHook(() => useTelemetryDownloader(), {
      wrapper: ({ children }) => createElement(AuthProvider, {}, children),
    });
    let resolve!: (r: Response) => void;
    mock().mockImplementationOnce(
      () =>
        new Promise((ok) => {
          resolve = ok;
        }),
    );
    const start = () => ui.result.current.downloadTelemetry(query);
    let pending!: Promise<void>;
    await act(async () => {
      pending = start();
      await start();
    });
    expect(mock()).toHaveBeenCalledTimes(1);
    if (action === "stop") act(() => ui.result.current.stopDownload());
    else ui.unmount();
    expect(mock().mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    resolve(new Response("late"));
    await pending;
    expect(names).toEqual([]);
  },
);
