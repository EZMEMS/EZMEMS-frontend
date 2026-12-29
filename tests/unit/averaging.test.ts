import { afterEach, it, expect, vi } from "vitest";
import { averagingPreferences, storageKey, means, batchPolicy } from "../../src/utils/averaging";
import { historyStreams } from "../../src/utils/telemetryRows";
import dictionary from "../../docs/averaging-defaults.json";
import { allTelemetry } from "../../src/utils/telemetryProperties";
afterEach(() => vi.restoreAllMocks());
it.each(["{", "null", '{"version":0,"properties":{"TEMP":{"mode":"raw"}}}'])(
  "recovers from %s",
  (value) => {
    localStorage.setItem(storageKey, value);
    const prefs = averagingPreferences();
    for (const p of allTelemetry)
      expect(prefs.rules[p]).toMatchObject({ ...dictionary.defaults, ...dictionary.properties[p] });
    prefs.dispose();
  },
);
it("validates sparse overrides and resets without persisting metadata", () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      version: 1,
      properties: {
        TEMP: { mode: "raw", targetPoints: 0, tileBuckets: 4, bufferMs: 2 ** 40, fields: ["ts"] },
        ACC: { mode: "bad", historyGapMs: -2, tileBuckets: 10 },
        UNKNOWN: { mode: "raw" },
      },
    }),
  );
  const prefs = averagingPreferences();
  expect(prefs.rules.TEMP).toMatchObject({
    mode: "raw",
    targetPoints: 1000,
    bufferMs: 100,
    fields: ["TEMP"],
  });
  expect(prefs.rules.ACC).not.toHaveProperty("tileBuckets");
  expect(prefs.rules.TEMP).not.toHaveProperty("tileBuckets");
  prefs.set("TEMP", { mode: "mean", targetPoints: 10 });
  expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual({
    version: 1,
    properties: { TEMP: { targetPoints: 10 } },
  });
  prefs.set("TEMP", null);
  expect(localStorage.getItem(storageKey)).toBeNull();
  prefs.dispose();
});
it("keeps in-memory edits when storage access is revoked before a notification", () => {
  const prefs = averagingPreferences();
  const storageArea = window.localStorage;
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Unavailable", "SecurityError");
  });
  try {
    prefs.set("TEMP", { bufferMs: 17 });
    window.dispatchEvent(new StorageEvent("storage", { key: storageKey, storageArea }));
    expect(prefs.rules.TEMP.bufferMs).toBe(17);
  } finally {
    prefs.dispose();
  }
});
it("retains in-memory edits if storage fails", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw Error();
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw Error();
  });
  const prefs = averagingPreferences();
  prefs.set("PRS", { bufferMs: 5 });
  expect(prefs.rules.PRS.bufferMs).toBe(5);
  prefs.dispose();
});
it("averages only explicit representative measurements, preserves metadata and precision", () => {
  const prefs = averagingPreferences();
  for (const property of allTelemetry) {
    const rule = prefs.rules[property];
    const [field, ...rest] = rule.fields;
    const values = Object.fromEntries(rest.map((k) => [k, 0]));
    const rows = [
      ...historyStreams(
        {
          [property]: [
            { UT64: 0, ts: 1, [field!]: 0 },
            { UT64: 1, ts: 0, [field!]: 0.125, ...values, other: 4 },
          ],
        },
        { boardId: "001" },
      ).values(),
    ][0]!.reverse();
    expect(means(rows, rule)).toEqual({
      [field!]: 0.0625,
      ...Object.fromEntries(rest.map((k) => [k, null])),
    });
    expect(rows[1]!.wire.ts).toBe(0);
    expect(batchPolicy(rule, 100000)).toEqual({ average: false, span: 100 });
    expect(batchPolicy(rule, 101000)).toEqual({ average: true, span: 101 });
  }
  prefs.dispose();
});
