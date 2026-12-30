import { generalSvc, ApiError, failedResponse } from "./general";
import { record } from "../utils/telemetryRows";

export type Limit = "min" | "max";
export interface Threshold {
  prop: string;
  valueType: Limit;
  name: string;
  unit: string;
  value: string;
  enabled: boolean;
}
function valid(value: unknown) {
  return (
    (typeof value === "number" || (typeof value === "string" && value.trim() !== "")) &&
    Number.isFinite(Number(value))
  );
}
function check(ok: unknown): asserts ok {
  if (!ok) throw new ApiError("invalid-response");
}
function conditions(data: unknown) {
  check(Array.isArray(data));
  const seen = new Set<string>();
  return data.map((row: unknown) => {
    check(
      record(row) &&
        typeof row.prop === "string" &&
        row.prop.trim() &&
        (row.valueType === "min" || row.valueType === "max"),
    );
    const { prop, valueType } = row;
    const key = JSON.stringify([prop, valueType]);
    check(!seen.has(key));
    seen.add(key);
    return { key, prop, valueType: valueType as Limit, wire: row };
  });
}
export function definitions(data: unknown) {
  const bases = conditions(data);
  const defaults = bases.map(({ prop, valueType, wire }): Threshold => {
    check(
      valid(wire.value) &&
        typeof wire.name === "string" &&
        Array.isArray(wire.units) &&
        typeof wire.units[0] === "string",
    );
    return {
      prop,
      valueType,
      name: wire.name,
      unit: wire.units[0],
      value: String(wire.value),
      enabled: false,
    };
  });
  return {
    merge(data: unknown) {
      check(record(data) && !failedResponse(data));
      const enabled = new Map(conditions(data.alerts).map((a) => [a.key, a.wire]));
      // Never silently drop a saved condition the definition set cannot represent.
      check([...enabled.keys()].every((k) => bases.some((b) => b.key === k)));
      return defaults.map((base, i) => {
        const saved = enabled.get(bases[i]!.key);
        if (!saved || saved.enabled === false) return { ...base };
        check(valid(saved.value));
        return { ...base, value: String(saved.value), enabled: true };
      });
    },
    payload(boardId: string, rows: Threshold[], copy: boolean) {
      check(rows.length === bases.length && rows.length > 0);
      const alerts = bases.map(({ wire, prop, valueType }, i) => {
        const row = rows[i]!;
        check(row.prop === prop && row.valueType === valueType && valid(row.value));
        return {
          ...wire,
          enabled: row.enabled,
          value: copy && !row.enabled ? "" : Number(row.value),
        };
      });
      return { boardId, psid: 2, alerts };
    },
  };
}
export type Definitions = ReturnType<typeof definitions>;
export async function loadDefinitions(token: string, signal: AbortSignal) {
  return definitions(await generalSvc.getSvc(token, "/api/admin/getAlertTypes", signal));
}
export async function readAlerts(
  defs: Definitions,
  boardId: string,
  token: string,
  signal: AbortSignal,
) {
  return defs.merge(
    await generalSvc.postSvc({ boardId }, token, "/api/admin/getBoardAlerts", signal),
  );
}
export async function saveAlerts(
  defs: Definitions,
  boardId: string,
  rows: Threshold[],
  copy: boolean,
  token: string,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const result: unknown = await generalSvc.postSvc(
    defs.payload(boardId, rows, copy),
    token,
    "/api/admin/saveBoardAlerts",
    signal,
  );
  check(
    result === true ||
      (record(result) &&
        !failedResponse(result) &&
        (result.success === true || result.ok === true)),
  );
}
