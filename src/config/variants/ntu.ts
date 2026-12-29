import { registry } from "../../utils/registry";
import type { Capabilities } from "../types";

export default {
  flowField: "FLW_MEAN",
  telemetry: registry(
    [
      ["TURB1", "turb90", "Turbidity 90°", "880 NM"],
      ["TURB2", "turb90", "Turbidity 90°", "465 NM"],
      ["TURB3", "turb180", "Turbidity 180°", "880 NM"],
      ["TURB4", "turbD", "Direct", "880 NM"],
      ["TURB5", "turbD", "Direct", "465 NM"],
      ["TURB6", "turbD", "Direct", "280 NM"],
    ],
    [
      ["turb90", "Turbidity 90°"],
      ["turbD", "Turbidity Direct"],
      ["turb180", "Turbidity Backscattered"],
    ],
    {
      T90IR: "#e12020",
      T90VS: "#0022ff",
      TDBK: "#8f0303",
      TDIR: "#f7ce46",
      TDVS: "#7dfb7a",
      TDUV: "#8a2be2",
    },
  ),
  variant: "ntu",
  opticalTabs: ["turb90", "turbD", "turb180"],
  opticalProperties: ["T90IR", "T90VS", "TDBK", "TDIR", "TDVS", "TDUV"],
  ntuCommands: true,
  opticalOffsets: {
    T90IR: [0, 6000, 0],
    T90VS: [0, 6000, 0],
    TDBK: [0, 6000, 0],
    TDIR: [0, 3, 0],
    TDVS: [0, 3, 0],
    TDUV: [0, 3, 0],
  },
  opticalPriming: [
    {
      title: "Fill with DI Water",
      instruction: "Fill the sensor with DI water, then press Next.",
      seconds: 0,
      every: 0,
      metrics: [],
    },
    {
      title: "Turbidity and Absorbance priming",
      seconds: 60,
      every: 10,
      metrics: ["T90IR", "T90VS", "TDIR", "TDVS", "TDUV"],
    },
  ],
} as const satisfies Capabilities;
