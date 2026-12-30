import { it, expect, vi } from "vitest";
import { definitions, saveAlerts } from "../../src/svc/alerts";
import { alertEvent, displayAlert } from "../../src/utils/notifications";
import { loadProfile } from "../../cfg/profile";
const base = {
  id: 12,
  psid: 45,
  name: "Flow",
  prop: "FLW",
  units: ["L/min"],
  valueType: "min",
  value: 3,
};
const defs = definitions([base, { ...base, id: 13, valueType: "max", value: 9 }]);
it.each([{}, null, { success: true, ok: false }, { errors: ["failed"], ok: true }])(
  "requires a positive alarm acknowledgement %j",
  async (data) => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ data }));
    await expect(
      saveAlerts(defs, "b", defs.merge({ alerts: [] }), true, "", new AbortController().signal),
    ).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);
it("keeps wire fields isolated and preserves disabled copy fallback, zero and precision", async () => {
  const rows = defs.merge({ alerts: [{ prop: "FLW", valueType: "min", value: 0, psid: 1 }] });
  expect(rows[0]).not.toHaveProperty("psid");
  expect(defs.payload("a", rows, true)).toEqual({
    boardId: "a",
    psid: 2,
    alerts: [
      { ...base, value: 0, enabled: true },
      { ...base, id: 13, valueType: "max", value: "", enabled: false },
    ],
  });
  rows[0]!.value = "-0.0123456789";
  const args = defs.payload("b", rows, false);
  expect(args.alerts.map((x) => x.value)).toEqual([-0.0123456789, 9]);
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ data: { error: true } }));
  await expect(
    saveAlerts(defs, "b", rows, false, "", new AbortController().signal),
  ).rejects.toThrow();
  rows[0]!.value = "";
  expect(() => defs.payload("a", rows, false)).toThrow();
  expect(() => definitions([base, base])).toThrow();
  expect(() => defs.merge({ alerts: [{ prop: "FLW", valueType: "max", value: null }] })).toThrow();
  expect(() => defs.merge({ alerts: [{ prop: "unknown", valueType: "max", value: 1 }] })).toThrow();
});
it.each([
  ["EC", "µS/cm"],
  ["FLW", "mL/min"],
] as const)("converts %s events once without changing wire values", (prop, unit) => {
  const wire = {
    BOARD_ID: "b",
    prop,
    valueType: "min",
    when: 0,
    value: -0.25,
    payload: { [prop]: 0 },
  };
  const event = alertEvent(wire)!;
  expect(event.timestamp).toBe(0);
  expect(displayAlert(event, { EC: "µS/cm", FLW: "mL/min" })).toEqual({
    current: "0 " + unit,
    threshold: "-250 " + unit,
  });
  expect(event.limit).toBe(-0.25);
  expect(alertEvent({ ...wire, BOARD_ID: "" })).toBeUndefined();
  expect(alertEvent({ ...wire, payload: null })).toBeUndefined();
});
it("validates highlight duration", () => {
  expect(loadProfile("production", { ALERT_HIGHLIGHT_MS: "250" }).telemetry.alertHighlightMs).toBe(
    250,
  );
  expect(() => loadProfile("production", { ALERT_HIGHLIGHT_MS: "0" })).toThrow();
});
