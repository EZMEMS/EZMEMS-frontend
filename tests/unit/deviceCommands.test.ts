import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { config } from "../../src/config";
import { onPrem } from "../../src/context/onPrem";
import {
  offsetLimits,
  openCommands,
  startPriming,
  priming,
  type Operation,
} from "../../src/svc/deviceCommands";
import { createSocketSession, type SocketSession } from "../../src/svc/socketSession";
import { mockSockets, type MockSocket } from "./mockSockets";
const id = "00ab";
const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const identify = { kind: "identify" } as const;
const clear = { kind: "clear", name: "TEMP" } as const;
let session: SocketSession, op: Operation, conn: MockSocket, live: MockSocket;
function report(sensor = 19, inserted = true) {
  conn.receive({
    boardInfo: [{ BOARD_ID: id, ts: Date.now(), SENSOR_CONNECTED: inserted, SENSOR_ID: sensor }],
  });
}
const calls = () =>
  vi
    .mocked(fetch)
    .mock.calls.map(([url, init]) => [
      new URL(String(url), location.href).pathname,
      JSON.parse(String(init?.body)),
    ]);
beforeEach(async () => {
  vi.useFakeTimers();
  const sockets = mockSockets();
  session = createSocketSession("synthetic", onPrem);
  await tick();
  conn = sockets.connectivity[0]!;
  live = sockets.live[0]!;
  conn.open();
  live.open();
  session.setMembers([id]);
  session.selectBoard(id);
  report();
  op = openCommands(session, onPrem, id)!;
  vi.mocked(fetch).mockImplementation(async () => Response.json({ data: { success: true } }));
});
afterEach(() => {
  op.close();
  session.dispose();
  vi.useRealTimers();
});
it("preserves actual property names, edited display units, reset and identification encoding", async () => {
  expect(offsetLimits("TEMP", "°F")).toMatchObject({ min: 32, max: 140, initial: 68 });
  expect(await op.send({ kind: "set", name: "TEMP", unit: "°F", value: "68.5" })).toBe("accepted");
  await op.send(clear);
  await op.send(identify);
  expect(calls()).toEqual([
    [
      "/api/telemetry/setZero",
      { boardId: id, userSetZero: JSON.stringify([{ name: "TEMP", value: "68.5" }]) },
    ],
    ["/api/telemetry/clearZero", { boardId: id, params: JSON.stringify([{ name: "TEMP" }]) }],
    ["/api/telemetry/c2dMsg", { boardId: "sn00AB", msg: expect.any(Number) }],
  ]);
  expect(vi.mocked(fetch).mock.calls.every(([, options]) => options?.method === "POST")).toBe(true);
});
it("blocks invalid offsets and unsupported operations before transport", async () => {
  for (const value of ["", " ", "bad", "0x10", Infinity, NaN, -1, 61]) {
    expect(await op.send({ kind: "set", name: "TEMP", unit: "°C", value })).toBe("blocked");
  }
  expect(await op.send({ kind: "set", name: "PRS", unit: "°C", value: 1 })).toBe("blocked");
  for (const name of ["T90", "ABS", "UV", "ACC"] as const)
    expect(await op.send({ kind: "clear", name })).toBe("blocked");
  expect(fetch).not.toHaveBeenCalled();
});
it("isolates optical writes and their timer at the execution boundary", async () => {
  const ntu = config.capabilities.variant === "ntu";
  expect(priming).toHaveLength(ntu ? 4 : 2);
  for (const name of ["T90IR", "T90VS", "TDBK", "TDIR", "TDVS", "TDUV"] as const)
    expect(await op.send({ kind: "clear", name })).toBe(ntu ? "accepted" : "blocked");
  vi.mocked(fetch).mockClear();
  const finished = vi.fn();
  startPriming(op, 3, vi.fn(), finished);
  await tick(60000);
  expect(fetch).toHaveBeenCalledTimes(ntu ? 6 : 0);
  expect(finished).toHaveBeenCalledWith(ntu ? "accepted" : "blocked");
  if (ntu)
    expect(calls()[0]).toEqual([
      "/api/telemetry/setZero",
      {
        boardId: id,
        userSetZero: JSON.stringify(
          ["T90IR", "T90VS", "TDIR", "TDVS", "TDUV"].map((name) => ({ name, value: 0 })),
        ),
      },
    ]);
  else expect(await op.send({ kind: "prime", step: 3 })).toBe("blocked");
});
it("submits once per scheduled interval and never retries a failed write", async () => {
  const done = vi.fn();
  startPriming(op, 0, vi.fn(), done);
  await tick(9999);
  expect(fetch).not.toHaveBeenCalled();
  await tick(1);
  expect(done).toHaveBeenCalledWith("accepted");
  expect(calls()).toEqual([
    [
      "/api/telemetry/setZero",
      { boardId: id, userSetZero: '[{"name":"PRS","value":0},{"name":"FLW","value":0}]' },
    ],
  ]);
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ data: { error: "failed" } }));
  startPriming(op, 1, vi.fn(), done);
  await tick(40000);
  expect(done).toHaveBeenLastCalledWith("rejected");
  expect(fetch).toHaveBeenCalledTimes(2);
});
it.each([
  "switch",
  "sensor",
  "remove",
  "directory",
  "live",
  "connectivity",
  "dispose",
  "close",
] as const)("invalidates pending authorization and delayed work on %s", async (reason) => {
  let resolve!: () => void;
  const delayed = openCommands(
    session,
    {
      ...onPrem,
      getAccessTokenSilently: () =>
        new Promise<string>((ok) => {
          resolve = () => ok("");
        }),
    },
    id,
  )!;
  const response = delayed.send(identify);
  startPriming(op, 1, vi.fn(), vi.fn());
  await tick(4500);
  switch (reason) {
    case "switch":
      session.selectBoard("other");
      session.selectBoard(id);
      break;
    case "sensor":
      report(20);
      report();
      break;
    case "remove":
      report(19, false);
      report();
      break;
    case "directory":
      session.setMembers([]);
      session.setMembers([id]);
      break;
    case "live":
      live.disconnect();
      break;
    case "connectivity":
      conn.disconnect();
      break;
    case "dispose":
      session.dispose();
      break;
    case "close":
      op.close();
      delayed.close();
      break;
  }
  resolve();
  expect(await response).toBe("blocked");
  await tick(10000);
  expect(await op.send(clear)).toBe("blocked");
  expect(fetch).not.toHaveBeenCalled();
});
it("rejects stale receipt at dispatch even before the expiry timer fires", async () => {
  vi.setSystemTime(Date.now() + 120001);
  expect(await op.send(identify)).toBe("blocked");
  expect(fetch).not.toHaveBeenCalled();
});
it("stops priming on a conflicting acknowledgement without replaying the write", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({ error: "failed", data: { success: true } }),
  );
  const done = vi.fn();
  startPriming(op, 1, vi.fn(), done);
  await tick(35000);
  expect(done).toHaveBeenCalledWith("uncertain");
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("blocks duplicate submission and reports timeout without retry", async () => {
  vi.mocked(fetch).mockImplementationOnce(
    (_, options) =>
      new Promise((_, reject) =>
        options?.signal?.addEventListener("abort", () => reject(new Error("timeout"))),
      ),
  );
  const first = op.send(clear);
  expect(await op.send(clear)).toBe("busy");
  await tick(15001);
  expect(await first).toBe("uncertain");
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("never mistakes cancellation after dispatch or an unknown reply for confirmation", async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ data: {} }))
    .mockResolvedValueOnce(Response.json({}, { status: 400 }))
    .mockResolvedValueOnce(Response.json({}, { status: 502 }));
  expect(await op.send(clear)).toBe("uncertain");
  expect(await op.send(clear)).toBe("rejected");
  expect(await op.send(clear)).toBe("uncertain");
  let respond!: (response: Response) => void;
  vi.mocked(fetch).mockImplementationOnce(
    () =>
      new Promise<Response>((resolve) => {
        respond = resolve;
      }),
  );
  const last = op.send(clear);
  await tick();
  expect(op.dispatched).toBe(true);
  op.close();
  expect(await last).toBe("uncertain");
  respond(Response.json({ data: true }));
  await tick();
  expect(fetch).toHaveBeenCalledTimes(4);
});

it("bounds authorization time and ignores a late resolution", async () => {
  let resolve!: () => void;
  const slow = openCommands(
    session,
    {
      ...onPrem,
      getAccessTokenSilently: () =>
        new Promise<string>((ok) => {
          resolve = () => ok("");
        }),
    },
    id,
  )!;
  const result = slow.send(clear);
  await tick(15001);
  expect(await result).toBe("blocked");
  resolve();
  await tick();
  expect(fetch).not.toHaveBeenCalled();
  slow.close();
});
it("completes pressure and flow only after all six confirmations", async () => {
  const finished = vi.fn();
  startPriming(op, 1, vi.fn(), finished);
  await tick(29999);
  expect(fetch).toHaveBeenCalledTimes(5);
  expect(finished).not.toHaveBeenCalled();
  await tick(1);
  expect(fetch).toHaveBeenCalledTimes(6);
  expect(finished).toHaveBeenCalledWith("accepted");
});
