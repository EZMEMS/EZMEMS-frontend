import type { Capabilities } from "../types";

export default {
  variant: "ntu",
  opticalTabs: ["turb90", "turbD", "turb180"],
  opticalProperties: ["T90IR", "T90VS", "TDBK", "TDIR", "TDVS", "TDUV"],
  ntuCommands: true,
} as const satisfies Capabilities;
