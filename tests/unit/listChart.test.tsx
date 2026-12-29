import { render, fireEvent } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ListPlot } from "../../src/components/Telemetry/ListPlot";
import type { ViewProps } from "../../src/components/Telemetry/Tile";
import { config } from "../../src/config";
import { formatHistory } from "../../src/utils/formatTelemetry";
import {
  brushTimes,
  cursorTime,
  legendKey,
  listAxes,
  listMetrics,
  listSeries,
  readingAt,
  readLegend,
  saveLegend,
} from "../../src/utils/listChart";
import { initialUnits } from "../../src/utils/registry";
import { changeBound, createSettings } from "../../src/utils/settings";
import { historyStreams } from "../../src/utils/telemetryRows";

const ntu = config.capabilities.variant === "ntu";
const streams = historyStreams(
  {
    TEMP: [
      { UT64: 100, ts: 999, TEMP: 0 },
      { UT64: 700, ts: 55, TEMP: 12 },
    ],
    PRS: [
      { UT64: 200, ts: 1000, PRS_MEAN: 120, PRS_MAX: 9000 },
      { UT64: 500, ts: 6, PRS_MEAN: 180 },
      { UT64: 700, ts: 73, PRS_MEAN: null },
    ],
    T90IR: [{ UT64: 100, T90IR: 6 }],
    T90VS: [{ UT64: 200, T90VS: -8 }],
    TDBK: [{ UT64: 200, TDBK: 12 }],
    ABS: [{ UT64: 300, 415: 22 }],
    UV: [{ UT64: 200, "UV-A ABS": 0.2 }],
  },
  { boardId: "001" },
);
const data = {
  TEMP: formatHistory(streams.get("TEMP")!, initialUnits),
  PRS: formatHistory(streams.get("PRS")!, initialUnits),
};
const interval = { mode: "history" as const, from: 0, to: 1000 };
it("reads a build-specific scalar legend, including explicit empty and denied storage", () => {
  expect(legendKey).toBe("ezmems.telemetry.legend.v1." + config.capabilities.variant);
  expect(readLegend()).toEqual(["TEMP", "PRS", "FLW"]);
  expect(listMetrics).toHaveLength(ntu ? 11 : 5);
  expect(saveLegend(["ABS", "UV", "T90", "T90IR", "EC", "EC"])).toBe(true);
  expect(readLegend()).toEqual(ntu ? ["EC", "T90IR"] : ["EC"]);
  saveLegend([]);
  expect(readLegend()).toEqual([]);
  for (const invalid of ["{", '["UNKNOWN"]', '[0,"TEMP"]']) {
    localStorage.setItem(legendKey, invalid);
    expect(readLegend()).toEqual(["TEMP", "PRS", "FLW"]);
  }
  const deny = () => {
    throw new Error("Storage unavailable");
  };
  const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(deny);
  const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(deny);
  try {
    expect(readLegend()).toEqual(["TEMP", "PRS", "FLW"]);
    expect(saveLegend([])).toBe(false);
  } finally {
    get.mockRestore();
    set.mockRestore();
  }
});
it("keeps as-of readings on real UT64 rows with distinct receipt clocks and no future or missing substitution", () => {
  const series = listSeries(data, initialUnits, interval);
  expect(series[0]!.points).toBe(data.TEMP);
  expect(brushTimes(series).map((p) => p.timestamp)).toEqual([100, 200, 500, 700]);
  expect(cursorTime(series, 150)).toBe(100);
  expect(cursorTime(series, 495)).toBe(500);
  expect(readingAt(data.PRS, 100)).toBeUndefined();
  expect(readingAt(data.TEMP, 500)).toBe(data.TEMP[0]);
  expect(readingAt(data.TEMP, 500)).toMatchObject({
    values: { TEMP: 0 },
    sample: { deviceTime: 100, receivedAt: 999, wire: { UT64: 100, ts: 999 } },
  });
  expect(readingAt(data.PRS, undefined)).toMatchObject({
    missing: true,
    sample: { deviceTime: 700, receivedAt: 73 },
  });
  expect(data.TEMP[1]!.sample.receivedAt).toBe(55);
  const windowed = listSeries(data, initialUnits, { from: 201, to: 699 });
  expect(windowed).toHaveLength(1);
  expect(brushTimes(windowed)).toBe(windowed[0]!.points);
  expect(windowed[0]!.points[0]).toBe(data.PRS[1]);
  expect(listAxes(listSeries(data, initialUnits, { from: 700, to: 700 }))[1]!.target).toBeNull();
});
it("scales primary values and groups only the wavelengths belonging to one tab", () => {
  const all = Object.fromEntries(
    [...streams].map(([key, rows]) => [key, formatHistory(rows, initialUnits)]),
  );
  const axes = listAxes(listSeries(all, initialUnits, null));
  expect(axes.map((a) => a.tab)).toEqual(
    ntu ? ["TEMP", "PRS", "turb90", "turb180"] : ["TEMP", "PRS"],
  );
  expect(axes[0]!.target).toEqual({ low: -2, high: 14 });
  expect(axes[1]!.target).toEqual({ low: 70, high: 230 });
  if (ntu) {
    expect(axes[2]!.lines).toHaveLength(2);
    expect(axes[2]!.target).toEqual({ low: -58, high: 56 });
    expect(axes[3]!.unit).toBe(axes[2]!.unit);
    expect(axes[3]!.target?.low).toBeCloseTo(11.99);
  }
});
it("keeps dense staggered historical vectors intact and only unions brush times", () => {
  const rows = Array.from({ length: 4000 }, (_, i) => ({ UT64: i * 2, ts: 9000 - i, TEMP: i }));
  const input = historyStreams(
    { TEMP: rows, EC: rows.map((r) => ({ UT64: r.UT64 + 1, EC: 0 })) },
    { boardId: "a" },
  );
  const TEMP = formatHistory(input.get("TEMP")!, initialUnits);
  const EC = formatHistory(input.get("EC")!, initialUnits);
  const series = listSeries({ TEMP, EC }, initialUnits, { from: 0, to: 10000 });
  expect(series[0]!.points).toBe(TEMP);
  expect(series[1]!.points).toBe(EC);
  const times = brushTimes(series);
  expect(times).toHaveLength(8000);
  expect(times[7998]).toBe(TEMP[3999]);
  expect(times[7999]).toBe(EC[3999]);
});
it("moves an unchanged live trace with the window without rewriting its geometry", () => {
  const window = { mode: "live" as const, scope: "001/1", from: 0, to: 1000 };
  const chart: ViewProps["chart"] = {
    data,
    units: initialUnits,
    window,
    channels: {},
    isNoData: false,
    isLoading: false,
    error: undefined,
    timeFormat: "HH:mm:ss",
  };
  const props = {
    chart,
    window,
    tooltip: true,
    manual: undefined,
    zoom: null,
    onZoom: vi.fn(),
    reload: vi.fn(),
  };
  const ui = render(<ListPlot {...props} />);
  const svg = ui.container.querySelector('[data-metric="TEMP"] svg')!;
  const path = svg.querySelector("path")!;
  const changes = new MutationObserver(() => {});
  changes.observe(path, { attributes: true, attributeFilter: ["d"] });
  try {
    const nextWindow = { ...window, from: 50, to: 1050 };
    const nextChart = { ...chart, window: nextWindow, data: { ...data, PRS: data.PRS.slice(1) } };
    ui.rerender(<ListPlot {...props} chart={nextChart} window={nextWindow} />);
    expect(ui.container.querySelector('[data-metric="TEMP"] path')).toBe(path);
    expect(svg.getAttribute("style")).toContain("translateX(5%)");
    expect(changes.takeRecords()).toHaveLength(0);
    expect(ui.queryByRole("slider")).toBeNull();
  } finally {
    changes.disconnect();
    ui.unmount();
  }
});
it("persists only the edited axis and leaves session timing alone", () => {
  const store = createSettings(),
    defaults = store.getDefaults();
  store.update({ isStatic: true });
  const first = changeBound(defaults, "TEMP", "min", "-31");
  const second = changeBound(first, "PRS", "max", "5500");
  expect(store.saveListAxis("TEMP", second.ranges)).toBe(true);
  const next = createSettings().getDefaults();
  expect(next.custom.TEMP).toBe(true);
  expect(next.ranges.TEMP).toEqual(first.ranges.TEMP);
  expect(next.ranges.PRS).toEqual(defaults.ranges.PRS);
  expect(next.isStatic).toBe(defaults.isStatic);
  expect(store.getCurrent().isStatic).toBe(true);
});
it("uses true horizontal offsets, a manual zero, separate times and the visible latest value", () => {
  const chart: ViewProps["chart"] = {
    data,
    units: initialUnits,
    window: interval,
    channels: {},
    isNoData: false,
    isLoading: false,
    error: undefined,
    timeFormat: "HH:mm:ss",
  };
  const props = {
    chart,
    window: interval,
    tooltip: true,
    manual: { TEMP: { "°C": { min: 0, max: 30 } } },
    zoom: null,
    onZoom: vi.fn(),
    reload: vi.fn(),
  };
  const ui = render(<ListPlot {...props} />);
  const get = (selector: string) => ui.container.querySelector(selector);
  expect(get('[data-axis="TEMP"]')?.getAttribute("data-low")).toBe("0");
  expect(get('[data-axis="PRS"]')?.getAttribute("data-high")).toBe("230");
  expect(get('[data-metric="PRS"] svg')?.getAttribute("style")).toContain("translateX(20%)");
  expect(get('[data-reading="PRS"]')?.textContent).toContain("—");
  expect(get('[data-field="PRS_MAX"]')).toBeNull();
  fireEvent.keyDown(ui.getByRole("slider", { name: "Selection end" }), { key: "ArrowLeft" });
  expect(props.onZoom).toHaveBeenCalledWith({ from: 100, to: 500 });
  ui.rerender(<ListPlot {...props} zoom={{ from: 100, to: 500 }} />);
  expect(get('[data-reading="TEMP"]')?.textContent).toContain("0.0 °C");
  expect(get('[data-reading="TEMP"] small')).toBeTruthy();
  expect(get('[data-reading="PRS"]')?.getAttribute("data-time")).toBe("500");
  fireEvent.click(ui.getByRole("button", { name: "Reload selection" }));
  expect(props.reload).toHaveBeenCalledOnce();
  ui.rerender(<ListPlot {...props} tooltip={false} />);
  expect(ui.queryByRole("tooltip")).toBeNull();
  ui.unmount();
});
