import { markerTime } from "./markerTime";
import { config } from "../config";
import { finiteExtent, padExtent, visible, type Bounds, type Domain } from "./chartPresentation";
import type { Point } from "./formatTelemetry";
import { maxDecimals, propertyByParam, type Units } from "./registry";
import { closest, singleScale } from "./singleChart";
import type { Property } from "./telemetryProperties";
import type { Measurement } from "./settings";

const { telemetry, variant } = config.capabilities;
export const listMetrics = telemetry.graphs.flatMap((graph) => {
  const property = propertyByParam[graph.param];
  const color = telemetry.listColors[property];
  if (!color) return [];
  const title = graph.title === "Direct" ? "Absorbance" : graph.title;
  const name = graph.subtitle ? title + " " + graph.subtitle : title;
  return [{ ...graph, name, property, color }];
});
export type ListMetric = (typeof listMetrics)[number];
export function axisColor(metric: ListMetric) {
  if (metric.tab === "turb90") return telemetry.listColors.T90VS ?? metric.color;
  if (metric.tab === "turbD") return telemetry.listColors.TDIR ?? metric.color;
  return metric.color;
}
export const axisOptions = listMetrics.filter(
  (metric, i) => listMetrics.findIndex((m) => m.tab === metric.tab) === i,
);
export const legendKey = "ezmems.telemetry.legend.v1." + variant;
export function readLegend() {
  const defaults = telemetry.legend();
  let saved: unknown;
  try {
    saved = JSON.parse(localStorage.getItem(legendKey) ?? "null");
  } catch {
    /* Browser storage may be unavailable. */
  }
  const selection =
    Array.isArray(saved) && saved.every((p) => typeof p === "string") ? new Set(saved) : null;
  const enabled = selection ? listMetrics.filter((m) => selection.has(m.property)) : [];
  const useSaved = selection && (!selection.size || enabled.length);
  return (useSaved ? enabled : listMetrics.filter((m) => defaults[m.param])).map((m) => m.property);
}
export function saveLegend(properties: readonly Property[]) {
  try {
    localStorage.setItem(legendKey, JSON.stringify(properties));
    return true;
  } catch {
    return false;
  }
}

export type ListSeries = ListMetric & { points: Point[]; unit: string };
type Data = Partial<Record<Property, Point[]>>;

export function listSeries(data: Data, units: Required<Units>, domain: Domain | null) {
  const series: ListSeries[] = [];
  for (const metric of listMetrics) {
    const rows = data[metric.property];
    if (!rows?.length) continue;
    const points = domain ? visible(rows, domain) : rows;
    if (points.length) series.push({ ...metric, points, unit: units[metric.param] });
  }
  return series;
}

// Only the static brush needs distinct, ordered snap positions. Keep references
// to existing points and expose only time, never a merged measurement.
export function brushTimes(
  series: readonly { points: Point[] }[],
): readonly { timestamp: number }[] {
  if (series.length === 1) return series[0]!.points;
  const times = new Map<number, Point>();
  for (const s of series) for (const p of s.points) times.set(p.timestamp, p);
  return [...times.values()].sort((a, b) => a.timestamp - b.timestamp);
}

// Resolve the pointer to an observed UT64. Each row keeps its own last
// observation at or before that time, including an explicitly missing reading.
export function cursorTime(series: readonly ListSeries[], target: number, measuredOnly = false) {
  let time: number | undefined;
  for (const { points, param } of series) {
    const candidate = measuredOnly
      ? markerTime(points, target, [param])
      : points[closest(points, target)]?.timestamp;
    if (candidate === undefined) continue;
    if (
      time === undefined ||
      Math.abs(candidate - target) < Math.abs(time - target) ||
      (Math.abs(candidate - target) === Math.abs(time - target) && candidate < time)
    )
      time = candidate;
  }
  return time;
}
export function readingAt(points: readonly Point[], cursor: number | undefined) {
  if (cursor === undefined) return points.at(-1);
  const i = closest(points, cursor);
  const point = points[i];
  return point && point.timestamp > cursor ? points[i - 1] : point;
}

// A4 publishes immutable, single-property vectors. A revision of a different
// metric should not rescan an unchanged vector for its extrema.
const extents = new WeakMap<Point[], Bounds | null>();
export function listAxes(series: readonly ListSeries[]) {
  const groups = new Map<Measurement, ListSeries[]>();
  for (const line of series) {
    const group = groups.get(line.tab);
    if (group) group.push(line);
    else groups.set(line.tab, [line]);
  }
  return [...groups].map(([tab, lines]) => {
    const first = lines[0]!;
    const { unit, property } = first;
    const policy = singleScale(property, unit);
    let low = Infinity,
      high = -Infinity;
    for (const { points, param } of lines) {
      let extent = extents.get(points);
      if (extent === undefined) {
        extent = finiteExtent(points, [param]);
        extents.set(points, extent);
      }
      if (extent) {
        low = Math.min(low, extent.low);
        high = Math.max(high, extent.high);
      }
    }
    let target: Bounds | null = null;
    if (low !== Infinity) {
      if (low === high) {
        const step = Math.max(
          10 ** -(maxDecimals[unit as keyof typeof maxDecimals] ?? 0),
          Math.abs(low) * Number.EPSILON,
        );
        target = { low: low - step, high: high + 2 * step };
      } else target = padExtent({ low, high }, policy);
    }
    const color = axisColor(first);
    return { tab, lines, unit, color, policy, target };
  });
}
export type ListAxis = ReturnType<typeof listAxes>[number];
