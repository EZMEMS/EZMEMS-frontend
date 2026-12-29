import { it, expect } from "vitest";
import { temperatureBars } from "../../src/utils/temperatureBars";
import { presentation, periods } from "../../src/config/presentation";
import { formatHistory, formatTelemetry } from "../../src/utils/formatTelemetry";
import { historyStreams } from "../../src/utils/telemetryRows";
function series(data: number[][], history = true) {
  const rows = historyStreams(
    {
      TEMP: data.map(([UT64, TEMP, TEMP_COUNT]) => ({ UT64, TEMP, TEMP_COUNT, ts: 42, count: 99 })),
    },
    { boardId: "a" },
  ).get("TEMP")!;
  return history ? formatHistory(rows, {}) : rows.reverse().map((r) => formatTelemetry(r));
}
const domain = { from: 13, to: 3013 };
it.each([
  ["average", 19],
  ["latest", 20],
  ["maximum", 20],
  ["minimum", 10],
] as const)("uses %s on all valid contributors and leaves source intact", (aggregation, value) => {
  const p = series([
    [12, 100],
    [13, 10, 1],
    [112, 20, 9],
    [113, -3],
    [115, NaN],
    [213, 0],
    [3013, -5],
    [3014, 99],
  ]);
  const before = structuredClone(p);
  expect(temperatureBars(p, domain, "grid", { ...presentation.temperature, aggregation })).toEqual([
    { index: 0, value, firstTime: 13, lastTime: 112 },
    { index: 1, value: -3, firstTime: 113, lastTime: 113 },
    { index: 2, value: 0, firstTime: 213, lastTime: 213 },
    { index: 29, value: -5, firstTime: 3013, lastTime: 3013 },
  ]);
  expect(p).toEqual(before);
});
it("uses one vote for unweighted observations, rejects invalid counts and leaves absent slots empty", () => {
  expect(
    temperatureBars(
      series([
        [13, -3, 0],
        [14, 0, -2],
        [15, 6],
        [115, NaN],
      ]),
      domain,
      "grid",
    ),
  ).toEqual([{ index: 0, value: 1, firstTime: 13, lastTime: 15 }]);
  expect(temperatureBars([], domain, "grid")).toEqual([]);
  expect(temperatureBars(series([[0, 0]]), { from: 0, to: 0 }, "grid")).toEqual([
    { index: 15, value: 0, firstTime: 0, lastTime: 0 },
  ]);
});
it.each(periods)(
  "partitions the entire %i second domain independently of source and density",
  (seconds) => {
    const span = seconds * 1000,
      from = 1700000000007;
    for (const history of [true, false]) {
      const p = series(
        Array.from({ length: 1001 }, (_, i) => [from + (span * i) / 1000, i]),
        history,
      );
      for (const view of ["grid", "full"] as const) {
        const count = view === "grid" ? 30 : 90;
        const result = temperatureBars(p, { from, to: from + span }, view);
        expect(result.map((b) => b.index)).toEqual(Array.from({ length: count }, (_, i) => i));
        expect(result[0]!.value).toBeCloseTo((Math.ceil(1000 / count) - 1) / 2);
      }
    }
  },
);
