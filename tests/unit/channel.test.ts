import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { createSocketChannel } from "../../src/svc/socketChannel";
import { onPrem } from "../../src/context/onPrem";
import { mockSockets } from "./mockSockets";
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
function setup(getAccessTokenSilently = vi.fn(onPrem.getAccessTokenSilently)) {
  const { sockets, paths } = mockSockets();
  const onState = vi.fn(),
    onMessage = vi.fn();
  const channel = createSocketChannel({
    channel: "live",
    sessionUUID: "test/session",
    auth: { ...onPrem, getAccessTokenSilently },
    onState,
    onMessage,
  });
  channel.start(true);
  return { channel, sockets, paths, onState, onMessage, getAccessTokenSilently };
}
it("binds once, ignores stale events and schedules one jittered retry for error plus close", async () => {
  const { channel, sockets, paths, onMessage, getAccessTokenSilently } = setup();
  channel.start(true);
  await tick();
  expect(paths).toEqual(["/api/telemetry/live/test%2Fsession"]);
  const old = sockets[0]!;
  expect(old.handlers).toBe(4);
  old.open();
  const message = old.onmessage!,
    close = old.onclose!,
    error = old.onerror!,
    open = old.onopen!;
  error();
  error();
  old.disconnect();
  close({ code: 1006 });
  expect(old.handlers).toBe(0);
  expect(vi.getTimerCount()).toBe(1);
  await tick(899);
  expect(sockets).toHaveLength(1);
  await tick(1);
  expect(getAccessTokenSilently).toHaveBeenCalledTimes(2);
  sockets[1]!.open();
  open();
  error();
  close({ code: 1006 });
  message({ data: "{}" });
  expect(onMessage).not.toHaveBeenCalled();
  sockets[1]!.receive({ ok: true });
  expect(onMessage).toHaveBeenCalledWith({ ok: true });
  channel.stop();
  channel.stop();
  await tick(60000);
  expect(sockets).toHaveLength(2);
  expect(vi.getTimerCount()).toBe(0);
});
it("backs off through failed opens and flapping, caps retries and resets after stable open", async () => {
  const { channel, sockets } = setup();
  await tick();
  for (const wait of [900, 1800, 3600, 7200, 14400, 27000, 27000]) {
    const ws = sockets.at(-1)!;
    ws.open();
    await tick(200);
    ws.disconnect(1012);
    await tick(wait - 1);
    expect(sockets.at(-1)).toBe(ws);
    await tick(1);
    expect(sockets.at(-1)).not.toBe(ws);
  }
  const recovered = sockets.at(-1)!;
  recovered.open();
  await tick(30000);
  recovered.disconnect();
  await tick(900);
  expect(sockets.at(-1)).not.toBe(recovered);
  channel.stop();
});
it.each([1008, 4401, 4403])("stops on policy or authorization closure %i", async (code) => {
  const { channel, sockets, onState } = setup();
  await tick();
  sockets[0]!.onerror?.();
  sockets[0]!.disconnect(code);
  channel.resume(true);
  await tick(60000);
  expect(onState).toHaveBeenLastCalledWith({ phase: "denied" });
  expect(sockets).toHaveLength(1);
  expect(vi.getTimerCount()).toBe(0);
});
it("retries transient credential failure, stops on explicit auth denial", async () => {
  const { channel, sockets, onState } = setup(
    vi
      .fn(onPrem.getAccessTokenSilently)
      .mockRejectedValueOnce(Error())
      .mockRejectedValueOnce({ status: 403 }),
  );
  await tick(900);
  expect(onState).toHaveBeenLastCalledWith({ phase: "denied" });
  expect(sockets).toHaveLength(0);
  channel.stop();
});
it("times out a stalled handshake, recovers standalone errors and failed sends", async () => {
  const { channel, sockets } = setup();
  await tick(15900);
  expect(sockets[0]?.handlers).toBe(0);
  sockets[1]!.onerror?.();
  await tick(1800);
  sockets[2]!.open();
  sockets[2]!.send = () => {
    throw Error();
  };
  expect(channel.send({ boardId: "001" })).toBe(false);
  await tick(3600);
  expect(sockets).toHaveLength(4);
  channel.stop();
});
it("invalidates late credentials after shutdown and timed out attempts", async () => {
  let first!: (value: string) => void, second!: (value: string) => void;
  const { channel, sockets } = setup(
    vi
      .fn(onPrem.getAccessTokenSilently)
      .mockReturnValueOnce(
        new Promise<string>((resolve) => {
          first = resolve;
        }),
      )
      .mockReturnValueOnce(
        new Promise<string>((resolve) => {
          second = resolve;
        }),
      ),
  );
  await tick(15900);
  first(await onPrem.getAccessTokenSilently());
  await tick();
  channel.stop();
  second(await onPrem.getAccessTokenSilently());
  await tick(60000);
  expect(sockets).toHaveLength(0);
  expect(vi.getTimerCount()).toBe(0);
});
it("pauses retries offline and recovers a closed socket on wake without replacing a healthy one", async () => {
  const { channel, sockets } = setup();
  await tick();
  sockets[0]!.open();
  channel.resume(false);
  channel.resume(true);
  expect(sockets[0]!.readyState).toBe(1);
  sockets[0]!.close();
  channel.resume(true);
  channel.resume(false);
  await tick(30000);
  expect(sockets).toHaveLength(1);
  channel.resume(true);
  channel.resume(true);
  await tick();
  expect(sockets).toHaveLength(2);
  channel.stop();
});
it("recovers a constructor failure and an overdue handshake after sleep", async () => {
  const { channel, sockets, onState } = setup();
  const Working = WebSocket;
  vi.stubGlobal(
    "WebSocket",
    class {
      constructor() {
        throw Error();
      }
    },
  );
  await tick();
  expect(onState).toHaveBeenLastCalledWith({ phase: "retrying", retryAt: Date.now() + 900 });
  vi.stubGlobal("WebSocket", Working);
  await tick(900);
  vi.setSystemTime(Date.now() + 600000);
  channel.resume(true);
  expect(sockets[0]!.handlers).toBe(0);
  await tick(1800);
  expect(sockets).toHaveLength(2);
  sockets[1]!.open();
  expect(onState).toHaveBeenLastCalledWith({ phase: "open" });
  channel.stop();
});
