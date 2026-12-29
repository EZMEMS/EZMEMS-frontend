import type { Property } from "./telemetryProperties";
export const propertyByParam = {
  PRS: "PRS",
  FLW: "FLW",
  EC: "EC",
  PH: "PH",
  TEMP: "TEMP",
  TURB1: "T90IR",
  TURB2: "T90VS",
  TURB3: "TDBK",
  TURB4: "TDIR",
  TURB5: "TDVS",
  TURB6: "TDUV",
  ABS: "ABS",
  T90: "T90",
  UV: "UV",
} as const satisfies Record<string, Property>;
export type Parameter = keyof typeof propertyByParam;
export const paramByProperty = Object.fromEntries(
  Object.entries(propertyByParam).map(([key, value]) => [value, key]),
) as Record<Exclude<Property, "ACC">, Parameter>;
export const properties = [...Object.values(propertyByParam), "ACC"] as const;
export const uv = ["UV-C", "UV-B", "UV-A"] as const;
export const uvRanges = { "UV-C": "240-280", "UV-B": "280-315", "UV-A": "315-410" } as const;
export const wavelengths = [415, 445, 480, 515, 555, 590, 630, 680, 880] as const;
export const channels = [...uv, ...wavelengths] as const;
export type Channel = (typeof channels)[number];
export const units = {
  PRS: ["mBar", "Bar", "PSI"],
  FLW: ["L/min", "mL/min", "gpm"],
  TEMP: ["°C", "°F"],
  EC: ["mS/cm", "S/cm", "µS/cm"],
  PH: ["pH"],
  pH: ["pH"],
  turb90: ["NTU"],
  turb180: ["NTU"],
  turbD: ["AU"],
  TURB1: ["NTU"],
  TURB2: ["NTU"],
  TURB3: ["NTU"],
  TURB4: ["AU"],
  TURB5: ["AU"],
  TURB6: ["AU"],
  TDS: ["ppm"],
  ORP: ["mV"],
  FC: ["mg/L"],
  ABS: ["AU"],
  T90: ["NTU"],
} as const;
export type Units = { [K in keyof typeof units]?: (typeof units)[K][number] };
export function metricUnit(p: Property, units: Units) {
  if (p === "ACC" || p === "UV") return undefined;
  return units[paramByProperty[p] as keyof Units];
}
export const initialUnits = Object.fromEntries(
  Object.entries(units).map(([id, list]) => [id, list[0]]),
) as Required<Units>;
export const maxDecimals = {
  mBar: 0,
  Bar: 3,
  PSI: 0,
  "°C": 1,
  "°F": 1,
  "L/min": 3,
  gpm: 3,
  "mS/cm": 2,
  "S/cm": 2,
  "µS/cm": 0,
  pH: 2,
  NTU: 2,
  AU: 2,
  ppm: 0,
  mV: 0,
  "mg/L": 1,
} as const;

export type Basic = "TEMP" | "PRS" | "FLW" | "EC" | "pH";
export function isBasic(id: TabId): id is Basic {
  return basic.some(([, tab]) => tab === id);
}
type Optical = "turb90" | "turb180" | "turbD" | "ABS" | "T90";
export type TabId = Basic | Optical | "grid" | "compact" | "list";
type Graph = readonly [Exclude<Parameter, "UV">, Basic | Optical, string, string?];
const basic = [
  ["TEMP", "TEMP", "Temperature"],
  ["PRS", "PRS", "Pressure"],
  ["FLW", "FLW", "Flow"],
  ["EC", "EC", "EC"],
  ["PH", "pH", "pH"],
] as const satisfies readonly Graph[];
export function registry(
  optics: readonly Graph[],
  opticalTabs: readonly (readonly [Optical, string])[],
  listOptics: Partial<Record<Property, string>> = {},
) {
  const graphs = [...basic, ...optics].map(([param, tab, title, subtitle]: Graph) => ({
    param,
    tab,
    title,
    subtitle,
  }));
  const compact = [basic[1], basic[0], basic[3], basic[2], basic[4], ...optics].map(([param]) =>
    graphs.find((g) => g.param === param)!,
  );
  const params: Parameter[] = [
    ...basic.map(([id]) => id),
    ...optics.map(([id]) => id).filter((id) => id !== "ABS" && id !== "T90"),
    "ABS",
    "T90",
    "UV",
  ];
  function tab(
    id: TabId,
    title: string,
    parameters: Parameter[] = graphs.filter((g) => g.tab === id).map((g) => g.param),
  ) {
    return { id, title, parameters, properties: parameters.map((p) => propertyByParam[p]) };
  }
  const tabs = [
    tab("grid", "Grid view", params),
    tab("compact", "Compact view", params),
    tab("list", "List view", params),
    ...[basic[1], basic[2], basic[0], basic[3], basic[4]].map(([, id, title]) => tab(id, title)),
    ...opticalTabs.map(([id, title]) => tab(id, title)),
  ];
  function legend(enabled?: boolean) {
    const flags: Partial<Record<Parameter, boolean>> = {};
    graphs.forEach(({ param }, index) => {
      flags[param] = enabled ?? index < 3;
    });
    return { ...flags, updated: null };
  }
  function tabFlags(enabled: boolean) {
    const flags: Partial<Record<TabId, boolean>> = {};
    for (const graph of graphs) flags[graph.tab] = enabled;
    return flags;
  }
  return {
    graphs,
    listColors: {
      TEMP: "#8a2be2",
      PRS: "#ff41d5",
      FLW: "#7765ff",
      EC: "#c1ff12",
      PH: "#1de4bd",
      ...listOptics,
    } as Partial<Record<Property, string>>,
    compact,
    tabs,
    legend,
    tabFlags,
    spectra: graphs.filter((g) => g.param === "ABS" || g.param === "T90"),
  };
}
