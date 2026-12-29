import { config } from "../config";
import { channels, uv, uvRanges, wavelengths, type Channel } from "./registry";
import {
  spectrumSources,
  type Spectrum,
  type Optical,
  type ChannelReading,
} from "./opticalPresentation";
import type { Point } from "./formatTelemetry";
import { visible, type Domain } from "./chartPresentation";
import { brushTimes, readingAt } from "./listChart";

export type Readings = Partial<Record<Optical, ChannelReading[]>>;
export const colors: Record<Channel, string> = {
  "UV-C": "#F221FA",
  "UV-B": "#7803FD",
  "UV-A": "#0341FD",
  415: "#0282F9",
  445: "#02D8FB",
  480: "#04F0B3",
  515: "#AEDD02",
  555: "#F9B701",
  590: "#FA6B03",
  630: "#FB3A01",
  680: "#F50703",
  880: "#D8034D",
};
const formatter = new Intl.NumberFormat("en-US", {
  useGrouping: false,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  roundingMode: "halfExpand",
});
export const spectrumNumber = (n: number) => formatter.format(n);
export function spectralBands(id: Spectrum): readonly Channel[] {
  return spectrumSources[id].length === 2 ? channels : wavelengths;
}
export const rangeLabel = (c: Channel) => (typeof c === "number" ? c + " nm" : uvRanges[c] + " nm");
export function bandPosition(id: Spectrum, c: Channel) {
  const start = id === "ABS" ? 240 : wavelengths[0],
    end = wavelengths.at(-1)!;
  const percent = (nm: number) => (100 * (nm - start)) / (end - start);
  if (typeof c === "number") return { x: percent(c), width: 0 };
  // A UV label spans its documented interval. Its centre is a layout anchor only.
  const [lo, hi] = uvRanges[c].split("-").map(Number);
  return { x: percent((lo! + hi!) / 2), width: percent(hi!) - percent(lo!) };
}
export function spectrumBounds(readings: readonly ChannelReading[], unit: string) {
  if (!readings.length) return null;
  let low = Infinity,
    high = -Infinity;
  for (const { value } of readings) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return { low, high: high + (unit === "AU" ? 0.5 : 1) };
}

type Data = Partial<Record<Optical, Point[]>>;
const empty: Point[] = [];
export function spectrumHistory(data: Data, id: Spectrum, domain: Domain) {
  const streams = spectrumSources[id].map((source) => ({
    source,
    points: visible(data[source] ?? empty, domain),
  }));
  const times = brushTimes(streams);
  // Only index references to actual readings. The ruler moves independently
  // of the selected channel and never needs a joined table or a new request.
  const valid = new Map<Channel, Point[]>();
  for (const { points } of streams)
    for (const point of points)
      for (const band of point.spectrum ?? []) {
        if (band.value === null) continue;
        const rows = valid.get(band.channel);
        if (rows) rows.push(point);
        else valid.set(band.channel, [point]);
      }
  function snapshot(at: number, limit = config.opticalPersistenceMs) {
    const result: Readings = {};
    for (const [channel, points] of valid) {
      const point = readingAt(points, at);
      if (!point) continue;
      const ageMs = at - point.timestamp;
      if (ageMs >= limit) continue;
      const source = typeof channel === "number" ? id : "UV";
      const value = point.spectrum!.find((b) => b.channel === channel)!.value!;
      (result[source] ??= []).push({
        value,
        channel,
        deviceTime: point.timestamp,
        receivedAt: point.sample.receivedAt,
        held: ageMs > 0,
        ageMs,
        source: "history",
      });
    }
    return result;
  }
  return { times, snapshot, valid, streams };
}

// A4 can publish a new vector containing the same immutable history prefix.
// Cache only visited fields. Releasing a source point releases its projection.
const projected = new Map<Channel, WeakMap<Point, Point | Point[]>>();
export function channelSeries(points: readonly Point[], channel: Channel) {
  const index = typeof channel === "number" ? wavelengths.indexOf(channel) : uv.indexOf(channel);
  const key = typeof channel === "number" ? String(channel) : channel + " ABS";
  const result: Point[] = [];
  let cache = projected.get(channel);
  if (!cache) {
    cache = new WeakMap();
    projected.set(channel, cache);
  }
  for (const point of points) {
    const old = cache.get(point);
    if (old) {
      if (Array.isArray(old)) {
        for (const item of old) result.push(item);
      } else result.push(old);
      continue;
    }
    const band = point.spectrum?.[index];
    if (band?.channel !== channel) continue;
    const value = band.value;
    if (value == null && point.opticalSources) {
      // Disjoint cyclic frames cannot supply a complete group mean. Recover
      // their original samples without assigning the group's end to a peer.
      const partial: Point[] = [];
      for (const sample of point.opticalSources) {
        const raw = sample.wire[key];
        partial.push({
          sample,
          timestamp: sample.deviceTime,
          values: { measured: Number.isFinite(raw) ? raw : null },
        });
      }
      cache.set(point, partial);
      for (const item of partial) result.push(item);
    } else {
      const reading = {
        sample: point.sample,
        timestamp: point.timestamp,
        values: { measured: value },
      };
      cache.set(point, reading);
      result.push(reading);
    }
  }
  return result;
}
export function snapshotBands(id: Spectrum, readings: Readings) {
  const values = spectrumSources[id].flatMap((p) => readings[p] ?? []);
  const edge = Math.max(...values.map((v) => v.deviceTime));
  return values.map((v) => (v.deviceTime < edge && !v.held ? { ...v, held: true } : v));
}
