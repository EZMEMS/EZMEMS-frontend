import { StrictMode, type PropsWithChildren } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { SettingsContext } from "../../src/context/SettingsContext";
import { AuthProvider } from "../../src/context/AuthContext";
import { onPrem } from "../../src/context/onPrem";
import { createChartHistory, type ChartQuery } from "../../src/svc/chartHistory";
import { createSettings } from "../../src/utils/settings";
import { tabs, useChartData } from "../../src/utils/hooks/useChartData";

it("reuses composite List history while projecting only selected scalar metrics", async () => {
  localStorage.setItem("INIT_IS_STATIC", "true");
  localStorage.setItem("INIT_DATES", JSON.stringify({ from: 0, to: 300000000 }));
  const store = createSettings(),
    cache = createChartHistory(onPrem);
  const list = tabs.find((t) => t.id === "list")!;
  const request = vi.mocked(fetch).mockImplementation(async () =>
    Response.json({
      results: {
        TEMP: [{ UT64: 1, ts: 510, TEMP: 0 }],
        EC: [{ UT64: 8, ts: 120, EC: 2 }],
        PH: [{ UT64: 300000001, PH: 7 }],
        ABS: [{ UT64: 3, 415: 1 }],
        UV: [{ UT64: 4, "UV-A ABS": 0.1 }],
      },
    }),
  );
  const wrapper = ({ children }: PropsWithChildren) => (
    <AuthProvider>
      <SettingsContext.Provider value={store}>{children}</SettingsContext.Provider>
    </AuthProvider>
  );
  const ui = renderHook(
    ({ enabled }: { enabled: ("TEMP" | "EC")[] }) => useChartData("01", list, cache, true, enabled),
    { wrapper, initialProps: { enabled: ["TEMP"] as ("TEMP" | "EC")[] } },
  );
  await waitFor(() => expect(ui.result.current.data.TEMP).toHaveLength(1));
  const old = ui.result.current.data.TEMP;
  expect(ui.result.current.available?.has("EC")).toBe(true);
  expect(ui.result.current.available?.has("PH")).toBe(false);
  expect(Object.keys(ui.result.current.data)).toEqual(["TEMP"]);
  expect(ui.result.current.channels).toEqual({});
  expect(decodeURIComponent(String(request.mock.calls[0]![0]))).toContain("ABS,T90,UV");
  ui.rerender({ enabled: [] });
  expect(ui.result.current.isNoData).toBe(true);
  expect(ui.result.current.available?.has("TEMP")).toBe(true);
  ui.rerender({ enabled: ["TEMP", "EC"] });
  expect(ui.result.current.data.TEMP).toBe(old);
  expect(ui.result.current.data.EC?.[0]?.values.EC).toBe(2);
  act(() => store.selectUnit("TEMP", "°F"));
  expect(ui.result.current.data.TEMP?.[0]?.values.TEMP).toBe(32);
  expect(request).toHaveBeenCalledTimes(1);
  ui.unmount();
  cache.clear();
});

const query: ChartQuery = {
  boardId: "0001",
  propNames: ["TEMP", "PRS"],
  limit: 1000,
  tsFrom: 100,
  tsUntil: 200,
};
const row = { UT64: 10, ts: 198, TEMP: 20, PRS: 123 };
const results = { TEMP: [row], PRS: [row] };
const response = () => Response.json({ results });

it("shares exact work until the final release, reuses covered properties, expires and evicts", async () => {
  const cache = createChartHistory(onPrem);
  const fetcher = vi.mocked(fetch).mockImplementation(async () => response());
  const first = cache.acquire(query),
    second = cache.acquire(query);
  first.release();
  const streams = await second.promise;
  expect(streams.get("TEMP")?.[0]).toMatchObject({
    deviceTime: 10,
    receivedAt: 198,
  });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(String(fetcher.mock.calls[0]![0])).toContain(
    "/api/telemetry/get?propNames=TEMP%2CPRS&boardId=0001&tsFrom=100&tsUntil=200&limit=1000&download=false",
  );
  expect(fetcher.mock.calls[0]![1]?.method).toBe("GET");
  expect(await cache.acquire({ ...query, propNames: ["TEMP"] }).promise).toBe(streams);
  for (const patch of [
    { limit: 5 },
    { boardId: "1" },
    { tsFrom: 101 },
    { tsUntil: 201 },
    { props: "a&b" },
  ]) {
    expect(await cache.acquire({ ...query, ...patch }).promise).not.toBe(streams);
  }
  expect(fetcher).toHaveBeenCalledTimes(6);
  const now = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 31000);
  try {
    const newer = await cache.acquire(query).promise;
    expect(newer).not.toBe(streams);
    for (let i = 0; i < 8; i++) await cache.acquire({ ...query, boardId: String(i) }).promise;
    expect(await cache.acquire(query).promise).not.toBe(newer);
  } finally {
    now.mockRestore();
  }
});

it("does not reuse missing, malformed, mismatched or failed responses", async () => {
  const cache = createChartHistory(onPrem);
  const fetcher = vi.mocked(fetch);
  for (const data of [
    {},
    { PRS: [{}] },
    { TEMP: [row] },
    { TEMP: [{ BOARD_ID: "1", UT64: 5 }], PRS: [{}] },
  ]) {
    fetcher.mockResolvedValueOnce(Response.json({ results: data }));
    const streams = await cache.acquire(query).promise;
    expect(streams.has("PRS")).toBe(false);
    cache.clear();
  }
  for (const data of [{ error: "failed", results }, { results: null }, { results: { TEMP: {} } }]) {
    fetcher.mockResolvedValueOnce(Response.json(data));
    await expect(cache.acquire(query).promise).rejects.toMatchObject({ kind: "invalid-response" });
  }
  fetcher.mockResolvedValueOnce(response());
  expect((await cache.acquire(query).promise).size).toBe(2);
  expect(fetcher).toHaveBeenCalledTimes(8);
});

it("runs static StrictMode without a socket provider, rejects late data and reprojects cached units", async () => {
  localStorage.setItem("INIT_UNITS", JSON.stringify({ TEMP: "°C", TMP: "°F" }));
  localStorage.setItem("INIT_IS_STATIC", "true");
  localStorage.setItem("INIT_DATES", JSON.stringify({ from: 0, to: 300000000 }));
  const store = createSettings(),
    cache = createChartHistory(onPrem);
  expect(store.getCurrent().units).not.toHaveProperty("TMP");
  const replies: ((r: Response) => void)[] = [];
  const fetcher = vi
    .mocked(fetch)
    .mockImplementation(() => new Promise((resolve) => replies.push(resolve)));
  const aborted = (i: number) => fetcher.mock.calls[i]![1]?.signal?.aborted;
  const wrapper = ({ children }: PropsWithChildren) => (
    <StrictMode>
      <AuthProvider>
        <SettingsContext.Provider value={store}>{children}</SettingsContext.Provider>
      </AuthProvider>
    </StrictMode>
  );
  const ui = renderHook(
    ({ id, tab }) =>
      useChartData(
        id,
        tabs.find((t) => t.id === tab)!,
        cache,
      ),
    { wrapper, initialProps: { id: "01", tab: "TEMP" } },
  );
  await waitFor(() => expect(replies).toHaveLength(1));
  ui.rerender({ id: "02", tab: "TEMP" });
  await waitFor(() => expect(replies).toHaveLength(2));
  expect(aborted(0)).toBe(true);
  ui.rerender({ id: "02", tab: "PRS" });
  await waitFor(() => expect(replies).toHaveLength(3));
  expect(aborted(1)).toBe(true);
  await act(async () => replies[2]!(response()));
  expect(ui.result.current.data.PRS?.[0]?.sample.boardId).toBe("02");
  expect(ui.result.current.data.TEMP).toBeUndefined();
  await act(async () => {
    replies[0]!(response());
    replies[1]!(response());
  });
  expect(ui.result.current.data.PRS).toHaveLength(1);
  ui.rerender({ id: "02", tab: "TEMP" });
  await waitFor(() => expect(replies).toHaveLength(4));
  await act(async () =>
    replies[3]!(
      Response.json({ results: { TEMP: [row, { UT64: 30, TEMP: 0 }, { ts: 42, TEMP: 5 }] } }),
    ),
  );
  expect(ui.result.current.timeFormat).toBe("DD/MM HH:mm:ss");
  expect(ui.result.current.data.TEMP?.map((p) => p.timestamp)).toEqual([10, 30]);
  expect(ui.result.current.data.TEMP?.[1]?.sample.receivedAt).toBeUndefined();
  expect(ui.result.current.data.TEMP?.[0]?.values.TEMP).toBe(20);
  act(() => store.selectUnit("TEMP", "°F"));
  expect(ui.result.current.data.TEMP?.[0]?.values.TEMP).toBe(68);
  expect(replies).toHaveLength(4);
  act(() => store.update({ dates: { from: 1, to: 2 } }));
  await waitFor(() => expect(replies).toHaveLength(5));
  act(() => store.update({ isStatic: false }));
  expect(aborted(4)).toBe(true);
  await act(async () => replies[4]!(response()));
  expect(ui.result.current.isNoData).toBe(true);
  act(() => store.update({ isStatic: true }));
  await waitFor(() => expect(replies).toHaveLength(6));
  ui.unmount();
  expect(aborted(5)).toBe(true);
  replies[5]!(response());
});

it("batches compatible readers, shares in-flight subsets and only asks for missing metrics", async () => {
  const cache = createChartHistory(onPrem);
  const fetcher = vi.mocked(fetch).mockImplementation(async () => response());
  const a = cache.acquire({ ...query, propNames: ["TEMP"] });
  const b = cache.acquire({ ...query, propNames: ["PRS"] });
  expect(b.status.get("PRS")).toBe("requested");
  await Promise.resolve();
  const c = cache.acquire(query);
  a.release();
  b.release();
  expect((await c.promise).size).toBe(2);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0]![1]?.signal?.aborted).toBe(false);
  fetcher.mockResolvedValueOnce(Response.json({ results: { EC: [] } }));
  const d = cache.acquire({ ...query, propNames: ["TEMP", "EC", "PH"] });
  expect((await d.promise).size).toBe(2);
  expect(Object.fromEntries(d.status)).toEqual({ TEMP: "returned", EC: "empty", PH: "unknown" });
  expect(String(fetcher.mock.calls[1]![0])).toContain("propNames=EC%2CPH");
  await cache.acquire({ ...query, propNames: ["EC"] }).promise;
  expect(fetcher).toHaveBeenCalledTimes(2);
  cache.clear();
});
it("expires idle entries and detaches its timer on owner disposal", async () => {
  vi.useFakeTimers();
  try {
    const cache = createChartHistory(onPrem);
    vi.mocked(fetch).mockImplementation(async () => response());
    await cache.acquire(query).promise;
    await vi.advanceTimersByTimeAsync(29999);
    expect(cache.size).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(cache.size).toBe(0);
    await cache.acquire(query).promise;
    cache.clear();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
it.each([0, 1, 2, 17, 2501])(
  "preserves %i historical observations and isolates incomplete peers",
  async (n) => {
    const cache = createChartHistory(onPrem);
    const TEMP = Array.from({ length: n }, (_, UT64) => ({ ...row, UT64, TEMP: UT64 / 7 }));
    const fetcher = vi
      .mocked(fetch)
      .mockResolvedValueOnce(Response.json({ results: { TEMP, PRS: [row, {}] } }))
      .mockResolvedValueOnce(response());
    const lease = cache.acquire(query);
    const rows = (await lease.promise).get("TEMP")!;
    expect(rows).toHaveLength(n);
    if (n) expect(rows[0]!.wire.TEMP).toBe((n - 1) / 7);
    expect(lease.status.get("PRS")).toBe("incomplete");
    expect((await cache.acquire(query).promise).get("TEMP")).toBe(rows);
    expect(String(fetcher.mock.calls[1]![0])).toContain("propNames=PRS&");
    cache.clear();
  },
);

it("keeps unrelated chart vectors stable during static unit switches", async () => {
  localStorage.setItem("INIT_IS_STATIC", "true");
  const store = createSettings(),
    cache = createChartHistory(onPrem);
  const fetcher = vi.mocked(fetch).mockResolvedValueOnce(response());
  const wrapper = ({ children }: PropsWithChildren) => (
    <SettingsContext.Provider value={store}>{children}</SettingsContext.Provider>
  );
  const ui = renderHook(() => useChartData("0001", tabs[0]!, cache), { wrapper });
  await waitFor(() => expect(ui.result.current.data.PRS).toHaveLength(1));
  const first = ui.result.current.data;
  act(() => store.selectUnit("TEMP", "°F"));
  expect(ui.result.current.data.PRS).toBe(first.PRS);
  expect(ui.result.current.data.TEMP).not.toBe(first.TEMP);
  expect(ui.result.current.data.TEMP?.[0]!.values.TEMP).toBe(68);
  expect(fetcher).toHaveBeenCalledTimes(1);
  ui.unmount();
  cache.clear();
});
