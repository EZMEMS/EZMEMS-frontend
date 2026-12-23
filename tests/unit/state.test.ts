import { history as requestHistory } from "../../src/svc/telemetryMgmt";
import { afterEach, it, expect, vi } from "vitest";
import { averagingPreferences, storageKey } from "../../src/utils/averaging";
import { createTelemetryStore } from "../../src/utils/telemetryState";
import type { Property } from "../../src/utils/telemetryProperties";
const source = { boardId: "001" };
// Synthetic millisecond device axis. Receipt decreases as device time increases.
function setup(periodMs = 100000, retentionScope: "board" | "stream" = "board") {
  const preferences = averagingPreferences();
  const store = createTelemetryStore({
    periodMs,
    preferences,
    retentionScope,
  });
  const { dispatch, read } = store;
  dispatch({ type: "select", selection: { boardId: "001" } });
  function live(t: number, fields: Record<string, unknown> = {}, props: Property[] = ["TEMP"]) {
    return dispatch({
      type: "live",
      generation: store.state.generation,
      wire: {
        BOARD_ID: "001",

        propNames: props,
        UT64: t,
        ts: 100 - t,
        TEMP: t,
        ...fields,
      },
    });
  }
  function history(results: unknown) {
    return dispatch({ type: "history", generation: store.state.generation, results });
  }
  return { store, read, preferences, dispatch, live, history, temp: () => read(source, "TEMP") };
}
afterEach(() => {
  vi.restoreAllMocks();
});
it("keeps 100 second batches raw and independently gates stale, duplicated and wrong-board data", () => {
  const { live, temp, read, preferences } = setup();
  const spy = vi.spyOn(Storage.prototype, "getItem");
  live(0, {}, ["TEMP", "PH"]);
  live(99);
  live(99);
  live(50);
  live(100, { BOARD_ID: "002" });
  expect(temp().pending).toBe(2);
  live(100);
  live(50);
  live(100);
  expect(temp().raw.map((r) => r.deviceTimestamp)).toEqual([100, 99, 0]);
  expect(temp().display.map((d) => d.point.timestamp)).toEqual([0, 99, 100]);
  expect(read(source, "PH").pending).toBe(1);
  expect(spy).not.toHaveBeenCalled();
  preferences.dispose();
});
it("retains both clocks, source rows and unit-independent statistics through late history", () => {
  const { live, history, temp, dispatch, preferences } = setup(101000);
  history({ TEMP: [{ UT64: 0, TEMP: 0 }] });
  live(0);
  live(1);
  live(101);
  expect(temp().display).toHaveLength(1);
  live(102, { status: 8 });
  history({
    TEMP: [
      { UT64: 1, TEMP: 80 },
      { UT64: 102, TEMP: 80 },
      { UT64: -1, TEMP: 5 },
    ],
  });
  const aggregate = temp().display.at(-1)!;
  expect(aggregate.point.values.TEMP).toBe(68);
  expect(aggregate.point.sample).toMatchObject({
    deviceTimestamp: 102,
    serverReceivedTimestamp: -2,
    wire: { status: 8, TEMP: 102 },
  });
  expect(aggregate.contributors?.map((r) => r.serverReceivedTimestamp)).toEqual([99, -1, -2]);
  expect(temp().raw.map((r) => r.wire.TEMP)).toEqual([102, 101, 1, 0, 5]);
  dispatch({ type: "units", units: { TEMP: "°F" } });
  expect(temp().display.map((d) => d.point.values.TEMP)).toEqual([41, 32, 154.4]);
  preferences.dispose();
});
it("applies storage changes at batch boundaries and disposes listeners", () => {
  const { live, temp, preferences } = setup(101000);
  live(0);
  window.dispatchEvent(
    new StorageEvent("storage", {
      key: storageKey,
      newValue: JSON.stringify({ version: 1, properties: { TEMP: { mode: "raw", bufferMs: 10 } } }),
    }),
  );
  live(100);
  expect(temp().pending).toBe(2);
  live(101);
  live(102);
  live(112);
  expect(temp().display.map((d) => d.point.timestamp)).toEqual([101, 102, 112]);
  preferences.dispose();
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
  expect(preferences.rules.TEMP.mode).toBe("raw");
});
it("isolates boards, clears pending on refresh and resets selection epochs", () => {
  const { live, temp, dispatch, store, preferences } = setup();
  const generation = store.state.generation;
  live(0);
  live(100);
  live(101);
  dispatch({ type: "select", selection: { boardId: "001" } });
  expect(temp().pending).toBe(1);
  dispatch({ type: "refresh" });
  expect(temp().pending).toBe(0);
  expect(temp().raw).toHaveLength(2);
  dispatch({ type: "select", selection: { boardId: "1" } });
  expect(temp().raw).toEqual([]);
  live(0, { BOARD_ID: "1", TEMP: 42 });
  live(100, { BOARD_ID: "1" });
  expect(store.read({ boardId: "1" }, "TEMP").raw[1]?.wire.TEMP).toBe(42);
  expect(temp().raw).toHaveLength(0);
  dispatch({ type: "select", selection: null });
  expect(store.state.updatedTS).toBeNull();
  dispatch({ type: "select", selection: { boardId: "002" } });
  dispatch({ type: "select", selection: { boardId: "001" } });
  dispatch({ type: "history", generation, results: { TEMP: [{ UT64: 8 }] } });
  expect(store.state.latestHistoryTS).toBeNull();
  preferences.dispose();
});
it("replaces static history and rejects live events in static mode", () => {
  const { live, temp, history, dispatch, preferences } = setup();
  dispatch({ type: "mode", mode: "static" });
  history({ TEMP: [{ UT64: 1 }] });
  live(0);
  live(100);
  expect(temp().raw).toHaveLength(1);
  history({});
  expect(temp().raw).toEqual([]);
  preferences.dispose();
});
it.each(["board", "stream"] as const)(
  "prunes at inclusive retention boundary using %s scope",
  (scope) => {
    const { live, temp, read, preferences, dispatch } = setup(100, scope);
    live(0, {}, ["TEMP", "ABS"]);
    live(100, {}, ["TEMP", "ABS"]);
    live(179900, {}, ["PH"]);
    live(180000, {}, ["PH"]);
    expect(temp().raw).toHaveLength(scope === "board" ? 0 : 2);
    expect(read(source, "ABS").raw).toHaveLength(2);
    live(180001, {}, ["PH"]);
    live(180101, {}, ["PH"]);
    expect(read(source, "ABS").raw).toHaveLength(scope === "board" ? 0 : 2);
    dispatch({ type: "reset" });
    preferences.set("TEMP", { minRetentionMs: 150 });
    for (let i = 0; i <= 500; i += 50) live(i);
    expect(temp().raw.map((r) => r.deviceTimestamp)).toEqual([400, 350, 300, 250]);
    expect(temp().pending).toBe(2);
    live(550);
    expect(temp().raw.map((r) => r.deviceTimestamp)).toEqual([550, 500, 450, 400]);
    expect(temp().display).toHaveLength(4);
    preferences.dispose();
  },
);

it("keeps pending live overlaps ahead of history and out of later averages", () => {
  const { live, history, temp, preferences } = setup(101000);
  live(0);
  live(50);
  live(75);
  history({
    TEMP: [
      { UT64: 50, TEMP: 88 },
      { UT64: 60, TEMP: 8 },
    ],
  });
  expect(temp().pending).toBe(1);
  live(176);
  expect(temp().raw.map((r) => r.deviceTimestamp)).toEqual([176, 75, 60, 50, 0]);
  expect(temp().display.map((d) => d.point.values.TEMP)).toEqual([0, 50, 8, 125.5]);
  preferences.dispose();
});
it("keeps raw high-water marks after a quiet property expires and the period expands", () => {
  const { store, live, temp, dispatch, preferences } = setup(100);
  live(0);
  live(100);
  live(200, {}, ["PH"]);
  live(300, {}, ["PH"]);
  expect([...store.activeStreams()]).toEqual([{ ...source, property: "PH" }]);
  dispatch({ type: "period", periodMs: 1000 });
  live(0);
  live(100);
  expect(temp().pending).toBe(0);
  expect(temp().raw).toEqual([]);
  dispatch({ type: "reset" });
  live(0);
  live(100);
  expect(temp().raw).toHaveLength(2);
  preferences.dispose();
});
it("uses property-specific timing and retains missing receipt on the newest aggregate", () => {
  const { read, live, preferences } = setup(101000);
  preferences.set("ACC", { mode: "raw", bufferMs: 50 });
  for (const t of [0, 50, 101]) {
    live(
      t,
      {
        ACC_X: t,
        PRS_MEAN: t,
        PRS_INDICATOR: t,
        PRS_MAX: t === 50 ? null : 0,
        ...(t === 101 ? { ts: undefined } : {}),
      },
      ["ACC", "PRS"],
    );
  }
  expect(read(source, "ACC").display.map((d) => d.point.values.ACC_X)).toEqual([0, 50]);
  const point = read(source, "PRS").display[0]!.point;
  expect(point.sample.serverReceivedTimestamp).toBeUndefined();
  expect(point.values).toEqual({ PRS: 151 / 3, PRS_INDICATOR: 101, PRS_MAX: NaN });
  preferences.dispose();
});

it("replays board-scoped mock history with independent missing clocks and async spectra", async () => {
  const { store, history, read, preferences } = setup();
  const results = {
    ABS: [
      { UT64: 1, ts: "08", 415: 0 },
      { ts: 1, 415: 2 },
    ],
    UV: [{ UT64: 0, "UV-C ABS": 3 }],
  };
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ results }));
  const response = await requestHistory(
    { boardId: "001", propNames: ["ABS", "UV"], limit: 1000, tsFrom: 0, tsUntil: 10 },
    "",
  );
  history(response.results);
  const [abs, uv] = [...store.activeStreams()].map((s) => read(s, s.property));
  expect(abs!.raw.map((r) => r.wire)).toEqual([results.ABS[0]]);
  expect(uv!.raw[0]!.serverReceivedTimestamp).toBeUndefined();
  expect(abs!.display[0]!.point.timestamp).toBe(1);
  expect(uv!.display[0]!.point.timestamp).toBe(0);
  preferences.dispose();
});
