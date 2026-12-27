import { it, expect } from "vitest";
import { defaults } from "../../src/utils/averaging";
import { createTelemetryStore } from "../../src/utils/telemetryState";

const selection = { boardId: "B" };
type Observation = { UT64: number; ts: number; TEMP?: number | null; EC?: number };

// Deliberately independent, batch-only implementation. No store, dictionary,
// production partition helper, formatting code or accumulator is used here.
function reference(rows: Observation[], field: "TEMP" | "EC", span: number) {
  const sorted = rows.slice().sort((a, b) => a.UT64 - b.UT64);
  const groups: Observation[][] = [];
  let group: Observation[] = [];
  for (const row of sorted) {
    group.push(row);
    if (row.UT64 - group[0]!.UT64 >= span) {
      groups.push(group);
      group = [];
    }
  }
  if (group.length) groups.push(group);
  return groups.map((batch) => {
    const last = batch.at(-1)!;
    const values = batch.map((r) => r[field]);
    const valid = values.every((n) => typeof n === "number" && Number.isFinite(n));
    return {
      time: last.UT64,
      receipt: last.ts,
      contributors: batch.map((r) => r.UT64),
      value: valid ? values.reduce<number>((sum, n) => sum + n!, 0) / batch.length : NaN,
    };
  });
}

it("replays exact independent populations after out-of-order corrections, duplicates and rule changes", () => {
  const preferences = { rules: { ...defaults } };
  let now = 1000000;
  const store = createTelemetryStore({ preferences, periodMs: 300000, now: () => now });
  const { generation } = store.dispatch({ type: "select", selection });
  const rows: Observation[] = Array.from({ length: 111 }, (_, i) => ({
    UT64: 950000 + i * 67,
    ts: 980001 - i,
    TEMP: i % 19 === 3 ? null : ((i % 11) - 5) / 8,
    ...(i % 4 === 0 ? { EC: i - 40 } : {}),
  }));
  delete rows[15]!.TEMP;
  function send(row: Observation) {
    store.dispatch({
      type: "live",
      generation,
      wire: {
        ...row,
        BOARD_ID: "B",
        propNames: row.EC === undefined ? ["TEMP"] : ["TEMP", "EC", "TEMP"],
      },
    });
  }
  function check(field: "TEMP" | "EC", span: number) {
    const expected = reference(
      rows.filter((r) => field === "TEMP" || r.EC !== undefined),
      field,
      span,
    );
    const actual = store.read(selection, field).display.map((d) => ({
      time: d.point.timestamp,
      receipt: d.point.sample.receivedAt,
      contributors: d.contributors.map((r) => r.deviceTime),
      value: d.point.values[field],
    }));
    expect(actual).toEqual(expected);
  }
  for (const row of rows.slice(1)) send(row);
  store.dispatch({ type: "flush" });
  send(rows[0]!);
  send(rows[4]!);
  now += 200;
  store.dispatch({ type: "tick" });
  check("TEMP", 300);
  check("EC", 300);
  const steady = store.readPoints("B", "EC");
  preferences.rules.TEMP = { ...defaults.TEMP, mode: "raw" };
  store.dispatch({ type: "tick" });
  check("TEMP", 0);
  expect(store.readPoints("B", "EC")).toBe(steady);
  preferences.rules.TEMP = { ...defaults.TEMP, targetPoints: 500 };
  store.dispatch({ type: "replay" });
  check("TEMP", 600);
  check("EC", 300);
  expect(store.read(selection, "TEMP").raw).toHaveLength(rows.length);
});

it("bounds four 30-minute turnovers at 64 messages/s and expires inactive inputs", () => {
  let now = 1800000000000;
  const start = now;
  const store = createTelemetryStore({
    periodMs: 1800000,
    preferences: { rules: defaults },
    now: () => now,
  });
  const { generation } = store.dispatch({ type: "select", selection });
  for (let cycle = 1; cycle <= 4; cycle++) {
    for (let i = (cycle - 1) * 115200; i < cycle * 115200; i++) {
      now = start + Math.floor((i * 1000) / 64);
      store.dispatch({
        type: "live",
        generation,
        wire: {
          BOARD_ID: "B",
          UT64: now,
          ts: now + 10,
          TEMP: i,
          EC: 1,
          propNames: i === 0 ? ["TEMP", "EC"] : ["TEMP"],
        },
      });
      if (i % 8 === 7) store.dispatch({ type: "tick" });
    }
    const raw = store.read(selection, "TEMP").raw;
    expect(raw.length).toBe(cycle === 1 ? 115200 : 115393);
    expect(raw[0]?.deviceTime).toBe(now);
    expect(raw.at(-1)!.deviceTime).toBeGreaterThanOrEqual(now - 1803000);
    expect(store.readPoints("B", "TEMP").length).toBeLessThan(1010);
    if (cycle > 1) expect(store.read(selection, "EC").raw).toHaveLength(0);
  }
  expect(store.diagnostics().overflow).toBe(0);
  now += 1803001;
  store.dispatch({ type: "tick" });
  expect([...store.activeStreams()]).toEqual([]);
  expect(store.readPoints("B", "TEMP")).toEqual([]);
}, 30000);
