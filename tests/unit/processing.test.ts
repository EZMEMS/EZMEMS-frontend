import { expect, it } from "vitest";
import { historyStreams, liveSamples, timed } from "../../src/utils/telemetryRows";
import { formatTelemetry, formatHistory, convertMeasure } from "../../src/utils/formatTelemetry";
import { allTelemetry } from "../../src/utils/telemetryProperties";
// Synthetic device coordinates in milliseconds. Server values intentionally unrelated.
const board = { boardId: 0 };
const source = { BOARD_ID: 0, SENSOR_ID: 1 };
const rules = { historyGapMs: 90000, spectrumGapMs: 180000 };
it("preserves clocks, separates envelope properties and rejects ambiguous names", () => {
  const wire = { ...source, propNames: ["PRS", "TEMP", "PRS"], UT64: 0.5, ts: "00001" };
  const samples = liveSamples(wire);
  expect(samples.map((s) => s.property)).toEqual(["PRS", "TEMP"]);
  expect(samples[0]).toMatchObject({
    wire,
    deviceTimestamp: 0.5,
    serverReceivedTimestamp: "00001",
  });
  for (const invalid of [
    null,
    {},
    [],
    { ...wire, propName: "PRS" },
    { ...wire, propNames: "PRS" },
    { ...wire, propNames: ["TMP"] },
    { ...wire, propNames: [1] },
  ])
    expect(liveSamples(invalid)).toEqual([]);
  for (const UT64 of [undefined, null, NaN, Infinity, 2 ** 53, "1"]) {
    const sample = liveSamples({ ...source, UT64, ts: 3, propName: "PH" })[0]!;
    expect(timed(sample)).toBe(false);
    expect(sample.serverReceivedTimestamp).toBe(3);
  }
});
it("history isolates identities, sorts and keeps first same-time pair", () => {
  const streams = historyStreams(
    {
      TEMP: [
        { UT64: 0 },
        { UT64: 2, ts: 0 },
        { UT64: 2, ts: 9 },
        { UT64: 2, SENSOR_ID: 2 },
        { BOARD_ID: 1, UT64: 1 },
        null,
        { ts: 3 },
        { UT64: 5, propName: "EC" },
      ],
      ACC: [{ UT64: 2 }],
      PH: {},
    },
    board,
  );
  expect(
    [...streams.values()].map((rows) =>
      rows.map((r) => [r.deviceTimestamp, r.serverReceivedTimestamp]),
    ),
  ).toEqual([
    [
      [2, 0],
      [0, undefined],
    ],
    [[2, undefined]],
    [[2, undefined]],
  ]);
  for (const bad of [null, [], {}, 0, { PRS: "x" }])
    expect(historyStreams(bad, board).size).toBe(0);
});
it("projects stats without mixing flow, metadata, indicators or orientation", () => {
  const rows = liveSamples({
    ...source,
    UT64: 0,
    propNames: allTelemetry,
    PRS: 1000,
    PRS_MEAN: 0,
    PRS_MIN: null,
    PRS_MAX: 2000,
    FLW: 2,
    FLW_MEAN: 0,
    FLW_COMP: 1,
    FLW_INDICATOR: 7,
    FLW_FRQ: 2,
    ACC_X: 0,
    ACC_Y: -1,
    ACC_Z: 1,
    TEMP: 0,
    EC: 1,
    PH: 7,
    T90IR: 0,
    T90VS: 1,
    TDBK: 2,
    TDIR: 3,
    TDVS: 4,
    TDUV: 5,
    415: 0,
    445: "2",
    "UV-C ABS": 0,
  }).filter(timed);
  const values = rows.map(
    (row) => formatTelemetry(row, { TMP: "°F", EC: "µS/cm", FLW: "mL/min", PRS: "Bar" }).values,
  );
  expect(values.slice(0, 12)).toEqual([
    { PRS_ORIGINAL: 1, PRS: 0, PRS_MIN: NaN, PRS_MAX: 2 },
    { FLW_ORIGINAL: 2000, FLW: 0, FLW_COMP: 1000, FLW_INDICATOR: 7, FLW_FRQ: 2000 },
    { EC: 1000 },
    { PH: 7 },
    { TMP: 32 },
    { ACC_X: 0, ACC_Y: -1, ACC_Z: 1 },
    { TURB1: 0 },
    { TURB2: 1 },
    { TURB3: 2 },
    { TURB4: 3 },
    { TURB5: 4 },
    { TURB6: 5 },
  ]);
  expect(values[12]?.ABS).toEqual(values[13]?.T90);
  expect(values[12]?.ABS).toMatchObject([
    { channel: 415, value: 0 },
    { channel: 445, value: null },
    ...Array(7).fill({ value: null }),
  ]);
  expect(values[14]).toEqual({
    ABS: [
      { channel: "UV-C", value: 0 },
      { channel: "UV-B", value: null },
      { channel: "UV-A", value: null },
    ],
  });
  expect(convertMeasure(2, "PSI")).toBe(2 * 0.0145038);
  expect(convertMeasure(3, "gpm")).toBe(3 * 0.26417205);
});
it.each([89999, 90000, 90001, 180000, 180001])(
  "bridges only bounded chronological gaps at %i",
  (end) => {
    const rows = [
      { UT64: 0, ts: 8, TEMP: 0, 415: 0 },
      { UT64: 1, ts: 7 },
      { UT64: end, ts: 2, TEMP: 5, 415: 3 },
      { UT64: end + 1 },
    ];
    const [scalar, spectrum] = [...historyStreams({ TEMP: rows, ABS: rows }, board).values()].map(
      (stream) => formatHistory(stream, {}, rules),
    );
    expect(scalar!.map((p) => p.values.TMP_NULL)).toEqual([0, 0, 5, 5]);
    expect(scalar!.map((p) => p.values.TMP_PLACEHOLDER)).toEqual(
      end <= 90000 ? [0, 0, 5, undefined] : Array(4).fill(undefined),
    );
    expect(spectrum!.map((p) => p.spectrum?.[0]?.placeholder)).toEqual(
      end <= 180000 ? [0, 0, 3, undefined] : Array(4).fill(undefined),
    );
    expect(rows[1]).toEqual({ UT64: 1, ts: 7 });
  },
);
