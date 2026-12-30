import type { GapPolicy, ScalePolicy } from "../config/presentation";
import type { Point } from "./formatTelemetry";
export type Domain = { from: number; to: number };
export type Bounds = { low: number; high: number };
export function timePercent(timestamp: number, domain: Domain) {
  return domain.to === domain.from
    ? 50
    : (100 * (timestamp - domain.from)) / (domain.to - domain.from);
}
// Ascending device time. Skip ties at the upper edge to include both endpoints.
export function timeIndex(
  points: readonly { timestamp: number }[],
  time: number,
  edge: "lower" | "upper" = "lower",
) {
  let lo = 0,
    hi = points.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const stamp = points[mid]!.timestamp;
    if (stamp < time || (edge === "upper" && stamp === time)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
export function visible(points: Point[], { from, to }: Domain) {
  if (!points.length) return points;
  const start = points[0]!.timestamp < from ? timeIndex(points, from) : 0;
  const end =
    points[points.length - 1]!.timestamp > to ? timeIndex(points, to, "upper") : points.length;
  return start === 0 && end === points.length ? points : points.slice(start, end);
}
export type Gap = {
  left: number;
  right: number;
  reason: "missing" | "invalid" | "silence";
  style: GapPolicy["style"];
};
// Indices reference actual endpoints only. No interpolated values enter the stream.
export function gaps(points: readonly Point[], key: string, policy: GapPolicy) {
  const result: Gap[] = [];
  let left = -1,
    invalid = false;
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    if (!Number.isFinite(p.values[key])) {
      const raw = p.sample.wire[p.sample.property];
      if (!(p.missing ?? raw == null)) invalid = true;
      continue;
    }
    if (left >= 0) {
      const duration = p.timestamp - points[left]!.timestamp;
      if (i > left + 1 || duration > policy.detectMs)
        result.push({
          left,
          right: i,
          reason: i === left + 1 ? "silence" : invalid ? "invalid" : "missing",
          style:
            duration > policy.maxBridgeMs
              ? "empty"
              : duration <= policy.detectMs
                ? "solid"
                : policy.style,
        });
    }
    left = i;
    invalid = false;
  }
  return result;
}
export function validBounds(b?: Bounds): b is Bounds {
  return !!b && Number.isFinite(b.low) && Number.isFinite(b.high) && b.low < b.high;
}
export function finiteExtent(points: readonly Point[], fields: readonly string[]): Bounds | null {
  let low = Infinity,
    high = -Infinity;
  for (const p of points)
    for (const field of fields) {
      const v = p.values[field];
      if (typeof v === "number" && Number.isFinite(v)) {
        low = Math.min(low, v);
        high = Math.max(high, v);
      }
    }
  return low === Infinity ? null : { low, high };
}
export function automatic(
  points: readonly Point[],
  key: string,
  policy: ScalePolicy,
  displayedFields?: readonly string[],
): Bounds | null {
  const extent = finiteExtent(points, displayedFields ?? [key]);
  return extent ? padExtent(extent, policy, !displayedFields && key === "TEMP") : null;
}
export function padExtent({ low, high }: Bounds, policy: ScalePolicy, temperatureTile = false) {
  const epsilon = Math.max(Math.abs(high), Math.abs(low), 1) * Number.EPSILON * 2;
  low = temperatureTile && low >= 0.5 ? 0.5 : low - policy.lowerPadding;
  high += temperatureTile && high <= 0 ? 0 : policy.upperPadding;
  const extra = (Math.max(epsilon, policy.minimumSpan) - (high - low)) / 2;
  if (extra > 0) {
    low -= extra;
    high += extra;
  }
  return { low, high };
}
export interface Scale extends Bounds {
  scope: string;
  due?: number;
  start?: Bounds;
}
export function stabilize(
  old: Scale | null,
  target: Bounds | null,
  scope: string,
  now: number,
  policy: ScalePolicy,
  manual?: Bounds,
): Scale | null {
  if (validBounds(manual)) return { ...manual, scope };
  if (!target) return null;
  if (!old || old.scope !== scope) return { ...target, scope };
  const low = Math.min(old.low, target.low),
    high = Math.max(old.high, target.high);
  const slack = Math.max(target.low - low, high - target.high);
  if (!slack || (!old.start && slack < policy.hysteresis * (high - low)))
    return { low, high, scope };
  const due = old.due ?? now + policy.contractionMs;
  if (now < due) return { low, high, scope, due };
  const fraction = policy.transitionMs ? Math.min(1, (now - due) / policy.transitionMs) : 1;
  if (fraction >= 1) return { ...target, scope };
  const start = old.start ?? { low, high };
  return {
    scope,
    due,
    start,
    low: Math.min(target.low, start.low + (target.low - start.low) * fraction),
    high: Math.max(target.high, start.high + (target.high - start.high) * fraction),
  };
}
