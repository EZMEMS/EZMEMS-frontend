import { render, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { TimeBrush } from "../../src/components/Telemetry/TimeBrush";
import { tileNumber } from "../../src/components/Telemetry/Tile";
import { automatic, visible } from "../../src/utils/chartPresentation";
import { historyStreams } from "../../src/utils/telemetryRows";
import { formatHistory } from "../../src/utils/formatTelemetry";
import {
  manualBounds,
  closest,
  linePaths,
  timeTicks,
  traces,
  singleScale,
} from "../../src/utils/singleChart";

const domain = { from: 0, to: 10000 };
const raw = [-1, 1000, 1100, 1500, 3000, 9000, 10001].map((UT64, i) => ({
  UT64,
  ts: 9999 - i,
  PRS: 9090,
  PRS_MEAN: [9999, 0, null, -2, 3, 4, -9999][i],
  PRS_MAX: i,
  PRS_MIN: -i,
  PRS_UNFILTERED: 2 * i,
  PRS_FRQ: 99999,
}));
const rows = historyStreams({ PRS: raw }, { boardId: "001" }).get("PRS")!;
const series = visible(formatHistory(rows, {}), domain);
it("positions the partial window by device time and never adds a measurement on a bridge", () => {
  const before = structuredClone(series);
  const paths = linePaths(
    series,
    "PRS",
    domain,
    { low: -5, high: 5 },
    { style: "dotted", detectMs: 500, maxBridgeMs: 2000 },
  );
  expect(paths).toEqual({
    line: "M10 50M15 70M30 20M90 10",
    dots: "M10 50h0M15 70h0M30 20h0M90 10h0",
    solid: "M10 50L15 70",
    dotted: "M15 70L30 20",
  });
  expect(closest(series, 0)).toBe(0);
  expect(closest(series, 1100)).toBe(1);
  expect(closest(series, 6000)).toBe(3);
  expect(closest(series, 9999)).toBe(4);
  expect(series[2]!.sample).toMatchObject({
    deviceTime: 1500,
    receivedAt: 9996,
    wire: { UT64: 1500, ts: 9996 },
  });
  expect(series).toEqual(before);
});
it("uses visible trace extrema with margins in the selected unit and keeps Frq off the axis", () => {
  const keys = traces("PRS").map((t) => t.field);
  expect(automatic(series, "PRS", singleScale("PRS", "mBar"), keys)).toEqual({
    low: -55,
    high: 60,
  });
  const converted = visible(formatHistory(rows, { PRS: "Bar" }), domain);
  expect(automatic(converted, "PRS", singleScale("PRS", "Bar"), keys)?.high).toBeCloseTo(0.06);
  const temp = formatHistory(
    historyStreams(
      {
        TEMP: [
          { UT64: 0, TEMP: 10 },
          { UT64: 1, TEMP: 20 },
        ],
      },
      { boardId: "001" },
    ).get("TEMP")!,
    { TEMP: "°F" },
  );
  expect(automatic(temp, "TEMP", singleScale("TEMP", "°F"), ["TEMP"])).toEqual({
    low: 46.4,
    high: 71.6,
  });
  expect(tileNumber(7.125, "pH", true)).toBe("7.12");
  expect(tileNumber(7.125, "pH")).toBe("7.13");
});
it("rejects invalid bounds independently from real zero", () => {
  for (const min of [null, "", "  ", "not a number", Infinity, 1, 2])
    expect(manualBounds({ min, max: 1 })).toBeUndefined();
  expect(manualBounds({ min: "0", max: "1" })).toEqual({ low: 0, high: 1 });
});
it("retains every dense historical coordinate and keeps both time endpoints", () => {
  const data = Array.from({ length: 4500 }, (_, i) => ({ UT64: i, ts: 10000 - i, EC: i % 2 }));
  const points = formatHistory(historyStreams({ EC: data }, { boardId: "a" }).get("EC")!, {});
  const { line } = linePaths(
    points,
    "EC",
    domain,
    { low: 0, high: 1 },
    { style: "empty", detectMs: 10, maxBridgeMs: 20 },
  );
  expect(line.match(/[ML]/g)).toHaveLength(4500);
  expect(line.endsWith("L44.99 0")).toBe(true);
  const ticks = timeTicks(domain, false);
  expect(ticks.map((t) => t.time)).toEqual([0, 1250, 2500, 3750, 5000, 6250, 7500, 8750, 10000]);
  expect(timeTicks({ from: 1, to: 1 }, true)).toHaveLength(1);
  expect(timeTicks({ from: 10, to: 12 }, false).map((t) => t.label.slice(-4))).toEqual([
    ".010",
    ".011",
    ".012",
  ]);
});
it("brushes sparse observations by time, supports an instant and resets without a query", () => {
  const onZoom = vi.fn();
  const view = (zoom: typeof domain | null) => (
    <TimeBrush finish={vi.fn()} points={series} domain={domain} zoom={zoom} onZoom={onZoom} />
  );
  const ui = render(view(null));
  const [start, end] = ui.getAllByRole("slider");
  fireEvent.keyDown(start!, { key: "End" });
  expect(onZoom).toHaveBeenLastCalledWith({ from: 9000, to: 9000 });
  ui.rerender(view({ from: 1000, to: 1500 }));
  expect(end!.style.left).toBe("15%");
  fireEvent.keyDown(end!, { key: "End" });
  expect(onZoom).toHaveBeenLastCalledWith(null);
  ui.unmount();
  expect(document.querySelector(".time-brush")).toBeNull();
});
