export type FlowField = "FLW_MEAN" | "FLW_COMP" | "FLW";
export type OffsetLimits = readonly [min: number, max: number, initial: number];
export interface PrimingStep {
  readonly title: string;
  readonly instruction?: string;
  readonly seconds: number;
  readonly every: number;
  readonly metrics: readonly import("../utils/telemetryProperties").Property[];
}
export type Capabilities = {
  readonly opticalOffsets: Partial<
    Record<import("../utils/telemetryProperties").Property, OffsetLimits>
  >;
  readonly opticalPriming: readonly PrimingStep[];
  readonly flowField: FlowField;
  readonly telemetry: ReturnType<typeof import("../utils/registry").registry>;
  readonly opticalTabs: readonly string[];
  readonly opticalProperties: readonly string[];
} & (
  | { readonly variant: "ntu"; readonly ntuCommands: true }
  | { readonly variant: "abs"; readonly ntuCommands: false }
);

export type Variant = Capabilities["variant"];

export interface Brand {
  readonly name: string;
  readonly logo: { readonly light: string; readonly dark: string };
}

export interface Connection {
  readonly pollMs: number;
  readonly offlineMs: number;
  readonly origin: string;
  readonly wsApi: string;
  readonly debugWsTelemetry: boolean;
}

export interface LiveTimeline {
  readonly mode: "continuous" | "freeze";
  readonly delayMs: number;
}
export interface TelemetryConfig {
  readonly liveTimeline: LiveTimeline;
  readonly alertHighlightMs: number;
  readonly opticalPersistenceMs: number;
}
