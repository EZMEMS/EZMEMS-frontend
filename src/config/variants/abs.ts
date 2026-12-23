import type { Capabilities } from "../types";

export default {
  variant: "abs",
  opticalTabs: ["ABS", "T90"],
  opticalProperties: ["ABS", "T90", "UV"],
  ntuCommands: false,
} as const satisfies Capabilities;
