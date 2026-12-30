import { boardId, record, type Wire } from "./telemetryRows";
import { convertMeasure } from "./formatTelemetry";
import { metricUnit, type Units } from "./registry";
import { isTelemetryProperty } from "./telemetryProperties";

export function alertEvent(wire: Wire) {
  const { BOARD_ID, prop, when, valueType, alertType, payload, value } = wire;
  if (!boardId(BOARD_ID) || typeof prop !== "string" || !prop.trim() || !record(payload)) return;
  const kind = typeof valueType === "string" ? valueType : "";
  const type = typeof alertType === "string" || typeof alertType === "number" ? alertType : kind;
  if (type === "") return;
  const timestamp =
    typeof when === "string" || typeof when === "number" ? new Date(when).getTime() : NaN;
  const key = JSON.stringify([BOARD_ID, prop, type, kind]);
  const reading = convertMeasure(payload[prop]);
  const limit = convertMeasure(value);
  return { key, board: BOARD_ID, prop, kind, timestamp, reading, limit };
}
export type Notice = NonNullable<ReturnType<typeof alertEvent>>;
export function displayAlert(event: Notice, units: Units) {
  const unit = isTelemetryProperty(event.prop) ? metricUnit(event.prop, units) : undefined;
  function format(n: number) {
    const converted = convertMeasure(n, unit);
    return Number.isFinite(converted)
      ? [converted, unit].filter((x) => x !== undefined).join(" ")
      : "—";
  }
  return { current: format(event.reading), threshold: format(event.limit) };
}
export function createNotifications(notify: () => void) {
  let active: Notice[] = [];
  const snoozed = new Map<string, { event: Notice; until: number }>();
  const recent = new Set<string>();
  return {
    get: () => active,
    accept(wire: Wire) {
      const event = alertEvent(wire);
      if (!event) return true; // Preserve minimal highlight-only frames.
      if (Number.isFinite(event.timestamp)) {
        const signature = JSON.stringify([event.key, event.timestamp, event.reading, event.limit]);
        if (recent.has(signature)) return false;
        recent.add(signature);
        if (recent.size > 256) recent.delete(recent.values().next().value!);
      }
      const now = Date.now();
      for (const [key, entry] of snoozed) if (entry.until <= now) snoozed.delete(key);
      if (!snoozed.has(event.key)) {
        const index = active.findIndex((n) => n.key === event.key);
        active = index === -1 ? [...active, event] : active.with(index, event);
      }
      return true;
    },
    dismiss(event: Notice, minutes = 0) {
      if (!active.includes(event)) return;
      if (minutes) snoozed.set(event.key, { event, until: Date.now() + minutes * 60000 });
      active = active.filter((n) => n !== event);
      notify();
    },
    unsnooze(board: string, prop: string, kind: string) {
      for (const [key, { event }] of snoozed)
        if (event.board === board && event.prop === prop && event.kind === kind)
          snoozed.delete(key);
    },
    clear() {
      active = [];
      recent.clear();
      snoozed.clear();
    },
  };
}
