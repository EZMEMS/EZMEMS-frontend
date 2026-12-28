import { StrictMode } from "react";
import { act, render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { UserContext } from "../../src/UserContext";
import { AuthProvider } from "../../src/context/AuthContext";
import { onPrem } from "../../src/context/onPrem";
import { useSettingsStore, useSetting } from "../../src/context/SettingsContext";
import {
  WSMgr,
  useSocketSession,
  useConnections,
  useBoardReports,
} from "../../src/components/WSMgr";
import { createChartHistory } from "../../src/svc/chartHistory";
import { useChartData, tabs } from "../../src/utils/hooks/useChartData";
import { mockSockets } from "./mockSockets";

it("isolates live renders and guards rapid period changes, live merge and static return", async () => {
  const { live } = mockSockets();
  const replies: ((response: Response) => void)[] = [];
  const fetcher = vi
    .mocked(fetch)
    .mockImplementation(() => new Promise((resolve) => replies.push(resolve)));
  const cache = createChartHistory(onPrem);
  const tab = tabs.find((t) => t.id === "TEMP")!;
  let session: ReturnType<typeof useSocketSession>;
  let store: ReturnType<typeof useSettingsStore>;
  let chart!: ReturnType<typeof useChartData>;
  const shell = vi.fn();
  function Shell() {
    session = useSocketSession();
    store = useSettingsStore();
    useConnections();
    useBoardReports();
    useSetting("period");
    shell();
    return null;
  }
  function Chart() {
    chart = useChartData("001", tab, cache);
    return null;
  }
  const ui = render(
    <StrictMode>
      <AuthProvider>
        <UserContext.Provider value={{ sessionUUID: "fixture", sensorTypes: null, errors: {} }}>
          <WSMgr>
            <Shell />
          </WSMgr>
        </UserContext.Provider>
      </AuthProvider>
    </StrictMode>,
  );
  await waitFor(() => expect(live.length).toBeGreaterThan(0));
  act(() => {
    session!.selectBoard("001");
    live.at(-1)!.open();
  });
  ui.rerender(
    <StrictMode>
      <AuthProvider>
        <UserContext.Provider value={{ sessionUUID: "fixture", sensorTypes: null, errors: {} }}>
          <WSMgr>
            <Shell />
            <Chart />
          </WSMgr>
        </UserContext.Provider>
      </AuthProvider>
    </StrictMode>,
  );
  await waitFor(() => expect(replies).toHaveLength(1));
  for (const [i, period] of ([60, 300] as const).entries()) {
    act(() => store.update({ period }));
    await waitFor(() => expect(replies).toHaveLength(i + 2));
    expect(fetcher.mock.calls[i]![1]?.signal?.aborted).toBe(true);
  }
  const base = Date.now() - 2004000;
  const before = shell.mock.calls.length;
  for (let batch = 0; batch < 20; batch++) {
    act(() => {
      for (let i = 0; i < 100; i++)
        live.at(-1)!.receive({
          BOARD_ID: "001",
          propNames: ["TEMP"],
          TEMP: 7,
          UT64: base + (batch * 100 + i) * 1000,
          ts: 5,
        });
    });
  }
  expect(shell).toHaveBeenCalledTimes(before);
  expect(fetcher).toHaveBeenCalledTimes(3);
  await waitFor(() => expect(chart.isNoData).toBe(false));
  const first = chart.data.TEMP;
  let copies = 0;
  for (let n = 0; n < 100; n++) if (session!.readPoints("001", "TEMP") !== first) copies++;
  expect(copies).toBe(0);
  const answer = (TEMP: number) =>
    Response.json({ results: { TEMP: [{ UT64: base + 2000000, ts: 1, TEMP }] } });
  await act(async () => {
    replies[2]!(answer(15));
    replies[0]!(answer(11));
    replies[1]!(answer(12));
  });
  expect(chart.data.TEMP?.at(-1)?.values.TEMP).toBe(15);
  expect(session!.coverage("TEMP").historical).toMatchObject({
    status: "returned",
    first: base + 2000000,
    last: base + 2000000,
  });
  expect(session!.coverage("PRS").historical?.status).toBe("unknown");
  expect(chart.data.TEMP?.length).toBeGreaterThan(1);
  act(() => store.update({ isStatic: true }));
  await waitFor(() => expect(replies).toHaveLength(4));
  expect(chart.isLoading).toBe(true);
  act(() => store.update({ isStatic: false }));
  await waitFor(() => expect(replies).toHaveLength(5));
  expect(fetcher.mock.calls[3]![1]?.signal?.aborted).toBe(true);
  await act(async () => {
    replies[4]!(answer(25));
    replies[3]!(answer(50));
  });
  expect(chart.data.TEMP?.at(-1)?.values.TEMP).toBe(25);
  const count = live.length;
  act(() => live.at(-1)!.disconnect());
  await waitFor(() => expect(live.length).toBeGreaterThan(count), { timeout: 10000 });
  act(() => live.at(-1)!.open());
  await waitFor(() => expect(replies).toHaveLength(6));
  await act(async () => replies[5]!(Response.json({ results: { TEMP: [] } })));
  expect(session!.coverage("TEMP").historical?.status).toBe("empty");
  expect(chart.isNoData).toBe(true);
  act(() => store.selectUnit("TEMP", "°F"));
  expect(fetcher).toHaveBeenCalledTimes(6);
});
