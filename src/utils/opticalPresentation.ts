import { config } from "../config";
import { uv, wavelengths, type Channel } from "./registry";
import type { Point } from "./formatTelemetry";
import type { Reading } from "./liveStream";

export type Optical = "ABS" | "T90" | "UV";
export type Spectrum = Exclude<Optical, "UV">;
// Only ABS decodes UV fields. Both static queries still include UV on the wire.
export const spectrumSources = {
  ABS: ["ABS", "UV"],
  T90: ["T90"],
} as const satisfies Record<Spectrum, readonly Optical[]>;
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
  const channels = property === "UV" ? uv : wavelengths;
  const limit = live?.persistenceMs ?? config.opticalPersistenceMs;
  for (let i = 0; i < channels.length; i++) {
    const channel = channels[i]!;
    const field = property === "UV" ? channel + " ABS" : String(channel);
    let selected = live?.read(property, field);
    if (!live) {
      // formatTelemetry uses registry order, including null slots.
      for (let j = points.length - 1; j >= 0; j--) {
        const p = points[j]!;
        if (p.timestamp > at) continue;
        if (at - p.timestamp >= limit) break;
        const value = p.spectrum?.[i]?.value;
        if (value != null && Number.isFinite(value)) {
          selected = {
            value,
            deviceTime: p.timestamp,
            receivedAt: p.sample.receivedAt,
            source: "history",
          };
          break;
        }
      }
    }
    if (!selected) continue;
    const ageMs = at - selected.deviceTime;
    if (ageMs < 0 || ageMs >= limit) continue;
    readings.push({
      ...selected,
      channel,
      ageMs,
      held: latest === undefined || selected.deviceTime < latest,
      source: selected.source ?? "live",
    });
  }
  return readings;
}
