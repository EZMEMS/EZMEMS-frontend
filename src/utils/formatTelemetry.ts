import { config } from "../config";
import type { FlowField } from "../config/types";
import dictionary from "../../docs/averaging-defaults.json";
import { paramByProperty, uv, wavelengths, type Units, type Channel } from "./registry";
import type { Timed, Wire } from "./telemetryRows";

export function convertMeasure(value: unknown, unit?: Units[keyof Units]) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return NaN;
  const n = Number(value);
  if (!Number.isFinite(n)) return NaN;
  switch (unit) {
    case "Bar":
    case "S/cm":
      return n / 1000;
    case "PSI":
      return n * 0.0145038;
    case "mL/min":
    case "µS/cm":
      return n * 1000;
    case "gpm":
      return n * 0.26417205;
    case "°F":
      return (n * 9) / 5 + 32;
    default:
      return n;
  }
}
export interface Point {
  sample: Timed;
  timestamp: number;
  historical?: true;
  values: Record<string, unknown>;
  spectrum?: { channel: Channel; value: number | null; placeholder?: number }[];
}
export function formatTelemetry(
  sample: Timed,
  units: Units = {},
  measurements: Wire = sample.wire,
  flowField: FlowField = config.capabilities.flowField,
): Point {
  const { property: p, wire } = sample;
  const values: Point["values"] = {};
  const point: Point = { sample, timestamp: sample.deviceTime, values };
  if (p === "ACC") {
    for (const field of dictionary.properties.ACC.fields) values[field] = measurements[field];
  } else if (p === "ABS" || p === "T90" || p === "UV") {
    const channels = p === "UV" ? uv : wavelengths;
    point.spectrum = channels.map((channel) => {
      const value = measurements[p === "UV" ? channel + " ABS" : channel];
      return { channel, value: typeof value === "number" && Number.isFinite(value) ? value : null };
    });
    values[p === "UV" ? "ABS" : p] = point.spectrum;
  } else if (p === "PRS" || p === "FLW") {
    for (const field of dictionary.properties[p].fields) {
      if (!Object.hasOwn(measurements, field)) continue;
      const converted = convertMeasure(measurements[field], units[p]);
      if (field === p) values[p + "_ORIGINAL"] = converted;
      else if (field !== p + "_MEAN") values[field] = converted;
      if (field === (p === "FLW" ? flowField : "PRS_MEAN")) values[p] = converted;
    }
    const indicator = p + "_INDICATOR";
    if (Object.hasOwn(wire, indicator)) values[indicator] = wire[indicator];
  } else {
    const id = paramByProperty[p];
    values[id] = convertMeasure(measurements[p], units[id as keyof Units]);
  }
  return point;
}
export interface GapRules {
  historyGapMs: number;
  spectrumGapMs?: number;
}
// One stream, newest first. Only callers with a verified millisecond axis may bridge gaps.
export function formatHistory(rows: readonly Timed[], units: Units, rules: GapRules) {
  const points: Point[] = [];
  const property = rows[0]?.property;
  if (!property) return points;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i]!;
    if (row.boardId !== rows[0]!.boardId || row.property !== property)
      throw new RangeError("Expected one telemetry stream");
    const point = formatTelemetry(row, units);
    point.historical = true;
    points.push(point);
  }
  return bridgeGaps(points, rules);
}
export function bridgeGaps(points: Point[], rules: GapRules) {
  const property = points[0]?.sample.property;
  if (!property || property === "ACC") return points;
  const spectrum = points[0]?.spectrum;
  if (spectrum) {
    const limit = rules.spectrumGapMs;
    if (limit === undefined) return points;
    for (let c = 0; c < spectrum.length; c++) {
      let prev = -1;
      for (const [i, point] of points.entries()) {
        const value = point.spectrum![c]!.value;
        if (value === null) continue;
        if (prev >= 0 && i > prev + 1 && point.timestamp - points[prev]!.timestamp <= limit) {
          const last = points[prev]!.spectrum![c]!.value!;
          for (let j = prev; j < i; j++) points[j]!.spectrum![c]!.placeholder = last;
          point.spectrum![c]!.placeholder = value;
        }
        prev = i;
      }
    }
    return points;
  }
  const id = paramByProperty[property];
  const dashed = id + "_NULL",
    placeholder = id + "_PLACEHOLDER";
  let prev = -1;
  for (const [i, point] of points.entries()) {
    const value = point.values[id];
    if (!Number.isFinite(value)) {
      point.values[dashed] = points[prev]?.values[id] ?? null;
      if (prev >= 0) points[prev]!.values[dashed] = points[prev]!.values[id];
      continue;
    }
    if (i > prev + 1) {
      point.values[dashed] = value;
      if (prev >= 0 && point.timestamp - points[prev]!.timestamp <= rules.historyGapMs)
        for (let j = prev; j <= i; j++) points[j]!.values[placeholder] = points[j]!.values[dashed];
    }
    prev = i;
  }
  return points;
}
