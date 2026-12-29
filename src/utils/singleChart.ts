import { scalePolicy, singleMargins, type GapPolicy } from "../config/presentation";
import { gaps, timePercent, validBounds, type Bounds, type Domain } from "./chartPresentation";
import type { Point } from "./formatTelemetry";
import type { Basic } from "./registry";
import type { Property } from "./telemetryProperties";
import type { Settings } from "./settings";

export function traces(metric: Property, field: string = metric) {
  const lines = [{ field, color: "var(--ink)", width: field === metric ? 3 : 1.5, dashed: false }];
  if (metric === "PRS" || metric === "FLW") {
    const pressure = metric === "PRS";
    lines.push(
      { field: metric + "_MAX", color: pressure ? "#fa1fcb" : "#58d8ff", width: 2, dashed: true },
      { field: metric + "_MIN", color: pressure ? "#ff71e0" : "#58d8ff", width: 2, dashed: true },
      {
        field: metric + "_UNFILTERED",
        color: pressure ? "#ba2f9c" : "#00c3ff",
        width: 1,
        dashed: false,
      },
    );
  }
  return lines;
}
export function singleScale(metric: Property, unit: string) {
  const policy = scalePolicy(metric, unit);
  const margin = singleMargins[unit] ?? policy.lowerPadding;
  return { ...policy, lowerPadding: margin, upperPadding: margin };
}
export function manualBounds(range: NonNullable<Settings["ranges"][Basic]>[string] | undefined) {
  if (
    range?.min == null ||
    range.max == null ||
    !String(range.min).trim() ||
    !String(range.max).trim()
  )
    return;
  const bounds = { low: Number(range.min), high: Number(range.max) };
  return validBounds(bounds) ? bounds : undefined;
}
export function closest(points: readonly { timestamp: number }[], time: number) {
  let lo = 0,
    hi = points.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (points[mid]!.timestamp < time) lo = mid + 1;
    else hi = mid;
  }
  if (
    lo === points.length ||
    (lo && time - points[lo - 1]!.timestamp <= points[lo]!.timestamp - time)
  )
    return lo - 1;
  return lo;
}
export function localLabel(time: number, date: "none" | "short" | "full", precise = false) {
  const d = new Date(time);
  if (!Number.isFinite(d.getTime())) return String(time);
  const part = (n: number) => String(n).padStart(2, "0");
  const clock =
    d.toTimeString().slice(0, 8) +
    (precise ? "." + String(d.getMilliseconds()).padStart(3, "0") : "");
  const day = part(d.getDate()) + "/" + part(d.getMonth() + 1);
  return date === "full"
    ? clock + ", " + day + "/" + d.getFullYear()
    : date === "short"
      ? day + " " + clock
      : clock;
}
export function timeTicks({ from, to }: Domain, dates: boolean, intervals = dates ? 5 : 8) {
  const span = to - from;
  const steps = Math.min(intervals, Math.floor(span));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const time = steps ? from + Math.round((i * span) / steps) : from;
    return { time, label: localLabel(time, dates ? "short" : "none", span < 8000 && span > 0) };
  });
}
export const yPercent = (value: number, { low, high }: Bounds) =>
  (100 * (high - value)) / (high - low);

// Separate measured segments from visual bridges. Combine equal styles in a
// single SVG path even for long, sparse histories.
export function linePaths(
  points: Point[],
  field: string,
  domain: Domain,
  bounds: Bounds,
  policy: GapPolicy,
) {
  const breaks = gaps(points, field, policy);
  let line = "",
    solid = "",
    dotted = "",
    dots = "",
    previous = "",
    segmentLength = 0,
    b = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!,
      v = p.values[field];
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    const xy = timePercent(p.timestamp, domain) + " " + yPercent(v, bounds);
    const gap = breaks[b];
    if (gap?.right === i) {
      if (segmentLength === 1) dots += "M" + previous + "h0";
      if (gap.style === "solid") solid += "M" + previous + "L" + xy;
      if (gap.style === "dotted") dotted += "M" + previous + "L" + xy;
      b++;
      segmentLength = 0;
    }
    line += (segmentLength ? "L" : "M") + xy;
    segmentLength++;
    previous = xy;
  }
  if (segmentLength === 1) dots += "M" + previous + "h0";
  return { line, solid, dotted, dots };
}
