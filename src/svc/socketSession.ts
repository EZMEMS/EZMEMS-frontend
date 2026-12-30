import { createNotifications } from "../utils/notifications";
import { isTelemetryProperty, type Property } from "../utils/telemetryProperties";
import type { Point } from "../utils/formatTelemetry";
import { config } from "../config";
import type { Auth } from "../context/AuthContext";
import { averagingPreferences } from "../utils/averaging";
import { connectivityRows, validSensor } from "../utils/connectivity";
import {
  boardId,
  epochMs,
  futureDeviceTime,
  record,
  type Wire,
  type Timed,
} from "../utils/telemetryRows";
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
  recovery: number;
  requestedBoard: string | null;
  // The protocol has no acknowledgment. This records a successful local send.
  sentBoardId: string | null;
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
type ConsumerAction = Exclude<Action, { type: "live" | "select" }>;
export type SocketSession = ReturnType<typeof createSocketSession>;

export function createSocketSession(
  sessionUUID: string,
  auth: Auth,
  retry: RetryPolicy = socketRetry,
  { pollMs, offlineMs }: Pick<typeof config.connection, "pollMs" | "offlineMs"> = config.connection,
) {
  // Latest real samples for device details, independent of history and chart aggregation.
  const latest = new Map<Property, Timed>();
  let lastDeviceTime: number | undefined;
  function clearDetails() {
    latest.clear();
    lastDeviceTime = undefined;
  }
  let sensorId: number | undefined;
  function acceptsLiveSource(wire: Wire) {
    const id = validSensor(wire.SENSOR_ID);
    return id === undefined || sensorId === undefined || id === sensorId;
  }
  const preferences = averagingPreferences(window, () => {
    const previous = telemetry.state;
    dispatch({ type: "tick" }, true);
    if (previous === telemetry.state) notify();
  });
  const telemetry = createTelemetryStore({
    periodMs: config.api.initialPeriodMs,
    preferences,
  });
  const listeners = new Set<() => void>();
  const metrics = new Map<Property, { points: Point[]; listeners: Set<() => void> }>();
  function snapshot(property: Property) {
    return telemetry.readPoints(telemetry.state.selection?.boardId ?? "", property);
  }
  function subscribeMetrics(properties: readonly Property[], listener: () => void) {
    const callback = () => listener();
    for (const p of properties) {
      let entry = metrics.get(p);
      if (!entry) metrics.set(p, (entry = { points: snapshot(p), listeners: new Set() }));
      entry.listeners.add(callback);
    }
    return () => {
      for (const p of properties) {
        const entry = metrics.get(p);
        if (entry?.listeners.delete(callback) && !entry.listeners.size) metrics.delete(p);
      }
    };
  }
  let published = telemetry.state;
  const notifications = createNotifications(notify);
  const highlights = new Map<string, number>();
  function highlightKey(id: string, prop: string) {
    return JSON.stringify([id, prop]);
  }
  function highlight(alert: Wire) {
    if (!boardId(alert.BOARD_ID) || typeof alert.prop !== "string") return;
    const key = highlightKey(alert.BOARD_ID, alert.prop);
    window.clearTimeout(highlights.get(key));
    const timer = window.setTimeout(() => {
      if (highlights.get(key) !== timer) return;
      highlights.delete(key);
      notify();
    }, config.alertHighlightMs);
    highlights.set(key, timer);
    notify();
  }
  let recovering = false;
  let connections: Connections = {
    recovery: 0,
    live: { phase: "stopped" },
    connectivity: { phase: "stopped" },
    requestedBoard: null,
    sentBoardId: null,
  };
  let boards: Boards = new Map();
  const lastKnown = new Map<string, BoardInfo>();
  let members = new Set<string>();
  let pending: AbortController | undefined;
  function canCommand(id: string) {
    const row = boards.get(id);
    return (
      !disposed &&
      connections.requestedBoard === id &&
      connections.sentBoardId === id &&
      members.has(id) &&
      connections.connectivity.phase === "open" &&
      connections.live.phase === "open" &&
      row?.fresh === true &&
      epochMs(row.receivedAt) &&
      navigator.onLine &&
      !pollOverdue() &&
      Math.abs(Date.now() - row.receivedAt) < offlineMs &&
      row.sensorConnected === true &&
      validSensor(row.wire.SENSOR_ID) !== undefined &&
      auth.isAuthenticated &&
      auth.can("device-command")
    );
  }
  function cancelCommands() {
    const previous = pending;
    pending = undefined;
    previous?.abort();
  }
  let poll: number | undefined;
  let expiry: number | undefined;
  let disposed = false;

  let continuation: number | undefined;
  function cancelReplay() {
    window.clearTimeout(continuation);
    continuation = undefined;
  }
  function prepare() {
    cancelReplay();
    const generation = telemetry.state.generation;
    function* requested() {
      for (const [p, entry] of metrics) {
        for (const part of telemetry.prepare(p)) {
          if (metrics.get(p) !== entry) break;
          yield part;
        }
      }
    }
    const work = requested();
    function resumeWork() {
      continuation = undefined;
      if (disposed || generation !== telemetry.state.generation) return;
      const deadline = performance.now() + 4;
      do {
        if (work.next().done) {
          notify();
          return;
        }
      } while (performance.now() < deadline);
      continuation = window.setTimeout(resumeWork, 0);
    }
    resumeWork();
  }
  function notify() {
    if (pending && (!connections.requestedBoard || !canCommand(connections.requestedBoard)))
      cancelCommands();
    if (continuation === undefined && published !== telemetry.state) {
      published = telemetry.state;
      const dirty = new Set<() => void>();
      for (const [p, entry] of metrics) {
        const next = snapshot(p);
        if (next === entry.points) continue;
        entry.points = next;
        for (const listener of entry.listeners) dirty.add(listener);
      }
      for (const listener of dirty) listener();
    }
    for (const listener of listeners) listener();
  }
  let publication: number | undefined;
  function schedulePublication() {
    cancelReplay();
    window.clearInterval(publication);
    const { selection, mode, generation } = telemetry.state;
    if (selection && mode === "live" && !disposed)
      publication = window.setInterval(() => {
        if (!disposed && generation === telemetry.state.generation) dispatch({ type: "tick" });
      }, 100);
  }
  function dispatch(action: Action, recalculate = false) {
    const previous = telemetry.state;
    if (telemetry.dispatch(action) !== previous) {
      if (telemetry.state.generation !== previous.generation) schedulePublication();
      if (action.type === "units") cancelReplay();
      if (recalculate || action.type === "period" || action.type === "replay") prepare();
      else notify();
    }
  }

  function updateBoards(message: Wire) {
    if (!Array.isArray(message.boardInfo)) return;
    const now = Date.now();
    const incoming = connectivityRows(message, now, offlineMs);
    if (message.boardInfo.length && !incoming.length) return;
    const rows: BoardInfo[] = [];
    for (const row of incoming) {
      const previous = lastKnown.get(row.boardId);
      const current = boards.get(row.boardId);
      if (
        previous &&
        epochMs(previous.receivedAt) &&
        previous.receivedAt < now + offlineMs &&
        epochMs(row.receivedAt) &&
        row.receivedAt < previous.receivedAt
      ) {
        // A returning ID is discoverable even when its report predates the last known one.
        rows.push(current ?? { ...previous, fresh: false });
        continue;
      }
      if (epochMs(row.receivedAt) && row.receivedAt < now + offlineMs)
        lastKnown.set(row.boardId, row);
      if (
        connections.requestedBoard === row.boardId &&
        current?.wire.SENSOR_ID !== row.wire.SENSOR_ID
      )
        cancelCommands();
      rows.push(current && sameBoard(current, row) ? current : row);
    }
    if (boards.size === rows.length && rows.every((row) => boards.get(row.boardId) === row)) return;
    boards = new Map(rows.map((row) => [row.boardId, row]));
    for (const id of lastKnown.keys()) {
      if (!boards.has(id) && !members.has(id) && connections.requestedBoard !== id)
        lastKnown.delete(id);
    }
    const selected = connections.requestedBoard;
    const report = selected ? boards.get(selected) : undefined;
    if (!report?.fresh || !report.sensorConnected) clearDetails();
    const nextSensor = selected ? validSensor(boards.get(selected)?.wire.SENSOR_ID) : undefined;
    if (nextSensor !== undefined) {
      const replaced = sensorId !== undefined && sensorId !== nextSensor;
      sensorId = nextSensor;
      if (replaced) {
        clearDetails();
        cancelCommands();
        telemetry.dispatch({ type: "reset" });
        schedulePublication();
        // Only an open transport can have a previous subscription. Preserve
        // a terminal denial or a retry already owned by the channel.
        recovering = false;
        if (connections.live.phase === "open") {
          live.stop();
          live.start(navigator.onLine);
        }
      }
    }
    scheduleExpiry(now);
    notify();
  }
  function scheduleExpiry(now: number) {
    window.clearTimeout(expiry);
    let next = Infinity;
    for (const row of boards.values()) {
      if (row.fresh && epochMs(row.receivedAt)) next = Math.min(next, row.receivedAt + offlineMs);
    }
    if (next !== Infinity)
      expiry = window.setTimeout(expire, Math.min(2147483647, Math.max(1, next - now)));
  }
  function expire() {
    if (disposed) return;
    const now = Date.now();
    let changed: Map<string, BoardInfo> | undefined;
    for (const [id, row] of boards) {
      if (row.fresh && epochMs(row.receivedAt) && Math.abs(now - row.receivedAt) >= offlineMs) {
        if (id === connections.requestedBoard) clearDetails();
        changed ??= new Map(boards);
        changed.set(id, { ...row, fresh: false });
      }
    }
    if (changed) boards = changed;
    scheduleExpiry(now);
    if (changed) notify();
  }

  // A suspended browser can wake with both sockets still reporting OPEN.
  // Rebind only after missing a whole freshness window and at least two polls.
  let lastPoll: number | undefined;
  function pollOverdue() {
    return (
      lastPoll !== undefined && Math.abs(Date.now() - lastPoll) >= Math.max(offlineMs, 2 * pollMs)
    );
  }
  function recoverSuspension() {
    if (!pollOverdue()) return false;
    expire();
    connectivity.stop();
    if (connections.live.phase === "open") {
      live.stop();
      live.start(navigator.onLine);
    }
    connectivity.start(navigator.onLine);
    return true;
  }
  function restorePolling() {
    window.clearInterval(poll);
    lastPoll = undefined;
    if (connections.connectivity.phase !== "open") return;
    if (connectivity.send([])) {
      lastPoll = Date.now();
      poll = window.setInterval(() => {
        if (!recoverSuspension() && connectivity.send([])) lastPoll = Date.now();
      }, pollMs);
    }
  }
  const connectivity = createSocketChannel({
    sessionUUID,
    auth,
    retry,
    channel: "connectivity",
    onMessage: updateBoards,
    onState(state) {
      if (state.phase !== "open") clearDetails();
      connections = { ...connections, connectivity: state };
      restorePolling();
      notify();
    },
  });

  function subscribeBoard() {
    const id = connections.requestedBoard;
    if (id && id !== connections.sentBoardId && live.send({ boardId: id })) {
      connections = {
        ...connections,
        sentBoardId: id,
        recovery: connections.recovery + Number(recovering),
      };
      recovering = false;
    }
  }
  const live = createSocketChannel({
    sessionUUID,
    auth,
    retry,
    channel: "live",
    onState(state) {
      if (connections.sentBoardId !== null) {
        recovering = true;
        telemetry.dispatch({ type: "flush" });
      }
      if (state.phase !== "open") clearDetails();
      connections = { ...connections, live: state, sentBoardId: null };
      if (state.phase === "open") subscribeBoard();
      notify();
    },
    onMessage(wire) {
      if (wire.propNames) {
        if (connections.sentBoardId !== null && wire.BOARD_ID === connections.sentBoardId) {
          if (!acceptsLiveSource(wire)) return;
          sensorId ??= validSensor(wire.SENSOR_ID);
          const report = boards.get(connections.sentBoardId);
          if (
            report?.fresh &&
            report.sensorConnected &&
            connections.connectivity.phase === "open" &&
            epochMs(wire.UT64) &&
            !futureDeviceTime(wire.UT64, Date.now(), telemetry.state.periodMs) &&
            Array.isArray(wire.propNames)
          ) {
            const previous = lastDeviceTime;
            let observed = false;
            let changed = false;
            for (const name of wire.propNames) {
              if (!isTelemetryProperty(name)) continue;
              observed = true;
              const prior = latest.get(name)?.deviceTime;
              if (epochMs(prior) && wire.UT64 <= prior) continue;
              latest.set(name, {
                property: name,
                wire,
                boardId: connections.sentBoardId,
                deviceTime: wire.UT64,
                receivedAt: wire.ts,
              });
              if (name === "ACC") changed = true;
            }
            if (!observed) return;
            lastDeviceTime = Math.max(previous ?? -Infinity, wire.UT64);
            if (
              changed ||
              previous === undefined ||
              Math.floor(previous / 1000) !== Math.floor(lastDeviceTime / 1000)
            )
              notify();
          }
          dispatch({ type: "live", wire, generation: telemetry.state.generation });
        }
      } else if (record(wire.alert) && wire.alert.prop) {
        if (!notifications.accept(wire.alert)) return;
        highlight(wire.alert);
      }
    },
  });
  function selectBoard(id: string | null) {
    if (disposed || connections.requestedBoard === id || (id !== null && !boardId(id))) return;
    recovering = false;
    clearDetails();
    const wasSubscribed = connections.sentBoardId !== null;
    cancelCommands();
    connections = { ...connections, requestedBoard: id, sentBoardId: null };
    telemetry.dispatch({ type: "select", selection: id === null ? null : { boardId: id } });
    sensorId = id ? validSensor(boards.get(id)?.wire.SENSOR_ID) : undefined;
    schedulePublication();
    if (id === null && wasSubscribed) {
      // No unsubscribe frame is defined. End the subscription and restore the alert channel.
      live.stop();
      live.start(navigator.onLine);
    } else subscribeBoard();
    notify();
  }

  function resume() {
    if (disposed) return;
    if (!navigator.onLine) cancelCommands();
    if (!recoverSuspension()) expire();
    dispatch({ type: "tick" });
    connectivity.resume(navigator.onLine);
    live.resume(navigator.onLine);
    notify();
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
    latestSample: (id: string, property: Property) =>
      connections.requestedBoard === id ? latest.get(property) : undefined,
    sensorTime: (id: string) => (connections.requestedBoard === id ? lastDeviceTime : undefined),
    lastReport: (id: string) => lastKnown.get(id)?.wire,
    // Directory membership gates commands only. Discovery always uses the full snapshot.
    setMembers(ids: readonly string[]) {
      if (disposed) return;
      const next = new Set(ids.filter(boardId));
      if (next.size === members.size && [...next].every((id) => members.has(id))) return;
      members = next;
      notify();
    },
    subscribeMetrics,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    notifications,
    hasAlert: (id: string, prop: string) => highlights.has(highlightKey(id, prop)),
    getConnections: (): Readonly<Connections> => connections,
    getBoards: () => boards,
    getTelemetry: () => telemetry.state,
    read: telemetry.read,
    coverage: telemetry.coverage,
    hasPoints: telemetry.hasPoints,
    diagnostics: telemetry.diagnostics,
    wavelength: telemetry.wavelength,
    readPoints(id: string, p: Property) {
      if (continuation !== undefined && telemetry.state.selection?.boardId === id) {
        const prior = metrics.get(p);
        if (prior) return prior.points;
      }
      return telemetry.readPoints(id, p);
    },
    dispatch(action: ConsumerAction) {
      if (!disposed) dispatch(action);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelReplay();
      cancelCommands();
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", resume);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", visibility);
      window.clearInterval(publication);
      telemetry.dispatch({ type: "select", selection: null });
      window.clearTimeout(expiry);
      listeners.clear();
      metrics.clear();
      notifications.clear();
      for (const timer of highlights.values()) window.clearTimeout(timer);
      highlights.clear();
      members.clear();
      connections = { ...connections, requestedBoard: null };
      connectivity.stop();
      live.stop();
      preferences.dispose();
    },
  };
}
