import { LiveStream } from "../../src/utils/liveStream";
import { storageKey } from "../../src/utils/averaging";
import { it, expect, beforeEach, afterEach, vi } from "vitest";
import { onPrem } from "../../src/context/onPrem";
import { createSocketSession, type SocketSession } from "../../src/svc/socketSession";
import { mockSockets } from "./mockSockets";

const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const board = { boardId: "0001" };
const retry = { baseMs: 200, capMs: 800, jitter: 0, stableMs: 1000, connectMs: 5000 };
let session: SocketSession;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(5000);
});
afterEach(() => {
  session.dispose();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
async function setup(timing?: { pollMs: number; offlineMs: number }) {
  const mocks = mockSockets();
  session = createSocketSession("synthetic", onPrem, retry, timing);
  await tick();
  return { ...mocks, c: mocks.connectivity[0]!, l: mocks.live[0]! };
}
it("restores only the latest choices during initial open, independent recovery and restart", async () => {
  const { paths, c, l, live, connectivity } = await setup();
  expect(paths).toEqual(["/api/telemetry/connectivity/synthetic", "/api/telemetry/live/synthetic"]);
  session.setMembers(["", "0001", "002"]);
  session.selectBoard("002");
  session.selectBoard("0001");
  expect(session.getConnections()).toMatchObject({ requestedBoard: "0001", sentBoardId: null });
  c.open();
  l.open();
  l.open();
  c.open();
  session.selectBoard("0001");
  session.setMembers(["0001", "002"]);
  expect(c.sent).toEqual(["[]"]);
  expect(l.sent).toEqual(['{"boardId":"0001"}']);
  await tick(9999);
  expect(c.sent).toHaveLength(1);
  await tick(1);
  expect(c.sent).toHaveLength(2);
  l.disconnect();
  session.selectBoard("002");
  session.selectBoard("003");
  expect(session.getConnections()).toMatchObject({
    requestedBoard: "003",
    sentBoardId: null,
    live: { phase: "retrying" },
    connectivity: { phase: "open" },
  });
  await tick(200);
  live[1]!.open();
  expect(live[1]!.sent).toEqual(['{"boardId":"003"}']);
  session.selectBoard("004");
  c.disconnect();
  await tick(200);
  session.setMembers(["004"]);
  connectivity[1]!.open();
  expect(connectivity[1]!.sent).toEqual(["[]"]);
  await tick(9999);
  expect(connectivity[1]!.sent).toHaveLength(1);
  await tick(1);
  expect(c.sent).toHaveLength(2);
  expect(connectivity[1]!.sent).toHaveLength(2);
  live[1]!.disconnect(1012);
  connectivity[1]!.disconnect(1012);
  await tick(200);
  live[2]!.open();
  connectivity[2]!.open();
  expect(session.getConnections().recovery).toBe(1);
  expect(live[2]!.sent).toEqual(['{"boardId":"004"}']);
  expect(connectivity[2]!.sent).toEqual(["[]"]);
  session.setMembers([]);
  await tick(10000);
  expect(connectivity[2]!.sent).toEqual(["[]", "[]"]);
});
it("polls immediately without hierarchy, independently of membership and expiry", async () => {
  const { c, l } = await setup({ pollMs: 750, offlineMs: 1250 });
  c.open();
  l.open();
  expect(c.sent).toEqual(["[]"]);
  c.receive({
    boardInfo: [
      { BOARD_ID: "a", ts: Date.now(), SENSOR_CONNECTED: true },
      { BOARD_ID: "b", ts: 0 },
    ],
  });
  expect([...session.getBoards().keys()]).toEqual(["a", "b"]);
  await tick(500);
  session.setMembers(["a"]);
  await tick(249);
  expect(c.sent).toEqual(["[]"]);
  await tick(1);
  expect(c.sent).toEqual(["[]", "[]"]);
  await tick(499);
  expect(session.getBoards().get("a")?.fresh).toBe(true);
  await tick(1);
  expect(session.getBoards().get("a")).toMatchObject({ fresh: false, sensorConnected: true });
  c.receive({ boardInfo: [{ BOARD_ID: "b", ts: 0 }] });
  expect([...session.getBoards().keys()]).toEqual(["b"]);
  await tick(250);
  expect(c.sent).toEqual(["[]", "[]", "[]"]);
  session.dispose();
  await tick(1500);
  expect(c.sent).toHaveLength(3);
});
it("merges partial boardInfo, ages receipt through disconnection and preserves hardware status", async () => {
  const { c, connectivity } = await setup();
  c.open();
  c.onmessage?.({ data: "{" });
  for (const message of [null, {}, [], { boardInfo: 1 }, { boardInfo: [null, {}, 3] }])
    c.receive(message);
  const now = Date.now();
  c.receive({
    boardInfo: [
      { BOARD_ID: "0001", ts: now, UT64: 2, BOARD_STATUS: 1 },
      { BOARD_ID: "0001", SENSOR_CONNECTED: true },
      { BOARD_ID: "1", ts: now - 120000, SENSOR_CONNECTED: false },
    ],
  });
  const entry = () => session.getBoards().get("0001");
  expect(entry()).toMatchObject({
    wire: { UT64: 2 },
    receivedAt: now,
    boardStatus: 1,
    sensorConnected: true,
    fresh: true,
  });
  expect(session.getBoards().get("1")?.fresh).toBe(false);
  const stale = c.onmessage!;
  c.disconnect();
  expect(entry()?.sensorConnected).toBe(true);
  await tick(200);
  connectivity[1]!.open();
  stale({ data: '{"boardInfo":[]}' });
  await tick(119799);
  expect(entry()?.fresh).toBe(true);
  await tick(1);
  expect(entry()).toMatchObject({ fresh: false, sensorConnected: true });
  connectivity[1]!.receive({
    boardInfo: [{ BOARD_ID: "0001", ts: Date.now(), SENSOR_CONNECTED: false }],
  });
  expect(entry()).toMatchObject({ sensorConnected: false, fresh: true });
});
it("does not let a rejected clock jump pin offset readouts or General sensor time", async () => {
  const { c, l } = await setup();
  session.selectBoard("0001");
  c.open();
  l.open();
  c.receive({ boardInfo: [{ BOARD_ID: "0001", SENSOR_ID: 9, SENSOR_CONNECTED: true, ts: 5000 }] });
  const wire = { BOARD_ID: "0001", SENSOR_ID: 9, propNames: ["TEMP", "PH"], PH: 7, ts: 4999 };
  l.receive({ ...wire, UT64: 4500, TEMP: 1 });
  l.receive({ ...wire, UT64: 50000, TEMP: 100 });
  expect(session.sensorTime("0001")).toBe(4500);
  expect(session.latestSample("0001", "TEMP")?.wire.TEMP).toBe(1);
  l.receive({ ...wire, UT64: 4800, TEMP: 0 });
  expect(session.latestSample("0001", "TEMP")).toMatchObject({
    deviceTime: 4800,
    receivedAt: 4999,
    wire: { TEMP: 0 },
  });
  expect(session.latestSample("0001", "PH")?.deviceTime).toBe(4800);
  expect(session.diagnostics().future).toBe(1);
});
it("processes rapid multi-property frames without metadata routing, bogus frames or receipt ordering", async () => {
  const { l } = await setup();
  session.selectBoard("0001");
  l.open();
  const notify = vi.fn();
  session.subscribe(notify);
  const wire = {
    BOARD_ID: "0001",
    propNames: ["TEMP", "PH", "ACC"],
    alert: {
      BOARD_ID: "0001",
      prop: "PH",
      valueType: "max",
      when: 1,
      value: 6,
      payload: { PH: 7 },
    },
    TEMP: 0,
    PH: 7,
    ACC_X: 3,
  };
  l.onmessage?.({ data: "not json" });
  l.onmessage?.({ data: new ArrayBuffer(0) });
  for (const frame of [
    null,
    {},
    wire,
    { ...wire, UT64: -1, error: true },
    { ...wire, BOARD_ID: "1", UT64: -1 },
    { ...wire, propNames: ["UNKNOWN"], UT64: 0 },
  ])
    l.receive(frame);
  expect(notify).not.toHaveBeenCalled();
  for (let i = 0; i < 1010; i++) l.receive({ ...wire, PSID: i, UT64: i, ts: 2000 - i });
  expect(session.notifications.get()).toHaveLength(0);
  expect(session.hasAlert("0001", "PH")).toBe(false);
  expect(notify).not.toHaveBeenCalled();
  await tick(100);
  expect(notify).toHaveBeenCalledTimes(1);
  for (const prop of ["TEMP", "PH", "ACC"] as const) {
    const stream = session.read(board, prop);
    expect(stream.raw).toHaveLength(1010);
    expect(stream.raw[0]).toMatchObject({ deviceTime: 1009, receivedAt: 991 });
    expect(stream.display[0]?.point.timestamp).toBe(0);
  }
  l.receive({ alert: wire.alert });
  l.receive({ alert: wire.alert });
  expect(session.notifications.get()).toMatchObject([{ board: "0001", prop: "PH", reading: 7 }]);
  expect(session.hasAlert("0001", "PH")).toBe(true);
});
it("retains completed data and outstanding history across reconnect and releases the final acquisition batch", async () => {
  const { l, live } = await setup();
  session.selectBoard("0001");
  l.open();
  const generation = session.getTelemetry().generation;
  const wire = { BOARD_ID: "0001", propNames: ["TEMP"], TEMP: 0 };
  for (const UT64 of [0, 100, 101]) l.receive({ ...wire, UT64 });
  const read = () => session.read(board, "TEMP");
  expect(read().pending).toBe(1);
  l.disconnect();
  expect(read().pending).toBe(0);
  expect(read().raw).toHaveLength(3);
  session.dispatch({ type: "history", generation, results: { TEMP: [{ UT64: -10, TEMP: 8 }] } });
  await tick(200);
  live[1]!.open();
  for (const UT64 of [100, 201, 301]) live[1]!.receive({ ...wire, UT64 });
  expect(read().raw.map((r) => r.deviceTime)).toEqual([301, 201, 101, 100, 0]);
  expect(read().history.map((p) => p.timestamp)).toEqual([-10]);
  session.selectBoard(null);
  await tick();
  live[2]!.open();
  expect(live[2]!.sent).toHaveLength(0);
  expect(session.getConnections().sentBoardId).toBeNull();
});
it("handles sleep and offline recovery without replacing open sockets or restarting disposed owners", async () => {
  const { sockets, c, l } = await setup();
  const online = vi.spyOn(navigator, "onLine", "get");
  l.open();
  c.open();
  online.mockReturnValue(false);
  window.dispatchEvent(new Event("offline"));
  l.disconnect();
  await tick(50000);
  expect(session.getConnections().live.phase).toBe("offline");
  online.mockReturnValue(true);
  window.dispatchEvent(new Event("online"));
  await tick();
  sockets[2]!.open();
  c.close();
  window.dispatchEvent(new Event("pageshow"));
  document.dispatchEvent(new Event("visibilitychange"));
  await tick(200);
  expect(sockets).toHaveLength(4);
  session.dispose();
  window.dispatchEvent(new Event("online"));
  await tick(60000);
  expect(sockets).toHaveLength(4);
  expect(vi.getTimerCount()).toBe(0);
});
it.each([3600000, -3600000])(
  "rebinds once after a %i ms clock jump and revokes pending writes",
  async (delta) => {
    const { c, l, connectivity, live } = await setup();
    const id = board.boardId;
    session.setMembers([id]);
    session.selectBoard(id);
    c.open();
    l.open();
    const report = { BOARD_ID: id, SENSOR_CONNECTED: true, SENSOR_ID: 8, ts: Date.now() };
    c.receive({ boardInfo: [report] });
    const write = vi.fn();
    expect(session.scheduleCommand(id, 500, write)).toBe(true);
    vi.setSystemTime(Date.now() + delta);
    expect(session.canCommand(id)).toBe(false);
    window.dispatchEvent(new Event("pageshow"));
    window.dispatchEvent(new Event("pageshow"));
    await tick();
    expect(c.handlers + l.handlers).toBe(0);
    expect(connectivity).toHaveLength(2);
    expect(live).toHaveLength(2);
    connectivity[1]!.open();
    live[1]!.open();
    expect(session.getConnections().recovery).toBe(1);
    expect(live[1]!.sent).toEqual([JSON.stringify(board)]);
    connectivity[1]!.receive({ boardInfo: [report] });
    expect(session.canCommand(id)).toBe(false);
    connectivity[1]!.receive({ boardInfo: [{ ...report, ts: Date.now() }] });
    expect(session.canCommand(id)).toBe(true);
    await tick(10000);
    expect(connectivity[1]!.sent).toEqual(["[]", "[]"]);
    expect(write).not.toHaveBeenCalled();
    session.dispose();
    expect(vi.getTimerCount()).toBe(0);
  },
);

it("expires a suspended poll even without a visibility event and respects live denial", async () => {
  const { c, l, connectivity, live } = await setup();
  c.open();
  l.disconnect(4403);
  vi.setSystemTime(Date.now() + 86400000);
  await tick(10000);
  expect(c.handlers).toBe(0);
  expect(connectivity).toHaveLength(2);
  expect(live).toHaveLength(1);
  expect(session.getConnections().live.phase).toBe("denied");
});

it("survives 250 dual-channel disconnect cycles without accumulating resources or replaying commands", async () => {
  const { connectivity, live, sockets } = await setup();
  session.selectBoard("0001");
  session.setMembers(["0001"]);
  for (let i = 0; i < 250; i++) {
    const c = connectivity[i]!,
      l = live[i]!;
    c.open();
    l.open();
    expect(c.handlers + l.handlers).toBe(8);
    expect(c.sent).toEqual(["[]"]);
    expect(l.sent).toEqual(['{"boardId":"0001"}']);
    expect(vi.getTimerCount()).toBe(4);
    const stale = l.onclose!;
    l.onerror?.();
    l.disconnect();
    stale({ code: 1006 });
    c.disconnect();
    expect(c.handlers + l.handlers).toBe(0);
    expect(vi.getTimerCount()).toBe(3);
    await tick(Math.min(800, 200 * 2 ** i));
    expect(sockets).toHaveLength((i + 2) * 2);
  }
  expect(sockets.filter((s) => s.readyState < 2)).toHaveLength(2);
  session.dispose();
  expect(sockets.every((s) => s.handlers === 0 && s.readyState === 3)).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});
it("keeps repeated polls stable and leaves malformed hardware fields unknown", async () => {
  const { c } = await setup();
  c.open();
  const notify = vi.fn();
  session.subscribe(notify);
  const wire = { BOARD_ID: "001", SENSOR_CONNECTED: "no", BOARD_STATUS: "bad", ts: Date.now() };
  c.receive({ boardInfo: [wire] });
  c.receive({ boardInfo: [wire] });
  expect(notify).toHaveBeenCalledTimes(1);
  expect(session.getBoards().get("001")).toMatchObject({
    sensorConnected: undefined,
    boardStatus: undefined,
    wire,
  });
});
it("keeps offline history independent and cancels actions before recovery", async () => {
  const { c, l, connectivity } = await setup();
  const action = vi.fn();
  const id = "0001";
  session.setMembers([id, "1"]);
  session.selectBoard(id);
  c.open();
  l.open();
  const generation = session.getTelemetry().generation;
  session.dispatch({
    type: "history",
    generation,
    results: { TEMP: [{ BOARD_ID: id, TEMP: 7, UT64: 1, ts: 99 }] },
  });
  expect(session.read(board, "TEMP").history).toHaveLength(1);
  expect(session.runCommand(id, action)).toBe(false);
  const report = {
    BOARD_ID: id,
    SENSOR_CONNECTED: true,
    SENSOR_ID: 123,
    ts: Date.now(),
    UT64: 0,
    BOARD_STATUS: 0,
  };
  c.receive({ boardInfo: [report] });
  expect(session.canCommand(id)).toBe(true);
  c.receive({ boardInfo: [report, { ...report, ts: report.ts - 1, SENSOR_CONNECTED: false }] });
  expect(session.canCommand(id)).toBe(true);
  expect(session.canCommand("1")).toBe(false);
  c.receive({
    boardInfo: [{ ...report, ts: report.ts - 1, UT64: report.ts + 10, SENSOR_CONNECTED: false }],
  });
  expect(session.getBoards().get(id)?.sensorConnected).toBe(true);
  expect(session.scheduleCommand(id, 500, action)).toBe(true);
  c.disconnect();
  expect(session.canCommand(id)).toBe(false);
  expect(session.getBoards().get(id)?.sensorConnected).toBe(true);
  await tick(200);
  const next = connectivity[1]!;
  next.open();
  await tick(300);
  expect(action).not.toHaveBeenCalled();
  expect(session.scheduleCommand(id, 50, action)).toBe(true);
  next.receive({ boardInfo: [{ ...report, SENSOR_CONNECTED: false }] });
  expect(session.runCommand(id, action)).toBe(false);
  next.receive({ boardInfo: [report] });
  await tick(50);
  expect(action).not.toHaveBeenCalled();
  session.scheduleCommand(id, 50, action);
  next.receive({ boardInfo: [] });
  expect(session.lastReport(id)).toEqual(report);
  next.receive({ boardInfo: [{ ...report, ts: report.ts - 1 }] });
  expect(session.getBoards().get(id)).toMatchObject({ fresh: false, receivedAt: report.ts });
  expect(session.canCommand(id)).toBe(false);
  expect(session.read(board, "TEMP").history).toHaveLength(1);
  next.receive({ boardInfo: [report] });
  session.scheduleCommand(id, 50, action);
  session.selectBoard("1");
  session.selectBoard(id);
  session.dispatch({
    type: "history",
    generation,
    results: { TEMP: [{ BOARD_ID: id, TEMP: 7, UT64: 1 }] },
  });
  expect(session.read(board, "TEMP").history).toHaveLength(0);
  session.scheduleCommand(id, 120000, action);
  await tick(120000);
  expect(session.runCommand(id, action)).toBe(false);
  expect(action).not.toHaveBeenCalled();
});
it("renews a board property highlight and expires it after 15 seconds", async () => {
  const { l } = await setup();
  l.open();
  const frame = { alert: { BOARD_ID: "0001", prop: "FLW" } };
  l.receive(frame);
  expect(session.hasAlert("0001", "FLW")).toBe(true);
  expect(session.hasAlert("0002", "FLW")).toBe(false);
  await tick(12000);
  l.receive(frame);
  await tick(14999);
  expect(session.hasAlert("0001", "FLW")).toBe(true);
  await tick(1);
  expect(session.hasAlert("0001", "FLW")).toBe(false);
});
it("does not bypass terminal live denial on a Sensor change", async () => {
  const { c, l, live } = await setup();
  session.selectBoard("0001");
  c.open();
  l.open();
  const report = (sensor: number) =>
    c.receive({
      boardInfo: [{ BOARD_ID: "0001", SENSOR_ID: sensor, ts: Date.now(), SENSOR_CONNECTED: true }],
    });
  report(10);
  l.disconnect(4403);
  report(20);
  window.dispatchEvent(new Event("pageshow"));
  await tick(30000);
  expect(session.getBoards().get("0001")?.wire.SENSOR_ID).toBe(20);
  expect(session.getConnections().live.phase).toBe("denied");
  expect(live).toHaveLength(1);
});
it("rotates the live source on confirmed sensor replacement and rejects earlier callbacks", async () => {
  const { c, l, live } = await setup();
  session.selectBoard("0001");
  c.open();
  l.open();
  const report = (id: number) =>
    c.receive({
      boardInfo: [{ BOARD_ID: "0001", SENSOR_ID: id, ts: Date.now(), SENSOR_CONNECTED: true }],
    });
  report(10);
  const generation = session.getTelemetry().generation;
  const msg = { BOARD_ID: "0001", SENSOR_ID: 10, propNames: ["TEMP"], UT64: 4900, TEMP: 7 };
  l.receive(msg);
  const stale = l.onmessage!;
  expect(session.read(board, "TEMP").pending).toBe(1);
  report(20);
  expect(session.getTelemetry().generation).toBeGreaterThan(generation);
  await tick();
  live[1]!.open();
  expect(live[1]!.sent).toEqual(['{"boardId":"0001"}']);
  stale({ data: JSON.stringify(msg) });
  live[1]!.receive(msg);
  session.dispatch({ type: "history", generation, results: { TEMP: [msg] } });
  await tick(3100);
  expect(session.readPoints("0001", "TEMP")).toEqual([]);
  expect(session.getBoards().get("0001")?.wire.SENSOR_ID).toBe(20);
  // A fresh response can still contain observations from before the swap.
  session.dispatch({
    type: "history",
    generation: session.getTelemetry().generation,
    results: { TEMP: [msg, { ...msg, UT64: 4901, SENSOR_ID: 20, TEMP: 3 }] },
  });
  expect(session.readPoints("0001", "TEMP").map((p) => p.values.TEMP)).toEqual([7, 3]);
  live[1]!.receive({ ...msg, SENSOR_ID: 20, UT64: 8100, TEMP: 0 });
  await tick(100);
  expect(session.read(board, "TEMP").pending).toBe(0);
  expect(session.readPoints("0001", "TEMP").map((p) => p.values.TEMP)).toEqual([7, 3]);
  await tick(2900);
  expect(session.readPoints("0001", "TEMP").at(-1)?.values.TEMP).toBe(0);
  session.dispose();
  expect(vi.getTimerCount()).toBe(0);
});

it("projects only requested metrics, shares snapshots and isolates settings and listeners", async () => {
  const { l } = await setup();
  session.selectBoard("0001");
  l.open();
  session.dispatch({ type: "period", periodMs: 300000 });
  const project = vi.spyOn(LiveStream.prototype, "project");
  const temp = vi.fn(),
    both = vi.fn(),
    ph = vi.fn();
  const stop = session.subscribeMetrics(["TEMP"], temp);
  for (const UT64 of [100, 200, 400])
    l.receive({
      BOARD_ID: "0001",
      propNames: ["TEMP", "PH", "ABS"],
      UT64,
      TEMP: UT64,
      PH: 7,
      415: 9,
    });
  await tick(100);
  expect(temp).toHaveBeenCalledTimes(1);
  expect(session.hasPoints("0001", "PH")).toBe(true);
  expect(session.hasPoints("0001", "EC")).toBe(false);
  expect(session.hasPoints("0002", "PH")).toBe(false);
  expect(project.mock.instances.map((s) => s instanceof LiveStream && s.property)).toEqual([
    "TEMP",
  ]);
  expect(session.wavelength("ABS", "415")?.value).toBe(9);
  const first = session.readPoints("0001", "TEMP");
  expect(first).toHaveLength(1);
  expect(session.readPoints("0001", "TEMP")).toBe(first);
  const detach = session.subscribeMetrics(["TEMP", "PH"], both);
  const drop = session.subscribeMetrics(["PH"], ph);
  const other = session.readPoints("0001", "PH");
  expect(other[0]!.values.PH).toBe(7);
  session.dispatch({ type: "units", units: { TEMP: "°F" } });
  expect(session.readPoints("0001", "PH")).toBe(other);
  expect(session.readPoints("0001", "TEMP")).not.toBe(first);
  expect(temp).toHaveBeenCalledTimes(2);
  expect(both).toHaveBeenCalledTimes(1);
  expect(ph).not.toHaveBeenCalled();
  stop();
  const change = (mode: string) =>
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: storageKey,
        newValue: JSON.stringify({ version: 1, properties: { TEMP: { mode } } }),
      }),
    );
  change("raw");
  expect(session.readPoints("0001", "TEMP")).toHaveLength(3);
  change("mean");
  expect(session.readPoints("0001", "TEMP")).toHaveLength(1);
  expect(session.readPoints("0001", "PH")).toBe(other);
  expect(temp).toHaveBeenCalledTimes(2);
  expect(both).toHaveBeenCalledTimes(3);
  expect(ph).not.toHaveBeenCalled();
  detach();
  drop();
  project.mockClear();
  l.receive({ BOARD_ID: "0001", propNames: ["TEMP", "PH"], UT64: 600, TEMP: 0, PH: 0 });
  await tick(100);
  expect(project).not.toHaveBeenCalled();
  expect(session.readPoints("0001", "PH").at(-1)!.values.PH).toBe(0);
  expect(both).toHaveBeenCalledTimes(3);
});

it("yields large recalculations, publishes a complete vector and cancels on selection", async () => {
  const { l } = await setup();
  session.selectBoard("0001");
  l.open();
  const changed = vi.fn();
  const stop = session.subscribeMetrics(["TEMP"], changed);
  for (let i = 0; i < 700; i++)
    l.receive({ BOARD_ID: "0001", UT64: i, propNames: ["TEMP"], TEMP: i });
  await tick(100);
  const before = session.readPoints("0001", "TEMP");
  expect(before).toHaveLength(700);
  let time = 0;
  const clock = vi.spyOn(performance, "now").mockImplementation(() => (time += 5));
  const listeners = changed.mock.calls.length;
  session.dispatch({ type: "replay" });
  expect(session.readPoints("0001", "TEMP")).toBe(before);
  expect(changed).toHaveBeenCalledTimes(listeners);
  await tick(30);
  expect(session.readPoints("0001", "TEMP")).toEqual(before);
  expect(changed).toHaveBeenCalledTimes(listeners + 1);
  session.dispatch({ type: "replay" });
  session.selectBoard("0002");
  await tick(50);
  expect(session.readPoints("0001", "TEMP")).toEqual([]);
  expect(session.readPoints("0002", "TEMP")).toEqual([]);
  expect(changed).toHaveBeenCalledTimes(listeners + 2);
  stop();
  clock.mockRestore();
});
it("updates per Board while snoozed, deduplicates across reconnect and accepts later repeats", async () => {
  const { c, l, live } = await setup();
  c.open();
  l.open();
  session.selectBoard("0001");
  const api = session.notifications;
  const send = (when: number, BOARD_ID = "0002") =>
    live.at(-1)!.receive({
      alert: {
        BOARD_ID,
        prop: "PH",
        valueType: "max",
        alertType: 12,
        when,
        value: 7,
        payload: { PH: 9 },
      },
    });
  send(1);
  send(2);
  send(3, "0001");
  expect(api.get().map((e) => e.timestamp)).toEqual([2, 3]);
  api.dismiss(api.get()[0]!, 1);
  send(4);
  expect(api.get()).toHaveLength(1);
  expect(session.hasAlert("0002", "PH")).toBe(true);
  api.dismiss(api.get()[0]!);
  l.disconnect();
  await tick(200);
  live.at(-1)!.open();
  send(3, "0001");
  expect(api.get()).toHaveLength(0);
  send(5, "0001");
  expect(api.get()).toHaveLength(1);
  await tick(60000);
  send(6);
  expect(api.get()).toHaveLength(2);
  api.dismiss(api.get()[1]!, 5);
  api.unsnooze("0002", "PH", "max");
  send(7);
  expect(api.get()[1]!.timestamp).toBe(7);
  session.dispose();
  expect(api.get()).toHaveLength(0);
});
