import { history as requestHistory } from "../../src/svc/telemetryMgmt";
import { it, expect, vi } from "vitest";
import { averagingPreferences, defaults, storageKey } from "../../src/utils/averaging";
import { createTelemetryStore } from "../../src/utils/telemetryState";
import type { Property } from "../../src/utils/telemetryProperties";
import { channelSeries } from "../../src/utils/spectrum";
it("preserves cyclic observations at their actual clocks even inside one long-period mean", () => {
  const { live, tick, store } = setup(1800000);
  live(99000, { 415: 0, 880: 4 }, ["ABS"]);
  live(99500, { 445: -2, 880: 6 }, ["ABS"]);
  tick(101000);
  const points = store.readPoints("001", "ABS");
  expect(points).toHaveLength(1);
  expect(channelSeries(points, 415)[0]).toMatchObject({
    timestamp: 99000,
    sample: { receivedAt: -98900 },
    values: { measured: 0 },
  });
  expect(channelSeries(points, 445).at(-1)).toMatchObject({
    timestamp: 99500,
    values: { measured: -2 },
  });
  expect(channelSeries(points, 880).map((p) => p.values.measured)).toEqual([5]);
  expect(store.wavelength("ABS", "880")).toMatchObject({ value: 6, deviceTime: 99500 });
});
const source = { boardId: "001" };

function setup(
  periodMs = 30000,
  delayMs = 0,
  mode: "continuous" | "freeze" = "continuous",
  opticalPersistenceMs = 180000,
) {
  let now = 100000;
  const preferences = { rules: { ...defaults } };
  const store = createTelemetryStore({
    periodMs,
    preferences,
    now: () => now,
    policy: { liveTimeline: { mode, delayMs }, opticalPersistenceMs },
  });
  const { dispatch, read } = store;
  dispatch({ type: "select", selection: source });
  function live(
    time: number,
    extra: Record<string, unknown> = {},
    propNames: Property[] = ["TEMP"],
  ) {
    return dispatch({
      type: "live",
      generation: store.state.generation,
      wire: { BOARD_ID: "001", UT64: time, ts: 100 - time, TEMP: time, propNames, ...extra },
    });
  }
  function history(results: unknown) {
    return dispatch({ type: "history", generation: store.state.generation, results });
  }
  function tick(time: number) {
    now = time;
    return dispatch({ type: "tick" });
  }
  return {
    store,
    preferences,
    dispatch,
    live,
    history,
    tick,
    read,
    temp: () => read(source, "TEMP"),
    points: () => store.readPoints("001", "TEMP"),
  };
}

it.each([30, 60, 300, 600, 1200, 1800])(
  "uses inclusive %i s bounds and a distinct delayed queue",
  (seconds) => {
    const period = seconds * 1000;
    const { live, tick, temp, points } = setup(period, 3000);
    tick(2000000);
    const edge = 1997000;
    live(edge - period - 1);
    live(edge - period);
    live(edge);
    live(edge + 2000);
    expect(temp().raw).toHaveLength(3);
    expect(points()).toEqual([]);
    expect(tick(2000000).window).toEqual({ from: edge - period, to: edge });
    expect(points().at(-1)?.timestamp).toBe(edge);
    expect(tick(2001999).window?.to).toBe(edge + 1999);
    expect(points().at(-1)?.timestamp).toBe(edge);
    tick(2002000);
    expect(points().at(-1)?.timestamp).toBe(edge + 2000);
    tick(2002001 + period);
    expect(temp().raw).toEqual([]);
    expect(points()).toEqual([]);
  },
);

it("releases quiet batches separately from delayed publication and preserves the original clocks", () => {
  for (const delay of [0, 250, 3000]) {
    const { live, tick, temp, points } = setup(30000, delay);
    live(100000, { ts: 300000, TEMP: 0 });
    tick(100099);
    expect(temp().pending).toBe(1);
    tick(100100);
    expect(temp().pending).toBe(0);
    expect(points().length).toBe(delay ? 0 : 1);
    tick(100100 + delay);
    expect(points()[0]).toMatchObject({
      timestamp: 100000,
      values: { TEMP: 0 },
      sample: { receivedAt: 300000 },
    });
  }
});

it("freezes at the newest measurement, accepts reordering and reports anomalies without resetting", () => {
  const { live, tick, store, temp, points } = setup(30000, 3000, "freeze");
  live(99000);
  live(100000);
  live(99500);
  live(99500);
  live(99500, { TEMP: 1 });
  live(99999, { BOARD_ID: "other" });
  live(NaN);
  live(Infinity);
  live(Number.MAX_SAFE_INTEGER);
  live(1000);
  expect(tick(100200).window?.to).toBe(100000);
  expect(points().map((p) => p.timestamp)).toEqual([99000, 99500, 100000]);
  const same = points();
  tick(500000);
  expect(points()).toBe(same);
  tick(499000);
  expect(temp().raw).toHaveLength(3);
  expect(store.diagnostics()).toMatchObject({
    pcRegressions: 1,
    late: 1,
    duplicate: 1,
    conflict: 1,
    invalid: 2,
    outside: 1,
    future: 1,
  });
  live(499000);
  tick(499100);
  expect(points().map((p) => p.timestamp)).toEqual([499000]);
});

it("keeps identity across metrics and detects missing, invalid and signed data", () => {
  const { live, tick, temp, read } = setup();
  const spy = vi.spyOn(Storage.prototype, "getItem");
  live(99500, { TEMP: 0, EC: -3.25, PSID: 9, extra: { bulk: 1 } }, ["TEMP", "EC", "TEMP", "PH"]);
  live(99700, { PH: "bad", TEMP: -5 }, ["TEMP", "PH"]);
  tick(100100);
  const samples = temp().raw;
  expect(samples[1]!.wire).toBe(read(source, "EC").raw[0]!.wire);
  expect(samples[1]!.wire).not.toHaveProperty("extra");
  expect(samples[1]!.wire).not.toHaveProperty("PSID");
  expect(samples[1]!.wire).not.toHaveProperty("PH");
  expect(read(source, "PH").raw[0]!.wire.PH).toBe("bad");
  expect(temp().display.map((d) => d.point.values.TEMP)).toEqual([0, -5]);
  expect(read(source, "EC").display[0]?.point.values.EC).toBe(-3.25);
  expect(spy).not.toHaveBeenCalled();
});

it("trims on shrink, preserves the delay and exposes expansion coverage without inventing rows", () => {
  const { store, dispatch, live, temp, tick } = setup(1800000, 3000);
  tick(2000000);
  for (const t of [200000, 1966999, 1967000, 1997000, 1999500]) live(t);
  dispatch({ type: "period", periodMs: 30000 });
  expect(temp().raw.map((r) => r.deviceTime)).toEqual([1999500, 1997000, 1967000]);
  dispatch({ type: "period", periodMs: 600000 });
  expect(store.coverage("TEMP").missingPrefix).toEqual({ from: 1397000, to: 1967000 });
  expect(store.coverage("PH").missingPrefix).toEqual(store.state.window);
  expect(temp().raw).toHaveLength(3);
  expect(temp().display.at(-1)?.point.timestamp).toBe(1997000);
  tick(2002500);
  expect(temp().display.at(-1)?.point.timestamp).toBe(1999500);
});

it("expires inactive metrics and separate wavelength observations without another arrival", () => {
  const { live, tick, store, read } = setup();
  live(99000, { 415: 0, 445: 4 }, ["ABS"]);
  live(100000, { 415: null, 445: 5 }, ["ABS"]);
  live(100000, { "UV-C ABS": -2 }, ["UV"]);
  tick(100100);
  expect(store.wavelength("ABS", "415")).toMatchObject({
    deviceTime: 99000,
    value: 0,
    receivedAt: -98900,
  });
  expect(store.wavelength("ABS", "445")?.value).toBe(5);
  tick(140000);
  expect(read(source, "ABS").raw).toEqual([]);
  expect(store.wavelength("UV", "UV-C ABS")?.value).toBe(-2);
  tick(279000);
  expect(store.wavelength("ABS", "415")).toBeUndefined();
  expect(store.wavelength("ABS", "445")).toBeDefined();
  tick(280000);
  expect([...store.activeStreams()]).toEqual([]);
  const frozen = setup(30000, 0, "freeze", 500);
  frozen.live(100000, { 415: 3 }, ["T90"]);
  frozen.tick(100100);
  expect(frozen.store.wavelength("T90", "415")?.value).toBe(3);
  frozen.tick(100500);
  expect(frozen.store.wavelength("T90", "415")?.value).toBe(3);
  frozen.live(100500);
  frozen.tick(100600);
  expect(frozen.store.wavelength("T90", "415")).toBeUndefined();
});

it("never replays opaque history as live input, including overlapping pending observations", () => {
  const { live, tick, history, points, temp, dispatch } = setup(101000);
  live(99000, { TEMP: 4 });
  live(99050, { TEMP: 8 });
  history({
    TEMP: [
      { UT64: 99000, TEMP: 80 },
      { UT64: 98999, TEMP: 200 },
    ],
  });
  tick(100100);
  expect(temp().raw).toHaveLength(2);
  expect(points().map((p) => p.values.TEMP)).toEqual([200, 6]);
  expect(temp().display[0]?.contributors.map((r) => r.receivedAt)).toEqual([-98900, -98950]);
  live(99101, { TEMP: 0 });
  tick(100200);
  expect(points().map((p) => p.values.TEMP)).toEqual([200, 4]);
  dispatch({ type: "units", units: { TEMP: "°F" } });
  expect(points().map((p) => p.values.TEMP)).toEqual([392, 39.2]);
  dispatch({ type: "mode", mode: "static" });
  history({ TEMP: [{ UT64: 1, TEMP: 1 }] });
  live(99102);
  expect(temp().raw).toEqual([]);
  expect(points()).toHaveLength(1);
  history({});
  expect(points()).toEqual([]);
});

it("replays storage changes, avoids cross-board resurrection and disposes listeners", () => {
  const preferences = averagingPreferences();
  try {
    const store = createTelemetryStore({ preferences, periodMs: 101000, now: () => 100000 });
    const { dispatch } = store;
    const { generation } = dispatch({ type: "select", selection: source });
    for (const UT64 of [96000, 96050, 96101])
      dispatch({
        type: "live",
        generation,
        wire: { BOARD_ID: "001", UT64, propNames: ["TEMP"], TEMP: UT64 },
      });
    dispatch({ type: "flush" });
    expect(store.readPoints("001", "TEMP")).toHaveLength(1);
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: storageKey,
        newValue: JSON.stringify({ version: 1, properties: { TEMP: { mode: "raw" } } }),
      }),
    );
    dispatch({ type: "tick" });
    expect(store.readPoints("001", "TEMP")).toHaveLength(3);
    dispatch({ type: "select", selection: { boardId: "1" } });
    dispatch({ type: "select", selection: source });
    dispatch({ type: "history", generation, results: { TEMP: [{ UT64: 96100 }] } });
    dispatch({
      type: "live",
      generation,
      wire: { BOARD_ID: "001", UT64: 96100, propNames: ["TEMP"] },
    });
    dispatch({ type: "flush" });
    expect(store.readPoints("001", "TEMP")).toEqual([]);
    expect(store.state.latestHistoryTime).toBeNull();
  } finally {
    preferences.dispose();
  }
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
  expect(preferences.rules.TEMP.mode).toBe("raw");
});

it("uses the averaging dictionary, preserves indicators and keeps an absent receipt missing", () => {
  const { live, read, tick } = setup(101000);
  for (const t of [0, 50, 101])
    live(
      99000 + t,
      {
        PRS_MEAN: t,
        PRS_INDICATOR: t,
        PRS_MAX: t === 50 ? null : 0,
        ...(t === 101 ? { ts: undefined } : {}),
      },
      ["PRS"],
    );
  tick(100100);
  const point = read(source, "PRS").display[0]!.point;
  expect(point.sample.receivedAt).toBeUndefined();
  expect(point.values).toEqual({ PRS: 151 / 3, PRS_INDICATOR: 101, PRS_MAX: NaN });
});

it("routes board-scoped mock history with independent missing clocks and spectra", async () => {
  const { store, history, read } = setup();
  const results = {
    ABS: [
      { UT64: 99001, ts: "08", 415: 0 },
      { ts: 1, 415: 2 },
    ],
    UV: [{ UT64: 99000, "UV-C ABS": 3 }],
  };
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ results }));
  const response = await requestHistory(
    { boardId: "001", propNames: ["ABS", "UV"], limit: 1000, tsFrom: 0, tsUntil: 100000 },
    "",
  );
  history(response.results);
  const [abs, uv] = [...store.activeStreams()].map((s) => read(s, s.property));
  expect(abs!.history[0]!.sample.wire).toEqual(results.ABS[0]);
  expect(uv!.history[0]!.sample.receivedAt).toBeUndefined();
  expect(abs!.history[0]!.timestamp).toBe(99001);
  expect(uv!.history[0]!.timestamp).toBe(99000);
});

it("retains the boundary of a partially expired cohort across explicit replay", () => {
  const { live, dispatch, tick, temp } = setup(300000);
  for (let t = 0; t <= 900; t += 100) live(99000 + t);
  dispatch({ type: "flush" });
  tick(399050);
  const before = temp().display;
  expect(before[0]!.contributors.map((row) => row.deviceTime)).toEqual([99100, 99200, 99300]);
  expect(before[0]!.point.values.TEMP).toBe(99200);
  dispatch({ type: "replay" });
  expect(temp().display).toEqual(before);
  tick(399500);
  const next = temp().display;
  dispatch({ type: "replay" });
  expect(temp().display).toEqual(next);
});

it("restores earlier live and backfilled wavelengths on rewind and replays the retained originals", () => {
  const { live, tick, store, dispatch } = setup();
  for (const time of [99000, 100000]) live(time, { 415: time }, ["ABS"]);
  dispatch({
    type: "history",
    generation: store.state.generation,
    results: { ABS: [99000, 100000].map((UT64) => ({ UT64, ts: UT64 + 123, 445: UT64 })) },
  });
  for (const [now, expected] of [
    [100500, 100000],
    [99500, 99000],
    [100500, 100000],
  ] as const) {
    tick(now);
    expect(store.wavelength("ABS", "415")).toMatchObject({
      source: "live",
      deviceTime: expected,
      value: expected,
    });
    expect(store.wavelength("ABS", "445")).toMatchObject({
      source: "history",
      deviceTime: expected,
      value: expected,
      receivedAt: expected + 123,
    });
  }
});

it("keeps optical holds outside the trimmed queues through a large rewind", () => {
  const { live, history, tick, store } = setup();
  live(99000, { 415: 0 }, ["ABS"]);
  history({ ABS: [{ UT64: 99000, 445: 2 }] });
  tick(100500);
  tick(140000);
  tick(1000);
  expect(store.wavelength("ABS", "415")).toBeUndefined();
  expect(store.wavelength("ABS", "445")).toBeUndefined();
  tick(140000);
  expect(store.wavelength("ABS", "415")?.value).toBe(0);
  expect(store.wavelength("ABS", "445")?.value).toBe(2);
});

it("keeps the original observations when the PC clock regresses", () => {
  const { live, tick, temp, points, store } = setup();
  live(99900);
  live(100000);
  tick(100100);
  expect(points()).toHaveLength(2);
  tick(99950);
  expect(points().map((p) => p.timestamp)).toEqual([99900]);
  expect(temp().raw).toHaveLength(2);
  tick(100000);
  expect(points()).toHaveLength(2);
  expect(store.diagnostics().pcRegressions).toBe(1);
});

it("keeps incremental vectors equal to the retained groups through clipping, late replay and unit changes", () => {
  const { live, tick, dispatch, points, temp } = setup(300000);
  tick(500000);
  for (let t = 200000; t < 202000; t += 100) live(t);
  dispatch({ type: "flush" });
  const original = points();
  const values = original.map((p) => p.values.TEMP);
  for (let i = 1; i <= 22; i++) {
    if (i === 6) live(201550);
    if (i === 9) dispatch({ type: "units", units: { TEMP: "°F" } });
    tick(500000 + i * 100);
    if (i % 4 !== 0) expect(points()).toEqual(temp().display.map((g) => g.point));
  }
  expect(original.map((p) => p.values.TEMP)).toEqual(values);
  expect(points()).toEqual([]);
});

it("replaces incompatible reductions, retains valid live ties and falls back on invalid ones", () => {
  const { live, history, points, dispatch, temp } = setup();
  live(99500, { TEMP: 0 });
  live(99600, { TEMP: null });
  dispatch({ type: "flush" });
  history({
    TEMP: [
      { UT64: 99400, TEMP: 1 },
      { UT64: 99500, TEMP: 2 },
      { UT64: 99600, TEMP: 3 },
    ],
  });
  expect(points().map((p) => p.values.TEMP)).toEqual([1, 0, 3]);
  history({ TEMP: [{ UT64: 99300, TEMP: 4 }] });
  expect(points().map((p) => p.timestamp)).toEqual([99300, 99500, 99600]);
  expect(temp().raw).toHaveLength(2);
});

it("expires against the delayed edge and preserves short-window history holds independently", () => {
  const { history, live, tick, store } = setup(30000, 3000);
  history({
    ABS: [
      { UT64: 95000, 415: 0, 445: 2, ts: 400000 },
      { UT64: 99000, 445: 3 },
    ],
  });
  live(96000, { 415: 4 }, ["ABS"]);
  tick(100100);
  expect(store.wavelength("ABS", "445")).toMatchObject({ source: "history", value: 2 });
  tick(140000);
  expect(store.wavelength("ABS", "445")?.value).toBe(3);
  expect(store.wavelength("ABS", "415")).toMatchObject({ source: "live", value: 4 });
  tick(278999);
  expect(store.wavelength("ABS", "415")?.value).toBe(4);
  tick(279000);
  expect(store.wavelength("ABS", "415")).toBeUndefined();
  expect(store.wavelength("ABS", "445")?.value).toBe(3);
  tick(282000);
  expect(store.wavelength("ABS", "445")).toBeUndefined();
});

it("exposes the population behind a live TEMP mean without changing the measurement", () => {
  const { live, tick, points } = setup(300000);
  live(99000, { TEMP: -1 });
  live(99300, { TEMP: 3 });
  tick(100100);
  expect(points()[0]).toMatchObject({ sampleCount: 2, values: { TEMP: 1 }, timestamp: 99300 });
});
