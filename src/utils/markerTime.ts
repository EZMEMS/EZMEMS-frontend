import { closest } from "./singleChart";
import type { Point } from "./formatTelemetry";

// Search outwards only when the closest timestamp is a gap in every visible trace.
export function markerTime(points: readonly Point[], target: number, fields: readonly string[]) {
  let left = closest(points, target),
    right = left + 1;
  while (left >= 0 || right < points.length) {
    const a = points[left],
      b = points[right];
    const point =
      !b || (a && Math.abs(a.timestamp - target) <= Math.abs(b.timestamp - target))
        ? points[left--]
        : points[right++];
    if (point && fields.some((field) => Number.isFinite(point.values[field])))
      return point.timestamp;
  }
  return undefined;
}
