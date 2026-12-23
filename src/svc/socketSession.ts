import { config } from "../config";
import type { Auth } from "../context/AuthContext";
import { averagingPreferences } from "../utils/averaging";
import { connectivityRows, freshnessMs } from "../utils/connectivity";
import { boardId, epochMs, record, type Wire } from "../utils/telemetryRows";
import { createTelemetryStore, type Action } from "../utils/telemetryState";
import {
  createSocketChannel,
  type ChannelState,
  type RetryPolicy,
  socketRetry,
} from "./socketChannel";

export interface Connections {
  connectivity: ChannelState;
  live: ChannelState;
  requestedBoard: string | null;
  // The protocol has no acknowledgment. This records a successful local send.
  subscribedBoard: string | null;
}

export type BoardInfo = ReturnType<typeof connectivityRows>[number];
type Boards = ReadonlyMap<string, BoardInfo>;
function sameBoard(a: BoardInfo | undefined, b: BoardInfo) {
  if (!a || a.fresh !== b.fresh) return false;
  const keys = Object.keys(a.wire);
  return (
    keys.length === Object.keys(b.wire).length &&
    keys.every((key) => Object.hasOwn(b.wire, key) && a.wire[key] === b.wire[key])
  );
}
type AlertListener = (alert: Wire) => void;
type ConsumerAction = Exclude<Action, { type: "live" | "select" }>;
export type SocketSession = ReturnType<typeof createSocketSession>;

export function createSocketSession(
  sessionUUID: string,
  auth: Auth,
  retry: RetryPolicy = socketRetry,
) {
  const preferences = averagingPreferences();
  const telemetry = createTelemetryStore({
    periodMs: config.api.initialPeriodMs,
    preferences,
    retentionScope: "board",
  });
  const listeners = new Set<() => void>();
  const highlights = new Map<string, number>();
  function highlightKey(id: string, prop: string) {
    return JSON.stringify([id, prop]);
  }
  function highlight(alert: Wire) {
    if (!boardId(alert.BOARD_ID) || typeof alert.prop !== "string") return;
    const key = highlightKey(alert.BOARD_ID, alert.prop);
    window.clearTimeout(highlights.get(key));
    highlights.set(
      key,
      window.setTimeout(() => {
        highlights.delete(key);
        notify();
      }, 15000),
    );
    notify();
  }
  const alertListeners = new Set<AlertListener>();
  let connections: Connections = {
    live: { phase: "stopped" },
    connectivity: { phase: "stopped" },
    requestedBoard: null,
    subscribedBoard: null,
  };
  let boards: Boards = new Map();
  const lastKnown = new Map<string, BoardInfo>();
  const listed = new Set<string>();
  let pending: AbortController | undefined;
  function canCommand(id: string) {
    const row = boards.get(id);
    return (
      !disposed &&
      connections.requestedBoard === id &&
      ids.includes(id) &&
      connections.connectivity.phase === "open" &&
      connections.live.phase === "open" &&
      row?.fresh === true &&
      epochMs(row.serverReceivedTimestamp) &&
      Date.now() - row.serverReceivedTimestamp < freshnessMs &&
      row.sensorConnected === true &&
      typeof row.wire.SENSOR_ID === "number" &&
      Number.isSafeInteger(row.wire.SENSOR_ID) &&
      row.wire.SENSOR_ID > 0 &&
      row.wire.SENSOR_ID !== 0xffffffff &&
      auth.isAuthenticated &&
      auth.can("device-command")
    );
  }
  function cancelCommands() {
    const previous = pending;
    pending = undefined;
    previous?.abort();
  }
  let ids: string[] = [];
  let poll: number | undefined;
  let expiry: number | undefined;
  let disposed = false;

  function notify() {
    if (pending && (!connections.requestedBoard || !canCommand(connections.requestedBoard)))
      cancelCommands();
    for (const listener of listeners) listener();
  }
  function dispatch(action: Action) {
    const previous = telemetry.state;
    if (telemetry.dispatch(action) !== previous) notify();
  }

  function updateBoards(message: Wire) {
    if (!Array.isArray(message.boardInfo)) return;
    const now = Date.now();
    const incoming = connectivityRows(message, now);
    if (message.boardInfo.length && !incoming.length) return;
    const rows: BoardInfo[] = [];
    for (const row of incoming) {
      const previous = lastKnown.get(row.boardId);
      const current = boards.get(row.boardId);
      if (
        previous &&
        epochMs(previous.serverReceivedTimestamp) &&
        epochMs(row.serverReceivedTimestamp) &&
        row.serverReceivedTimestamp < previous.serverReceivedTimestamp
      ) {
        if (current) rows.push(current);
        continue;
      }
      if (epochMs(row.serverReceivedTimestamp)) lastKnown.set(row.boardId, row);
      if (
        connections.requestedBoard === row.boardId &&
        current?.wire.SENSOR_ID !== row.wire.SENSOR_ID
      )
        cancelCommands();
      rows.push(current && sameBoard(current, row) ? current : row);
    }
    if (boards.size === rows.length && rows.every((row) => boards.get(row.boardId) === row)) return;
    boards = new Map(rows.map((row) => [row.boardId, row]));
    scheduleExpiry(now);
    notify();
  }
  function scheduleExpiry(now: number) {
    window.clearTimeout(expiry);
    let next = Infinity;
    for (const row of boards.values()) {
      if (row.fresh && epochMs(row.serverReceivedTimestamp))
        next = Math.min(next, row.serverReceivedTimestamp + freshnessMs);
    }
    if (next !== Infinity)
      expiry = window.setTimeout(expire, Math.min(2147483647, Math.max(1, next - now)));
  }
  function expire() {
    if (disposed) return;
    const now = Date.now();
    let changed: Map<string, BoardInfo> | undefined;
    for (const [id, row] of boards) {
      if (
        row.fresh &&
        epochMs(row.serverReceivedTimestamp) &&
        now - row.serverReceivedTimestamp >= freshnessMs
      ) {
        changed ??= new Map(boards);
        changed.set(id, { ...row, fresh: false });
      }
    }
    if (changed) boards = changed;
    scheduleExpiry(now);
    if (changed) notify();
  }

  function restorePolling() {
    window.clearInterval(poll);
    if (connections.connectivity.phase !== "open" || !ids.length) return;
    if (connectivity.send(ids))
      poll = window.setInterval(() => connectivity.send(ids), config.api.pollingMs);
  }
  const connectivity = createSocketChannel({
    sessionUUID,
    auth,
    retry,
    channel: "connectivity",
    onMessage: updateBoards,
    onState(state) {
      connections = { ...connections, connectivity: state };
      restorePolling();
      notify();
    },
  });

  function subscribeBoard() {
    const id = connections.requestedBoard;
    if (id && id !== connections.subscribedBoard && live.send({ boardId: id })) {
      connections = { ...connections, subscribedBoard: id };
    }
  }
  const live = createSocketChannel({
    sessionUUID,
    auth,
    retry,
    channel: "live",
    onState(state) {
      if (connections.subscribedBoard !== null) telemetry.dispatch({ type: "resetPending" });
      connections = { ...connections, live: state, subscribedBoard: null };
      if (state.phase === "open") subscribeBoard();
      notify();
    },
    onMessage(wire) {
      if (wire.propNames) {
        if (connections.subscribedBoard !== null && wire.BOARD_ID === connections.subscribedBoard)
          dispatch({ type: "live", wire, generation: telemetry.state.generation });
      } else if (record(wire.alert) && wire.alert.prop) {
        highlight(wire.alert);
        for (const listener of alertListeners) listener(wire.alert);
      }
    },
  });
  function selectBoard(id: string | null) {
    if (disposed || connections.requestedBoard === id || (id !== null && !boardId(id))) return;
    const wasSubscribed = connections.subscribedBoard !== null;
    cancelCommands();
    connections = { ...connections, requestedBoard: id, subscribedBoard: null };
    telemetry.dispatch({ type: "select", selection: id === null ? null : { boardId: id } });
    if (id === null && wasSubscribed) {
      // No unsubscribe frame is defined. End the subscription and restore the alert channel.
      live.stop();
      live.start(navigator.onLine);
    } else subscribeBoard();
    notify();
  }

  function resume() {
    if (disposed) return;
    expire();
    connectivity.resume(navigator.onLine);
    live.resume(navigator.onLine);
  }
  function visibility() {
    if (!document.hidden) resume();
  }
  window.addEventListener("online", resume);
  window.addEventListener("offline", resume);
  window.addEventListener("pageshow", resume);
  document.addEventListener("visibilitychange", visibility);
  connectivity.start(navigator.onLine);
  live.start(navigator.onLine);

  function runCommand(id: string, action: (signal: AbortSignal) => void) {
    if (!canCommand(id)) return false;
    pending ??= new AbortController();
    action(pending.signal);
    return true;
  }
  return {
    selectBoard,
    canCommand,
    runCommand,
    // Delayed controls must dispatch through this guard again at execution time.
    scheduleCommand(id: string, delay: number, action: (signal: AbortSignal) => void) {
      return runCommand(id, (signal) => {
        const cancel = () => window.clearTimeout(timer);
        const timer = window.setTimeout(() => {
          signal.removeEventListener("abort", cancel);
          if (!signal.aborted) runCommand(id, action);
        }, delay);
        signal.addEventListener("abort", cancel, { once: true });
      });
    },
    lastReport: (id: string) => lastKnown.get(id)?.wire,
    // An authoritative removal supersedes socket discovery for this session.
    rememberListedBoards(stations: readonly { id: string }[]) {
      for (const station of stations) listed.add(station.id);
    },
    wasListed: (id: string) => listed.has(id),
    setPollingBoards(next: readonly string[]) {
      if (disposed) return;
      const valid = next.filter(boardId);
      if (valid.length === ids.length && valid.every((id, i) => id === ids[i])) return;
      ids = valid;
      if (pending && connections.requestedBoard && !canCommand(connections.requestedBoard))
        cancelCommands();
      restorePolling();
      notify();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    hasAlert: (id: string, prop: string) => highlights.has(highlightKey(id, prop)),
    onAlert(listener: AlertListener) {
      alertListeners.add(listener);
      return () => {
        alertListeners.delete(listener);
      };
    },
    getConnections: (): Readonly<Connections> => connections,
    getBoards: () => boards,
    getTelemetry: () => telemetry.state,
    read: telemetry.read,
    getRules: () => preferences.rules,
    readPoints: telemetry.readPoints,
    dispatch(action: ConsumerAction) {
      if (!disposed) dispatch(action);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelCommands();
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", resume);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", visibility);
      window.clearTimeout(expiry);
      listeners.clear();
      alertListeners.clear();
      for (const timer of highlights.values()) window.clearTimeout(timer);
      highlights.clear();
      ids = [];
      connections = { ...connections, requestedBoard: null };
      connectivity.stop();
      live.stop();
      preferences.dispose();
    },
  };
}
