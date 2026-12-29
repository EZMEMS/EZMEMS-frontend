import { it, expect } from "vitest";
import { needsDetail } from "../../src/utils/hooks/useRefinement";
import { formatHistory } from "../../src/utils/formatTelemetry";
const points = (n: number) =>
  formatHistory(
    Array.from({ length: n }, (_, deviceTime) => ({
      property: "TEMP",
      receivedAt: undefined,
      deviceTime,
      boardId: "01",
      wire: { TEMP: 0, UT64: deviceTime },
    })),
    {},
  );
it.each([99, 100, 101])("counts %i actual measurements inside inclusive selection", (n) => {
  const rows = points(105);
  expect(needsDetail({ TEMP: rows }, { from: 1, to: n })).toBe(n < 100);
  rows[6]!.values.TEMP = NaN;
  expect(needsDetail({ TEMP: rows }, { from: 0, to: 99 })).toBe(true);
  expect(needsDetail({ TEMP: rows, PRS: [] }, { from: 0, to: 100 })).toBe(false);
});
