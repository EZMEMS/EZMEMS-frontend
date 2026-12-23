import { expect, it } from "vitest";
import { connectivityRows } from "../../src/utils/connectivity";
import { formatTelemetry } from "../../src/utils/formatTelemetry";
import { liveSamples, timed, historyStreams } from "../../src/utils/telemetryRows";
import { averagingPreferences } from "../../src/utils/averaging";
import { createTelemetryStore } from "../../src/utils/telemetryState";
import abs from "../../src/config/variants/abs";
import ntu from "../../src/config/variants/ntu";
// Reduced capture shapes. All identifiers, readings and times here are synthetic.
const board = { boardId: "000A" };
const t = 1700000000000;
const flow = {
  BOARD_ID: board.boardId,
  propNames: ["FLW"],
  UT64: t,
  ts: t + 476,
  FLW: 1,
  FLW_COMP: 2,
  FLW_MEAN: 3,
  FLW_FFT_MEAN: 4,
  FLW_INDICATOR: "D",
};
it("routes only the plural live envelope, once per applicable property", () => {
  const wire = {
    ...flow,
    propName: "FLW",
    propNames: ["EC", "PH", "TEMP", "ACC"],
    EC: 8,
    PH: 7,
    TEMP: 0,
    ACC_X: 1,
    ACC_Y: 2,
    ACC_Z: 3,
  };
  const points = liveSamples(wire)
    .filter(timed)
    .map((r) => formatTelemetry(r));
  expect(points.map((p) => p.values)).toEqual([
    { EC: 8 },
    { PH: 7 },
    { TEMP: 0 },
    { ACC_X: 1, ACC_Y: 2, ACC_Z: 3 },
  ]);
  for (const point of points)
    expect(point).toMatchObject({
      timestamp: t,
      sample: { boardId: "000A", serverReceivedTimestamp: t + 476, wire },
    });
  expect(liveSamples({ ...wire, BOARD_ID: 1 })).toEqual([]);
  expect(liveSamples({ ...wire, propNames: undefined })).toEqual([]);
});
it.each([ntu, abs])(
  "selects the $variant main flow without destroying independent values",
  (variant) => {
    const row = liveSamples(flow).filter(timed)[0]!;
    expect(variant.flowField).toBe("FLW_MEAN");
    expect(formatTelemetry(row).values).toMatchObject({
      FLW: 3,
      FLW_ORIGINAL: 1,
      FLW_COMP: 2,
      FLW_INDICATOR: "D",
    });
    for (const key of ["FLW", "FLW_MEAN", "FLW_COMP"] as const) {
      const point = formatTelemetry(row, { FLW: "mL/min" }, row.wire, key);
      expect(point.values.FLW).toBe(flow[key] * 1000);
      expect(point.sample.wire).toEqual(flow);
    }
  },
);
it("uses the XHR key even when a shared payload contains more measurements", () => {
  const row = {
    UT64: t,
    Time: "synthetic",
    Elapsed: 0,
    EC: 10,
    PH: 7,
    TEMP: 9,
    FLW: 4,
    propNames: ["EC", "PH"],
  };
  const streams = historyStreams({ EC: [], PH: [], TEMP: [row], FLW: [row], ACC: [] }, board);
  expect([...streams.keys()]).toEqual(["FLW", "TEMP"]);
  expect(formatTelemetry(streams.get("TEMP")![0]!).values).toEqual({ TEMP: 9 });
  const point = formatTelemetry(streams.get("FLW")![0]!);
  expect(point.values).toEqual({ FLW_ORIGINAL: 4 });
  expect(point.sample.wire).toEqual(row);
  expect(point.sample.serverReceivedTimestamp).toBeUndefined();
});
it("ignores changing or absent legacy metadata for batching and chart time", () => {
  const preferences = averagingPreferences();
  function replay(extra: Record<string, unknown>[]) {
    const store = createTelemetryStore({ preferences, periodMs: 101000, retentionScope: "board" });
    const { generation } = store.dispatch({ type: "select", selection: board });
    for (const [i, offset] of [0, 50, 30, 101].entries()) {
      store.dispatch({
        type: "live",
        generation,
        wire: { ...flow, ...extra[i], UT64: t + offset, ts: t + 400 - i, FLW_MEAN: i },
      });
    }
    const result = store.read(board, "FLW");
    return {
      times: result.raw.map((r) => [r.deviceTimestamp, r.serverReceivedTimestamp]),
      values: result.display.map((d) => d.point.values),
      timestamps: result.display.map((d) => d.point.timestamp),
    };
  }
  const baseline = replay([]);
  expect(replay([1, 2, 3, 4].map((PSID) => ({ PSID, SCHEMA: 5 - PSID })))).toEqual(baseline);
  expect(baseline.times).toEqual([
    [t + 101, t + 397],
    [t + 50, t + 399],
    [t, t + 400],
  ]);
  expect(baseline.timestamps).toEqual([t + 101]);
  expect(baseline.values[0]?.FLW).toBe(4 / 3);
  preferences.dispose();
});
it("keeps freshness independent from device time, board status and insertion", () => {
  const wire = {
    BOARD_ID: "000A",
    BOARD_STATUS: 0,
    SENSOR_CONNECTED: false,
    diagnostic: 5,
    UT64: t - 900000,
    ts: t - 119999,
  };
  const result = connectivityRows(
    {
      boardInfo: [
        wire,
        {
          ...wire,
          BOARD_ID: "00B",
          BOARD_STATUS: 1,
          SENSOR_CONNECTED: true,
          UT64: t,
          ts: t - 120000,
        },
        { BOARD_ID: "00C", UT64: t },
        null,
      ],
    },
    t,
  );
  expect(result.map((r) => r.fresh)).toEqual([true, false, false]);
  expect(result[0]).toMatchObject({
    wire,
    boardId: "000A",
    sensorConnected: false,
    boardStatus: 0,
    serverReceivedTimestamp: t - 119999,
  });
  expect(result[1]?.wire.UT64).toBe(t);
  expect(connectivityRows({ boardInfo: {} }, t)).toEqual([]);
});
