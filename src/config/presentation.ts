import type { Property } from "../utils/telemetryProperties";
export const periods = [30, 60, 300, 600, 1200, 1800] as const;
export const unitSteps = {
  mBar: 1,
  Bar: 0.01,
  PSI: 0.01,
  "°C": 0.1,
  "°F": 0.1,
  "L/min": 0.001,
  "mL/min": 1,
  gpm: 0.001,
  "mS/cm": 0.01,
  "S/cm": 0.01,
  "µS/cm": 1,
  pH: 0.1,
  NTU: 0.1,
  AU: 0.01,
};
export type Mode = "live" | "history";
// Scalar chart margins in display units. Temperature margins are differences.
export const singleMargins: Record<string, number> = {
  "°C": 2,
  "°F": 3.6,
  mBar: 50,
  Bar: 0.05,
  PSI: 0.72519,
  "L/min": 0.05,
  "mL/min": 50,
  gpm: 0.0132086025,
  "mS/cm": 0.05,
  "S/cm": 0.00005,
  "µS/cm": 50,
  pH: 0.5,
  NTU: 50,
  AU: 0.1,
};
export type TemperatureAggregation = "average" | "latest" | "minimum" | "maximum";
export interface TemperaturePolicy {
  grid: number;
  full: number;
  aggregation: TemperatureAggregation;
}
export interface GapPolicy {
  style: "empty" | "solid" | "dotted";
  detectMs: number;
  maxBridgeMs: number;
}
export interface ScalePolicy {
  lowerPadding: number;
  upperPadding: number;
  minimumSpan: number;
  contractionMs: number;
  hysteresis: number;
  transitionMs: number;
}
type Overrides = Partial<Record<Property, Partial<GapPolicy>>>;
type Band = GapPolicy & { throughMs: number; overrides?: Overrides; detectionFraction?: number };
// Build-time policy. Omitted metrics use all rendered measurement fields.
export const historyZoomMinimum = 100;
export const autoscaleFields: Partial<Record<Property, readonly string[]>> = {};
export interface Presentation {
  temperature: TemperaturePolicy;
  gaps: Record<Mode, { bands: readonly Band[]; overrides: Overrides }>;
  scale: ScalePolicy;
  scales: Partial<Record<Property, Partial<ScalePolicy>>>;
  steps: Record<string, number>;
}
// Gap thresholds remain provisional. All durations are milliseconds.
// The last historical band covers arbitrary user-selected date ranges.
export const presentation: Presentation = {
  temperature: { grid: 30, full: 90, aggregation: "average" },
  gaps: {
    live: {
      bands: periods.map((seconds) => ({
        throughMs: seconds * 1000,
        style: "dotted",
        detectMs: Math.max(2000, seconds * 10),
        maxBridgeMs: Math.min(seconds * 1000, 90000),
      })),
      overrides: {},
    },
    history: {
      bands: [
        { throughMs: 60000, style: "dotted", detectMs: 2000, maxBridgeMs: 15000 },
        { throughMs: 1800000, style: "dotted", detectMs: 15000, maxBridgeMs: 90000 },
        {
          throughMs: Infinity,
          detectionFraction: 0.005,
          style: "dotted",
          detectMs: 90000,
          maxBridgeMs: 180000,
        },
      ],
      overrides: {},
    },
  },
  scale: {
    lowerPadding: 1,
    upperPadding: 0,
    minimumSpan: 1,
    contractionMs: 2000,
    hysteresis: 0.05,
    transitionMs: 200,
  },
  scales: { TEMP: { lowerPadding: 1, minimumSpan: 1, upperPadding: 1 } },
  steps: unitSteps,
};
export function gapPolicy(
  mode: Mode,
  period: number,
  property: Property,
  settings = presentation,
): GapPolicy {
  const { bands, overrides } = settings.gaps[mode];
  const band = bands.find((b) => period <= b.throughMs) ?? bands.at(-1)!;
  const override = overrides[property];
  const specific = band.overrides?.[property];
  if (!override && !specific && !band.detectionFraction) return band;
  const detectMs = Math.max(band.detectMs, period * (band.detectionFraction ?? 0));
  return {
    ...band,
    detectMs,
    maxBridgeMs: Math.max(band.maxBridgeMs, detectMs),
    ...override,
    ...specific,
  };
}
export function scalePolicy(
  property: Property,
  unit: string,
  settings = presentation,
): ScalePolicy {
  const step = settings.steps[unit] ?? 1;
  return {
    ...settings.scale,
    lowerPadding: step * settings.scale.lowerPadding,
    upperPadding: step * settings.scale.upperPadding,
    minimumSpan: step * settings.scale.minimumSpan,
    ...settings.scales[property],
  };
}
