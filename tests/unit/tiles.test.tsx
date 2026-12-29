import { SettingsContext } from "../../src/context/SettingsContext";
import { createSettings } from "../../src/utils/settings";
import { CompactView } from "../../src/components/Telemetry/CompactView";
import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { tileFixture } from "../tileFixture";
import { formatHistory } from "../../src/utils/formatTelemetry";
import { historyStreams } from "../../src/utils/telemetryRows";
import { initialUnits } from "../../src/utils/registry";

import { GridView } from "../../src/components/Telemetry/GridView";
import * as tiles from "../../src/components/Telemetry/Tile";
import { TilePlot, tickIndices } from "../../src/components/Telemetry/TilePlot";
const boardId = "00000123";
function fixture(): tiles.ViewProps["chart"] {
  const data: tiles.ViewProps["chart"]["data"] = {};
  for (const [p, rows] of historyStreams(tileFixture(), { boardId }))
    data[p] = formatHistory(rows, initialUnits);
  return {
    data,
    window: { from: data.TEMP![0]!.timestamp, to: data.TEMP!.at(-1)!.timestamp, mode: "history" },
    channels: {},
    units: initialUnits,
    isLoading: false,
    isNoData: false,
    error: undefined,
    timeFormat: "HH:mm:ss",
  };
}
it("selects readable tick indices", () => {
  expect([0, 1, 4, 5, 9].map(tickIndices)).toEqual([[], [0], [0, 3], [0, 3, 4], [0, 4, 8]]);
});
it("keeps blank, invalid and zero separate and applies tile precision", () => {
  for (const v of [undefined, null, "", NaN, Infinity]) expect(tiles.tileNumber(v, "Bar")).toBe("");
  expect(tiles.tileNumber(0, "Bar")).toBe("0.000");
  expect(tiles.tileNumber(-1.299, "NTU")).toBe("-1.2");
  expect(tiles.tileNumber(7.125, "pH")).toBe("7.13");
  expect(tiles.tileNumber(1.9999, "gpm")).toBe("1.999");
  expect(tiles.tileNumber(9999.9, "mL/min")).toBe("9999");
});
it.each([
  { View: GridView, name: "grid" },
  { View: CompactView, name: "compact" },
])("$name updates one stream without rerendering unrelated readings", ({ View }) => {
  const chart = fixture();
  const changeTab = vi.fn();
  const settings = createSettings();
  const view = () => (
    <SettingsContext.Provider value={settings}>
      <View chart={{ ...chart }} boardId={boardId} changeTab={changeTab} />
    </SettingsContext.Provider>
  );
  const spy = vi.spyOn(tiles, "Reading");
  const { rerender, container } = render(view());
  spy.mockClear();
  const before = performance.now();
  for (let i = 0; i < 100; i++) {
    const points = chart.data.TEMP!;
    chart.data.TEMP = [
      ...points.slice(1),
      { ...points.at(-1)!, timestamp: points.at(-1)!.timestamp + 1000, values: { TEMP: i } },
    ];
    rerender(view());
  }
  console.info(
    View.name,
    "100 TEMP updates (ms)",
    Math.round(performance.now() - before),
    "readings rendered",
    spy.mock.calls.length,
  );
  expect(spy.mock.calls.map(([props]) => props.graph.param)).toEqual(Array(100).fill("TEMP"));
  expect(container.querySelector("[data-param=TEMP] .measure")?.textContent).toBe("99.0°C");
  spy.mockRestore();
});

it("positions live samples by device time and moves an unchanged curve through silence", () => {
  const points = fixture()
    .data.EC!.slice(0, 3)
    .map((p, i) => ({ ...p, timestamp: [100, 200, 500][i]! }));
  const view = (from: number) => (
    <TilePlot points={points} param="EC" unit="mS/cm" window={{ from, to: from + 1000 }} />
  );
  const { container, rerender } = render(view(0));
  const line = container.querySelector("path[stroke]")!;
  const d = line.getAttribute("d");
  expect(d).toMatch(/^M0 .* 10 .* 40 /);
  expect(line.parentElement?.getAttribute("transform")).toBe("translate(10 0)");
  rerender(view(50));
  expect(line.getAttribute("d")).toBe(d);
  expect(line.parentElement?.getAttribute("transform")).toBe("translate(5 0)");
});

it.each([1, 2, 50])("positions buckets for %i historical values inside a partial domain", (n) => {
  const points = Array.from({ length: n }, (_, i) => ({
    ...fixture().data.TEMP![0]!,
    timestamp: 250 + i,
    values: { TEMP: i },
  }));
  const { container } = render(
    <TilePlot points={points} param="TEMP" unit="°C" window={{ from: 0, to: 1000 }} />,
  );
  const bars = container.querySelectorAll("rect");
  expect(bars).toHaveLength(n === 50 ? 2 : 1);
  expect(Number(bars[0]!.getAttribute("x"))).toBeCloseTo((7.1 * 100) / 30);
  expect(Number(bars[0]!.getAttribute("width"))).toBeCloseTo(80 / 30);
  expect(Number(bars[bars.length - 1]!.getAttribute("x"))).toBeLessThan(30);
  expect(points).toHaveLength(n);
});

it("updates the join with the same cubic controls as a full redraw", () => {
  const base = fixture().data.EC![0]!;
  const points = Array.from({ length: 100 }, (_, i) => ({
    ...base,
    timestamp: 100 + i,
    values: { EC: i % 9 },
  }));
  const tail = (v: number) => {
    const copy = { ...base, timestamp: 201, values: { EC: v } };
    delete copy.historical;
    return copy;
  };
  const view = (v: number, split: boolean) => {
    const data = [...points, tail(v)].map((p) => {
      if (split && p.historical) return p;
      const copy = { ...p };
      delete copy.historical;
      return copy;
    });
    return <TilePlot points={data} window={{ from: 0, to: 1000 }} unit="mS/cm" param="EC" />;
  };
  const { container, rerender } = render(view(3, true));
  const paths = () =>
    Array.from(container.querySelectorAll("path[stroke]"), (p) => p.getAttribute("d")!);
  const first = paths();
  expect(first).toHaveLength(2);
  rerender(view(7, true));
  const next = paths();
  expect(next[0]).toBe(first[0]);
  expect(next[1]).not.toBe(first[1]);
  rerender(view(7, false));
  expect(paths()).toEqual([next[0] + next[1]!.slice(next[1]!.indexOf("C"))]);
});

it("renders zero, signed and missing TEMP separately and excludes invisible extrema", () => {
  const base = fixture().data.TEMP![0]!;
  const points = [-100, -4, 0, NaN, 6, 100].map((TEMP, i) => ({
    ...base,
    timestamp: 100 * i,
    values: { TEMP },
  }));
  const { container } = render(
    <TilePlot
      points={points}
      unit="°C"
      param="TEMP"
      window={{ from: 100, to: 400, mode: "history" }}
    />,
  );
  const plot = container.querySelector(".tile-plot")!;
  expect(plot.getAttribute("data-low")).toBe("-5");
  expect(plot.getAttribute("data-high")).toBe("7");
  const bars = plot.querySelectorAll("rect");
  expect(bars).toHaveLength(3);
  expect(Number(bars[1]!.getAttribute("height"))).toBeGreaterThan(0);
  expect(Number(bars[0]!.getAttribute("y"))).toBeGreaterThan(Number(bars[2]!.getAttribute("y")));
});
