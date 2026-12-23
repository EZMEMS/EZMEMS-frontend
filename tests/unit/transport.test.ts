import { it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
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
  const createObjectURL = vi.fn(() => "blob:test"),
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
  const { result } = renderHook(() => useTelemetryDownloader());
  const ms = new Date(2020, 0, 1).getTime();
  const start = () =>
    result.current.downloadTelemetry({ tsFrom: ms, tsUntil: ms, boardId: "001", accessToken: "" });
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
  expect(names).toHaveLength(2);
});
