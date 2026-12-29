import { config } from "../config";
import type { OffsetLimits, PrimingStep } from "../config/types";
import type { Auth } from "../context/AuthContext";
import { convertMeasure } from "../utils/formatTelemetry";
import { paramByProperty, units } from "../utils/registry";
import { steps, type Unit } from "../utils/settings";
import type { Property } from "../utils/telemetryProperties";
import { record } from "../utils/telemetryRows";
import { ApiError, generalSvc } from "./general";
import type { SocketSession } from "./socketSession";

const limits: Partial<Record<Property, OffsetLimits>> = {
  TEMP: [0, 60, 20],
  PRS: [-200, 4000, 0],
  FLW: [0, 60, 0],
  EC: [0, 200, 1],
  PH: [2, 12, 6],
  ...config.capabilities.opticalOffsets,
};
export function offsetLimits(name: Property, unit: Unit) {
  if (!Object.hasOwn(limits, name) || name === "ACC" || name === "UV") return;
  const param = paramByProperty[name];
  if (param === "UV") return;
  const allowed: readonly string[] = units[param];
  if (!allowed.includes(unit)) return;
  const [min, max, initial] = limits[name]!;
  return {
    min: convertMeasure(min, unit),
    max: convertMeasure(max, unit),
    initial: convertMeasure(initial, unit),
    step: steps[unit],
  };
}
export const priming: readonly PrimingStep[] = [
  { title: "Insert Sensor", seconds: 10, every: 10, metrics: ["PRS", "FLW"] },
  { title: "Pressure and Flow priming", seconds: 30, every: 5, metrics: ["PRS", "FLW"] },
  ...config.capabilities.opticalPriming,
];
export type Command =
  | { kind: "identify" }
  | { kind: "prime"; step: number }
  | { kind: "set"; name: Property; unit: Unit; value: string | number }
  | { kind: "clear"; name: Property };
type Request = {
  path: `/api/telemetry/${"setZero" | "clearZero" | "c2dMsg"}`;
  body: Record<string, unknown>;
};
function request(boardId: string, command: Command): Request | undefined {
  if (command.kind === "identify") {
    const serial = boardId.startsWith("sn") ? boardId : "sn" + boardId.toUpperCase();
    return {
      path: "/api/telemetry/c2dMsg",
      body: { boardId: serial, msg: Math.floor(Math.random() * 1000) },
    };
  }
  if (command.kind === "clear") {
    if (!Object.hasOwn(limits, command.name)) return;
    return {
      path: "/api/telemetry/clearZero",
      body: { boardId, params: JSON.stringify([{ name: command.name }]) },
    };
  }
  let values;
  if (command.kind === "prime") {
    const step = priming[command.step];
    if (!step?.metrics.length || !step.metrics.every((name) => Object.hasOwn(limits, name))) return;
    values = step.metrics.map((name) => ({ name, value: limits[name]![2] }));
  } else {
    const { name, value, unit } = command;
    const bounds = offsetLimits(name, unit);
    if (
      !bounds ||
      !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(String(value)) ||
      !Number.isFinite(Number(value)) ||
      Number(value) < bounds.min ||
      Number(value) > bounds.max
    )
      return;
    values = [{ name, value }];
  }
  return { path: "/api/telemetry/setZero", body: { boardId, userSetZero: JSON.stringify(values) } };
}

export type Outcome = "accepted" | "rejected" | "uncertain" | "blocked" | "busy";
function outcome(response: unknown): Outcome {
  if (
    response === false ||
    (record(response) && (response.error || response.success === false || response.ok === false))
  )
    return "rejected";
  if (
    response === true ||
    (record(response) && (response.success === true || response.ok === true))
  )
    return "accepted";
  return "uncertain";
}

// The session revokes this signal even if the same board or sensor subsequently returns.
export function openCommands(session: SocketSession, auth: Auth, id: string) {
  let owner: AbortSignal | undefined;
  session.runCommand(id, (signal) => {
    owner = signal;
  });
  if (!owner) return;
  const close = new AbortController();
  const signal = AbortSignal.any([owner, close.signal]);
  const sensor = session.getBoards().get(id)?.wire.SENSOR_ID;
  function eligible() {
    return (
      !signal.aborted &&
      session.canCommand(id) &&
      session.getBoards().get(id)?.wire.SENSOR_ID === sensor
    );
  }
  let busy = false,
    sent = false;
  async function send(command: Command): Promise<Outcome> {
    if (!eligible()) return "blocked";
    if (busy) return "busy";
    const payload = request(id, command);
    if (!payload) return "blocked";
    busy = true;
    const deadline = new AbortController();
    const timer = window.setTimeout(() => deadline.abort(), 15000);
    const active = AbortSignal.any([signal, deadline.signal]);
    // Even an adapter that ignores AbortSignal cannot hold the workflow open.
    let interrupted!: () => void;
    const cancelled = new Promise<never>((_, reject) => {
      interrupted = () => reject(active.reason);
      active.addEventListener("abort", interrupted, { once: true });
    });
    try {
      const token = await Promise.race([auth.getAccessTokenSilently(active), cancelled]);
      if (!eligible() || active.aborted) return "blocked";
      sent = true;
      const response = await Promise.race([
        generalSvc.postSvc(payload.body, token, payload.path, active),
        cancelled,
      ]);
      return active.aborted || !eligible() ? "uncertain" : outcome(response);
    } catch (error) {
      if (!sent) return "blocked";
      return error instanceof ApiError &&
        error.kind === "http" &&
        error.status !== undefined &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408
        ? "rejected"
        : "uncertain";
    } finally {
      active.removeEventListener("abort", interrupted);
      window.clearTimeout(timer);
      sent = false;
      busy = false;
    }
  }
  return {
    id,
    signal,
    eligible,
    send,
    close: () => close.abort(),
    get dispatched() {
      return sent;
    },
  };
}
export type Operation = NonNullable<ReturnType<typeof openCommands>>;

// A scheduled write is part of the protocol. Never retry or overlap a write.
export function startPriming(
  operation: Operation,
  index: number,
  progress: (seconds: number) => void,
  finish: (result: Outcome) => void,
) {
  const step = priming[index];
  if (!step?.seconds || !operation.eligible()) {
    finish("blocked");
    return () => {};
  }
  const { seconds, every } = step;
  let elapsed = 0,
    stopped = false,
    waiting = false;
  function stop() {
    stopped = true;
    window.clearInterval(timer);
    operation.signal.removeEventListener("abort", stop);
  }
  function done(result: Outcome) {
    stop();
    finish(result);
  }
  async function tick() {
    if (stopped) return;
    if (!operation.eligible()) return done("blocked");
    if (waiting) return;
    elapsed++;
    progress(elapsed);
    if (elapsed % every === 0) {
      waiting = true;
      const result = await operation.send({ kind: "prime", step: index });
      waiting = false;
      if (stopped) return;
      if (result !== "accepted") return done(result);
    }
    if (elapsed === seconds) done("accepted");
  }
  const timer = window.setInterval(() => void tick(), 1000);
  operation.signal.addEventListener("abort", stop, { once: true });
  return stop;
}
