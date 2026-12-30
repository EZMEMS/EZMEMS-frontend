import { act, renderHook, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { initialUnits } from "../../src/utils/registry";
import { createChartHistory } from "../../src/svc/chartHistory";
import { onPrem } from "../../src/context/onPrem";
import { useRefinement } from "../../src/utils/hooks/useRefinement";
import { it, expect } from "vitest";
import { needsDetail } from "../../src/utils/hooks/useRefinement";
import { formatHistory } from "../../src/utils/formatTelemetry";
const points = (n: number) =>
  formatHistory(
    Array.from({ length: n }, (_, deviceTime) => ({
      property: "TEMP" as const,
      receivedAt: undefined,
      deviceTime,
      boardId: "01",
      wire: { TEMP: 0, UT64: deviceTime },
    })).reverse(),
    {},
  );
it.each([99, 100, 101])("counts %i actual measurements inside inclusive selection", (n) => {
  const rows = points(105);
  expect(rows[0]!.timestamp).toBe(0);
  expect(rows.at(-1)!.timestamp).toBe(104);
  expect(needsDetail({ TEMP: rows }, { from: 1, to: n })).toBe(n < 100);
  rows[6]!.values.TEMP = NaN;
  expect(needsDetail({ TEMP: rows }, { from: 0, to: 99 })).toBe(true);
  expect(needsDetail({ TEMP: rows, PRS: [] }, { from: 0, to: 100 })).toBe(false);
});

it("keeps the brush local until completion and reuses dense subranges and sparse replies", async () => {
  const cache = createChartHistory(onPrem);
  const chart = {
    data: { TEMP: points(2) },
    units: initialUnits,
    history: {
      kind: "static" as const,
      boardId: "01",
      properties: ["TEMP" as const],
      from: 0,
      to: 500,
      cache,
    },
    channels: {},
    window: { mode: "history" as const, from: 0, to: 500 },
    isNoData: false,
    isLoading: false,
    timeFormat: "",
    error: undefined,
  };
  const fetcher = vi
    .mocked(fetch)
    .mockResolvedValueOnce(
      Response.json({
        results: { TEMP: Array.from({ length: 151 }, (_, UT64) => ({ UT64, TEMP: 0 })) },
      }),
    )
    .mockResolvedValueOnce(Response.json({ results: { TEMP: [] } }));
  const range = { from: 0, to: 200 };
  const ui = renderHook((zoom) => useRefinement(chart, zoom), { initialProps: range });
  expect(fetcher).not.toHaveBeenCalled();
  act(() => ui.result.current.finish(range));
  await waitFor(() => expect(ui.result.current.selected.TEMP).toHaveLength(151));
  const complete = (to: number) => {
    const next = { from: 0, to };
    ui.rerender(next);
    act(() => ui.result.current.finish(next));
  };
  complete(99);
  expect(fetcher).toHaveBeenCalledTimes(1);
  complete(98);
  await waitFor(() => expect(ui.result.current.selected.TEMP).toHaveLength(0));
  complete(98);
  expect(fetcher).toHaveBeenCalledTimes(2);
  ui.unmount();
  cache.clear();
});
