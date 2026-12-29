import { it, expect } from "vitest";
import { formatHistory } from "../../src/utils/formatTelemetry";
import { historyStreams } from "../../src/utils/telemetryRows";
import { initialUnits } from "../../src/utils/registry";
import {
  spectrumHistory,
  spectrumNumber,
  spectralBands,
  snapshotBands,
  spectrumBounds,
  bandPosition,
  channelSeries,
} from "../../src/utils/spectrum";
import { linePaths } from "../../src/utils/singleChart";

const source = { boardId: "0001" };
const streams = historyStreams(
  {
    ABS: [
      { UT64: 99, ts: 88, 480: 100 },
      { UT64: 100, ts: 799, 415: 0, 445: -2.555 },
      { UT64: 108, ts: 23, 445: 4, 415: null },
      { UT64: 120, ts: 17, 415: 1.2 },
      { UT64: 240001, ts: 33, 880: 6 },
    ],
    UV: [
      { UT64: 104, ts: 11, "UV-C ABS": -1, "UV-B ABS": 0 },
      { UT64: 108, ts: 1, "UV-A ABS": 0.2 },
    ],
    T90: [{ UT64: 109, ts: 66, 445: 15 }],
  },
  source,
);
const data = Object.fromEntries(
  [...streams].map(([k, rows]) => [k, formatHistory(rows, initialUnits)]),
);
const history = spectrumHistory(data, "ABS", { from: 100, to: 240000 });
it("snaps to real frames, keeps independent clocks, expires each channel and never looks ahead", () => {
  expect(history.times.map((t) => t.timestamp)).toEqual([100, 104, 108, 120]);
  expect(history.snapshot(99)).toEqual({});
  expect(history.snapshot(104).ABS).toContainEqual(
    expect.objectContaining({
      channel: 415,
      value: 0,
      held: true,
      deviceTime: 100,
      receivedAt: 799,
    }),
  );
  expect(history.snapshot(104).UV).toHaveLength(2);
  expect(history.snapshot(108).UV?.map((r) => r.value)).toEqual([-1, 0, 0.2]);
  expect(history.snapshot(108).ABS).toContainEqual(
    expect.objectContaining({ channel: 445, value: 4, held: false, receivedAt: 23 }),
  );
  expect(history.snapshot(108, 8).ABS?.map((r) => r.channel)).toEqual([445]);
  expect(history.snapshot(180107).ABS).toHaveLength(2);
  expect(history.snapshot(180108).ABS?.map((r) => r.channel)).toEqual([415]);
  expect(history.snapshot(180120)).toEqual({});
  expect(history.valid.has(480)).toBe(false);
  expect(history.valid.has(880)).toBe(false);
  expect(history.valid.get(415)?.[0]).toBe(data.ABS![1]);
});
it("keeps T90 independent of UV and applies no invented normalization or baseline", () => {
  const t = spectrumHistory(data, "T90", { from: 0, to: 300 });
  expect(t.times.map((v) => v.timestamp)).toEqual([109]);
  expect(t.snapshot(110).UV).toBeUndefined();
  expect(t.snapshot(110).T90?.[0]).toMatchObject({ value: 15, deviceTime: 109, receivedAt: 66 });
  expect(spectralBands("T90")).toHaveLength(9);
  expect(spectralBands("ABS")).toHaveLength(12);
  const rows = snapshotBands("ABS", history.snapshot(104));
  expect(spectrumBounds(rows, "AU")).toEqual({ low: -2.555, high: 0.5 });
  expect(spectrumBounds([], "NTU")).toBeNull();
  expect(spectrumNumber(-2.555)).toBe("-2.56");
});
it("uses numeric distances and documented UV band extents", () => {
  const x = (c: 415 | 445 | 680 | 880) => bandPosition("ABS", c).x;
  expect((x(880) - x(680)) / (x(445) - x(415))).toBeCloseTo(200 / 30);
  expect(bandPosition("ABS", "UV-C")).toEqual({ x: 3.125, width: 6.25 });
  expect(bandPosition("T90", 415).x).toBe(0);
  expect(x(880)).toBe(100);
});
it("leaves explicit missing frames unmeasured on a visual bridge", () => {
  const s = channelSeries(history.streams[0]!.points, 415);
  expect(s.map((p) => p.values.measured)).toEqual([0, null, 1.2]);
  expect(channelSeries(history.streams[0]!.points.slice(), 415)[0]).toBe(s[0]);
  expect(channelSeries(history.streams[0]!.points, "UV-A")).toHaveLength(0);
  expect(s[0]!.sample).toBe(data.ABS![1]!.sample);
  const paths = linePaths(
    s,
    "measured",
    { from: 100, to: 140 },
    { low: 0, high: 2 },
    { detectMs: 10, maxBridgeMs: 30, style: "dotted" },
  );
  expect(paths.dotted).toBe("M0 100L50 40");
  expect(paths.line).toBe("M0 100M50 40");
});
it("preserves larger asynchronous histories without duplicating samples", () => {
  const raw = Array.from({ length: 4100 }, (_, i) => ({ UT64: 2 * i, ts: 10000 - i, 445: i }));
  const rows = formatHistory(historyStreams({ ABS: raw }, source).get("ABS")!, initialUnits);
  const h = spectrumHistory({ ABS: rows }, "ABS", { from: 0, to: 9000 });
  expect(h.valid.get(445)).toHaveLength(4100);
  expect(h.times[4099]).toBe(rows[4099]);
  expect(h.snapshot(8197).ABS?.[0]).toMatchObject({
    value: 4098,
    deviceTime: 8196,
    receivedAt: 5902,
  });
});
