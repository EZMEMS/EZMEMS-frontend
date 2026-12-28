import { uv, wavelengths, type Channel } from "./registry";
import type { Point } from "./formatTelemetry";
import type { Reading } from "./liveStream";

export type Optical = "ABS" | "T90" | "UV";
export interface ChannelReading extends Reading {
  channel: Channel;
  ageMs: number;
  held: boolean;
  source: "live" | "history";
}
export function opticalReadings(
  property: Optical,
  points: readonly Point[],
  at: number,
  live?: { read: (property: Optical, field: string) => Reading | undefined; persistenceMs: number },
) {
  const readings: ChannelReading[] = [];
  const latest = points.at(-1)?.timestamp;
  for (const channel of property === "UV" ? uv : wavelengths) {
    const field = property === "UV" ? channel + " ABS" : String(channel);
    const hold = live?.read(property, field);
    let selected = hold;
    // A board reduction is only a fallback. Never feed it to the live hold.
    if (!hold)
      for (let i = points.length - 1; i >= 0; i--) {
        const p = points[i]!;
        if (live && !p.historical) continue;
        const value = p.spectrum?.find((c) => c.channel === channel)?.value;
        if (value != null && Number.isFinite(value)) {
          selected = { value, deviceTime: p.timestamp, receivedAt: p.sample.receivedAt };
          break;
        }
      }
    if (!selected) continue;
    const ageMs = at - selected.deviceTime;
    if (live && ageMs >= live.persistenceMs) continue;
    readings.push({
      ...selected,
      channel,
      ageMs,
      held: latest === undefined || selected.deviceTime < latest,
      source: hold ? "live" : "history",
    });
  }
  return readings;
}
