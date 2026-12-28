import { render } from "@testing-library/react";
import { it, expect } from "vitest";
import { TilePlot } from "../../src/components/Telemetry/TilePlot";
import { gapPolicy, presentation, scalePolicy } from "../../src/config/presentation";
import {
  automatic,
  gaps,
  timePercent,
  visible,
  stabilize,
  validBounds,
} from "../../src/utils/chartPresentation";
import { opticalReadings } from "../../src/utils/opticalPresentation";
import { formatHistory } from "../../src/utils/formatTelemetry";
import { historyStreams } from "../../src/utils/telemetryRows";
import { defaults } from "../../src/utils/averaging";
import { periods } from "../../src/utils/settings";
const domain = { from: 0, to: 1000 };
const rows = (values: unknown[]) =>
  formatHistory(
    historyStreams(
      { EC: values.map((EC, i) => ({ UT64: 100 + i * 125, ts: 5000 - i, EC })) },
      { boardId: "a" },
    ).get("EC")!,
    {},
    defaults.EC,
  );
it.each(periods)("resolves independent elapsed thresholds for %i s", (s) => {
  const live = gapPolicy("live", s * 1000, "EC");
  expect(live.style).toBe("solid");
  expect(live.detectMs).toBeLessThanOrEqual(live.maxBridgeMs);
  expect(gapPolicy("history", s * 1000, "EC").style).toBe("dashed");
});
it("supports arbitrary history ranges and per-property changes", () => {
  const p = gapPolicy("history", 864000000, "EC", {
    ...presentation,
    gaps: {
      ...presentation.gaps,
      history: {
        ...presentation.gaps.history,
        overrides: { EC: { style: "empty", detectMs: 8, maxBridgeMs: 20 } },
      },
    },
  });
  expect(p).toMatchObject({ style: "empty", detectMs: 8, maxBridgeMs: 20 });
  expect(timePercent(500, { from: 500, to: 500 })).toBe(50);
  expect(timePercent(100, domain)).toBe(10);
});
it.each(["empty", "solid", "dashed"] as const)(
  "renders %s bridges as separate geometry without modifying source data",
  (style) => {
    const points = rows([null, 0, null, -2, "bad", 4, null]);
    const policy = { style, detectMs: 130, maxBridgeMs: 250 };
    const before = JSON.stringify(points);
    expect(gaps(points, "EC", policy).map((g) => g.reason)).toEqual(["missing", "invalid"]);
    expect(
      gaps(points, "EC", { ...policy, maxBridgeMs: 249 }).every((g) => g.style === "empty"),
    ).toBe(true);
    const { container } = render(
      <TilePlot
        points={points}
        unit="mS/cm"
        param="EC"
        interval={0}
        window={domain}
        policy={policy}
      />,
    );
    const connectors = container.querySelectorAll("[data-gap]");
    expect(connectors).toHaveLength(style === "empty" ? 0 : 2);
    expect(container.querySelectorAll("[stroke-dasharray]")).toHaveLength(
      style === "dashed" ? 2 : 0,
    );
    expect(container.querySelectorAll("i")).toHaveLength(3);
    expect(container.querySelector("path[stroke]")!.getAttribute("d")).not.toContain("C");
    expect(container.querySelector(".tile-plot")?.getAttribute("data-high")).toBe("4");
    expect(JSON.stringify(points)).toBe(before);
  },
);
it("keeps unequal spacing and blank edges, clips observations and renders an isolated zero", () => {
  const points = rows([-90, 0, 30]);
  const view = (from: number, to: number) => (
    <TilePlot points={points} unit="mS/cm" param="EC" interval={0} window={{ from, to }} />
  );
  const { container, rerender } = render(view(150, 300));
  expect(container.querySelector("i")!.style.left).toBe("50%");
  expect(container.querySelector(".tile-plot")?.getAttribute("data-high")).toBe("0");
  rerender(view(150, 500));
  expect(container.querySelector("path[stroke]")?.getAttribute("d")).toContain("C");
  rerender(view(500, 600));
  expect(container.querySelector("svg")).toBeNull();
  expect(visible(points, { from: 100, to: 225 })).toHaveLength(2);
});
const scale = scalePolicy("EC", "mS/cm");
it.each([-7, 0, 1e-20, 1e15])("handles constant %i and missing endpoints", (v) => {
  const b = automatic(rows([null, v, v]), "EC", scale)!;
  expect(validBounds(b)).toBe(true);
  expect(b.low).toBeLessThanOrEqual(v);
  expect(b.high).toBeGreaterThanOrEqual(v);
  if (v < 0) expect(b.high).toBeLessThan(0);
  expect(automatic(rows([null, NaN, false]), "EC", scale)).toBeNull();
});
it("immediately expands, delays contraction, tolerates jitter and resets independent axes", () => {
  const target = { low: 5, high: 9 };
  const expanded = stabilize({ ...target, scope: "A" }, { low: 1, high: 12 }, "A", 0, scale)!;
  const retained = stabilize(expanded, target, "A", 100, scale)!;
  expect(retained).toMatchObject({ low: 1, high: 12, due: 2100 });
  expect(stabilize(retained, target, "A", 2099, scale)).toEqual(retained);
  expect(stabilize(retained, target, "A", 2200, scale)).toMatchObject({ low: 3, high: 10.5 });
  expect(stabilize(retained, target, "A", 2300, scale)).toEqual({ ...target, scope: "A" });
  expect(stabilize(retained, target, "B", 101, scale)).toEqual({ ...target, scope: "B" });
  expect(stabilize(expanded, { low: 1.01, high: 12 }, "A", 20, scale)).toEqual(expanded);
  expect(stabilize(expanded, target, "A", 0, scale, { low: 0, high: 1 })).toMatchObject({
    low: 0,
    high: 1,
  });
  for (const low of [NaN, 1, Infinity, 2]) expect(validBounds({ low, high: 1 })).toBe(false);
});
it("keeps source times, independent age and zero across alternating optical subsets", () => {
  const data = historyStreams(
    {
      ABS: [
        { UT64: 100, 415: 0, ts: 600 },
        { UT64: 300, 445: 1, ts: 700 },
      ],
    },
    { boardId: "a" },
  );
  const points = formatHistory(data.get("ABS")!, {}, defaults.ABS);
  expect(opticalReadings("ABS", points, 500)).toMatchObject([
    { channel: 415, value: 0, deviceTime: 100, ageMs: 400, receivedAt: 600, held: true },
    { channel: 445, value: 1, held: false },
  ]);
  const live = {
    persistenceMs: 180000,
    read: (_field: string, key: string) =>
      key === "415" ? { deviceTime: 150, value: 0, receivedAt: 900 } : undefined,
  };
  expect(opticalReadings("ABS", [], 180149, live)).toMatchObject([
    { ageMs: 179999, value: 0, receivedAt: 900, source: "live" },
  ]);
  expect(opticalReadings("ABS", [], 180150, live)).toEqual([]);
});
