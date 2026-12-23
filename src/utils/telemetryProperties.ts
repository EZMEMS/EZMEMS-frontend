export const allTelemetry = [
  "PRS",
  "FLW",
  "EC",
  "PH",
  "TEMP",
  "ACC",
  "T90IR",
  "T90VS",
  "TDBK",
  "TDIR",
  "TDVS",
  "TDUV",
  "ABS",
  "T90",
  "UV",
] as const;
export type Property = (typeof allTelemetry)[number];
export function isTelemetryProperty(value: unknown): value is Property {
  return typeof value === "string" && (allTelemetry as readonly string[]).includes(value);
}
