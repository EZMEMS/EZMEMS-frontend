import { registry } from "../../utils/registry";
import type { Capabilities } from "../types";

export default {
  flowField: "FLW_MEAN",
  telemetry: registry(
    [
      ["ABS", "ABS", "Absorbance Spectrum"],
      ["T90", "T90", "Turbidity Spectrum"],
    ],
    [
      ["ABS", "Absorbance Spectrum"],
      ["T90", "Turbidity Spectrum"],
    ],
  ),
  variant: "abs",
  opticalTabs: ["ABS", "T90"],
  opticalProperties: ["ABS", "T90", "UV"],
  ntuCommands: false,
  opticalOffsets: {},
  opticalPriming: [],
} as const satisfies Capabilities;
