import { CompactView } from "../../src/components/Telemetry/CompactView";
import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { tileFixture } from "../tileFixture";
import { formatHistory } from "../../src/utils/formatTelemetry";
import { historyStreams } from "../../src/utils/telemetryRows";
import { initialUnits } from "../../src/utils/registry";
import { defaults } from "../../src/utils/averaging";
import { GridView } from "../../src/components/Telemetry/GridView";
import * as tiles from "../../src/components/Telemetry/Tile";
import { TilePlot, temperatureSeries, tickIndices } from "../../src/components/Telemetry/TilePlot";
const boardId = "00000123";
function fixture(): tiles.ViewProps["chart"] {
  const data: tiles.ViewProps["chart"]["data"] = {};
  for (const [p, rows] of historyStreams(tileFixture(), { boardId }))
    data[p] = formatHistory(rows, initialUnits, defaults[p]);
  return {
    data,
    window: null,
    channels: {},
    periodMs: 30000,
    buckets: 32,
    units: initialUnits,
    isLoading: false,
    isNoData: false,
    error: undefined,
    timeFormat: "HH:mm:ss",
  };
}
it("chooses the last measurement per epoch bucket including exact boundaries", () => {
  const points = fixture().data.TEMP!;
  const subset = [-1, 0, 99, 100, 101, 200].map((timestamp) => ({ ...points[0]!, timestamp }));
  expect(temperatureSeries(subset, 100).map((p) => p.timestamp)).toEqual([-1, 99, 101, 200]);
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
  const view = () => <View chart={{ ...chart }} boardId={boardId} changeTab={changeTab} />;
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
    <TilePlot
      points={points}
      param="EC"
      unit="mS/cm"
      interval={0}
      window={{ from, to: from + 1000 }}
    />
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

it.each([1, 2, 50])(
  "plots all %i backend temperatures at device time inside a partial domain",
  (n) => {
    const points = Array.from({ length: n }, (_, i) => ({
      ...fixture().data.TEMP![0]!,
      timestamp: 250 + i,
      values: { TEMP: i },
    }));
    const { container } = render(
      <TilePlot
        points={points}
        param="TEMP"
        unit="°C"
        interval={100}
        window={{ from: 0, to: 1000 }}
      />,
    );
    const bars = container.querySelectorAll("rect");
    expect(bars).toHaveLength(n);
    expect(bars[0]!.parentElement?.getAttribute("transform")).toBe("translate(25 0)");
    expect(Number(bars[n - 1]!.getAttribute("x"))).toBeLessThan(30);
    if (n === 1) expect(container.querySelector("i")?.style.left).toBe("25%");
  },
);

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
    return (
      <TilePlot points={data} window={{ from: 0, to: 1000 }} interval={0} unit="mS/cm" param="EC" />
    );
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
