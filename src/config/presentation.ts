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
export interface GapPolicy {
  style: "empty" | "solid" | "dashed";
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
type Band = GapPolicy & { throughMs: number };
export interface Presentation {
  gaps: Record<
    Mode,
    { bands: readonly Band[]; overrides: Partial<Record<Property, Partial<GapPolicy>>> }
  >;
  scale: ScalePolicy;
  scales: Partial<Record<Property, Partial<ScalePolicy>>>;
  steps: Record<string, number>;
}
// Provisional system tuning pending review. All durations are milliseconds.
// The last historical band covers arbitrary user-selected date ranges.
export const presentation: Presentation = {
  gaps: {
    live: {
      bands: periods.map((seconds) => ({
        throughMs: seconds * 1000,
        style: "solid",
        detectMs: Math.max(2000, seconds * 10),
        maxBridgeMs: Math.min(seconds * 1000, 90000),
      })),
      overrides: {},
    },
    history: {
      bands: [
        { throughMs: 60000, style: "dashed", detectMs: 2000, maxBridgeMs: 15000 },
        { throughMs: 1800000, style: "dashed", detectMs: 15000, maxBridgeMs: 90000 },
        { throughMs: Infinity, style: "dashed", detectMs: 90000, maxBridgeMs: 180000 },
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
  if (!override && period <= 1800000) return band;
  // Avoid breaking ordinary ~1000-point historical reductions over long spans.
  const detectMs = mode === "history" ? Math.max(band.detectMs, period / 200) : band.detectMs;
  return { ...band, detectMs, maxBridgeMs: Math.max(band.maxBridgeMs, detectMs), ...override };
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
