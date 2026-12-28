import { it, expect } from "vitest";
import { liveWindow, TimeQueue } from "../../src/utils/liveWindow";
import { config } from "../../src/config";

it("uses the delayed PC edge even when the last UT64 is newer or absent", () => {
  const policy = config.liveTimeline;
  expect(policy).toEqual({ mode: "continuous", delayMs: 3000 });
  expect(liveWindow(policy, 40000, 39000, 30000)).toEqual({ from: 7000, to: 37000 });
  expect(liveWindow(policy, 41000, null, 30000)).toEqual({ from: 8000, to: 38000 });
  for (const delayMs of [0, 1750])
    expect(liveWindow({ ...policy, delayMs }, 41000, 39000, 30000)?.to).toBe(41000 - delayMs);
  const freeze = { ...policy, mode: "freeze" as const };
  expect(liveWindow(freeze, 41000, null, 30000)).toBeNull();
  expect(liveWindow(freeze, 90000, 39000, 30000)).toEqual({ from: 9000, to: 39000 });
});
it("keeps chronological indices valid across compaction, late insertion and complete expiry", () => {
  const q = new TimeQueue<number>((n) => n);
  for (let i = 0; i < 10000; i++) {
    q.push(i * 2);
    q.trim(i * 2 - 200);
  }
  expect(q.length).toBe(101);
  expect(q.at(9999)).toBe(19998);
  q.insert(q.lowerBound(19997), 19997);
  expect(q.slice(9998)).toEqual([19996, 19997, 19998]);
  q.trim(20000);
  expect(q.length).toBe(0);
  q.push(20000);
  expect(q.at(q.first)).toBe(20000);
});
