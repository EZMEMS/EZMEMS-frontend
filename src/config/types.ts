export type Variant = "ntu" | "abs";

export interface Capabilities {
  readonly variant: Variant;
  readonly opticalTabs: readonly string[];
  readonly opticalProperties: readonly string[];
  readonly ntuCommands: boolean;
}

export interface Brand {
  readonly name: string;
  readonly logo: { readonly light: string; readonly dark: string };
}

export interface Connection {
  readonly origin: string;
  readonly wsApi: string;
  readonly debugWsTelemetry: boolean;
}
