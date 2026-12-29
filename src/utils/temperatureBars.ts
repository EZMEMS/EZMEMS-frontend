import { presentation, type TemperaturePolicy } from "../config/presentation";
import type { Domain } from "./chartPresentation";
import type { Point } from "./formatTelemetry";

export interface TemperatureBar {
  index: number;
  value: number;
  firstTime: number;
  lastTime: number;
}

// Points are already in ascending UT64 order and expressed in the selected unit.
// Empty slots occupy time but allocate no bar. The rightmost slot includes 'to'.
export function temperatureBars(
  points: readonly Point[],
  { from, to }: Domain,
  view: "grid" | "full",
  policy: TemperaturePolicy = presentation.temperature,
) {
  const count = policy[view],
    span = to - from;
  if (!Number.isSafeInteger(count) || count < 1 || span < 0)
    throw new RangeError("Invalid temperature domain or bar count");
  const bars: TemperatureBar[] = [];
  let bar: TemperatureBar | undefined;
  let weight = 0;
  for (const point of points) {
    const time = point.timestamp;
    if (time < from) continue;
    if (time > to) break;
    const value = point.values.TEMP;
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const index = span
      ? Math.min(count - 1, Math.floor(((time - from) * count) / span))
      : Math.floor(count / 2);
    const samples = point.sampleCount ?? 1;
    if (!bar || index !== bar.index) {
      bar = { index, value, firstTime: time, lastTime: time };
      bars.push(bar);
      weight = samples;
      continue;
    }
    bar.lastTime = time;
    switch (policy.aggregation) {
      case "average":
        weight += samples;
        bar.value += (value - bar.value) * (samples / weight);
        break;
      case "latest":
        bar.value = value;
        break;
      case "minimum":
        bar.value = Math.min(bar.value, value);
        break;
      case "maximum":
        bar.value = Math.max(bar.value, value);
        break;
    }
  }
  return bars;
}
