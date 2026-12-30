import { config } from "../config";
import { failedResponse } from "./general";
import type { Auth } from "../context/AuthContext";
import { record, type Wire } from "../utils/telemetryRows";

export type Channel = "connectivity" | "live";
export type ChannelState =
  | { phase: "stopped" | "connecting" | "open" | "offline" | "denied" }
  | { phase: "retrying"; retryAt: number };

export interface RetryPolicy {
  baseMs: number;
  capMs: number;
  jitter: number;
  stableMs: number;
  connectMs: number;
}
export const socketRetry: RetryPolicy = {
  baseMs: 1000,
  capMs: 30000,
  jitter: 0.2,
  stableMs: 30000,
  connectMs: 15000,
};

interface Options<C extends Channel> {
  channel: C;
  sessionUUID: string;
  auth: Auth;
  onState: (state: ChannelState) => void;
  onMessage: (message: Wire) => void;
  retry?: RetryPolicy;
}

function isDenied(error: unknown) {
  return record(error) && (error.status === 401 || error.status === 403);
}

// Each attempt owns its handlers, token continuation and deadline. Only the current
// attempt can schedule a successor. No application messages are queued here.
export function createSocketChannel<C extends Channel>(options: Options<C>) {
  const policy = options.retry ?? socketRetry;
  let state: ChannelState = { phase: "stopped" };
  let socket: WebSocket | undefined;
  let generation = 0;
  let delay = policy.baseMs;
  let timer: number | undefined;
  let online = true;
  let credentials: AbortController | undefined;
  let deadline = 0;
  function change(next: ChannelState) {
    state = next;
    options.onState(next);
  }
  function release() {
    generation++;
    credentials?.abort();
    credentials = undefined;
    window.clearTimeout(timer);
    const old = socket;
    socket = undefined;
    if (old) {
      old.onopen = old.onmessage = old.onclose = old.onerror = null;
      if (old.readyState < 2) old.close();
    }
  }
  function fail(denied = false) {
    release();
    if (denied || !options.auth.isAuthenticated) return change({ phase: "denied" });
    if (!online) return change({ phase: "offline" });
    const wait = Math.round(delay * (1 - policy.jitter * Math.random()));
    delay = Math.min(policy.capMs, delay * 2);
    const id = generation;
    timer = window.setTimeout(() => {
      if (id === generation) connect();
    }, wait);
    change({ phase: "retrying", retryAt: Date.now() + wait });
  }
  async function open(id: number) {
    let token: string;
    try {
      credentials = new AbortController();
      token = await options.auth.getAccessTokenSilently(credentials.signal);
    } catch (error) {
      if (id === generation) fail(isDenied(error));
      return;
    }
    if (id !== generation) return;
    credentials = undefined;
    if (!options.auth.isAuthenticated || !token) return fail(true);
    const path = config.api[options.channel];
    try {
      socket = new WebSocket(
        `${config.connection.wsApi}/${path}/${encodeURIComponent(options.sessionUUID)}?token=${encodeURIComponent(token)}`,
      );
    } catch {
      fail();
      return;
    }
    const ws = socket;
    let errored = false;
    ws.onopen = () => {
      if (id !== generation || errored || state.phase !== "connecting") return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (id === generation) delay = policy.baseMs;
      }, policy.stableMs);
      change({ phase: "open" });
    };
    ws.onmessage = (event) => {
      if (id !== generation || errored || state.phase !== "open" || typeof event.data !== "string")
        return;
      let message: unknown;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (record(message) && !failedResponse(message)) options.onMessage(message);
    };
    ws.onerror = () => {
      if (id !== generation || errored) return;
      errored = true;
      // Browsers report an opaque error before close. Give close a chance to
      // supply a terminal code, but recover even if no close event follows.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (id === generation) fail();
      }, 0);
    };
    ws.onclose = (event) => {
      if (id !== generation) return;
      fail([1008, 4401, 4403].includes(event.code));
    };
  }
  function connect() {
    release();
    if (!options.auth.isAuthenticated) return change({ phase: "denied" });
    if (!online) return change({ phase: "offline" });
    const id = generation;
    deadline = Date.now() + policy.connectMs;
    timer = window.setTimeout(() => {
      if (id === generation) fail();
    }, policy.connectMs);
    change({ phase: "connecting" });
    if (id === generation) void open(id);
  }
  return {
    start(isOnline: boolean) {
      if (state.phase !== "stopped") return;
      online = isOnline;
      connect();
    },
    stop() {
      if (state.phase === "stopped") return;
      release();
      delay = policy.baseMs;
      change({ phase: "stopped" });
    },
    resume(isOnline: boolean) {
      online = isOnline;
      if (state.phase === "stopped" || state.phase === "denied") return;
      if (socket && socket.readyState >= 2) return fail();
      if (state.phase === "connecting" && Date.now() >= deadline && socket?.readyState !== 1)
        return fail();
      if (!online && state.phase === "retrying") {
        release();
        change({ phase: "offline" });
      } else if (
        online &&
        (state.phase === "offline" || (state.phase === "retrying" && Date.now() >= state.retryAt))
      )
        connect();
    },
    send(payload: C extends "connectivity" ? readonly [] : { boardId: string }) {
      if (state.phase !== "open" || !socket) return false;
      if (socket.readyState !== 1) {
        fail();
        return false;
      }
      try {
        socket.send(JSON.stringify(payload));
        return true;
      } catch {
        fail();
        return false;
      }
    },
  };
}
