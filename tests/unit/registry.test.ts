import { expect, it } from "vitest";
import abs from "../../src/config/variants/abs";
import ntu from "../../src/config/variants/ntu";
import {
  properties,
  propertyByParam,
  paramByProperty,
  channels,
  initialUnits,
} from "../../src/utils/registry";
import { allTelemetry, isTelemetryProperty } from "../../src/utils/telemetryProperties";
import dictionary from "../../docs/averaging-defaults.json";
it("routes dedicated NTU traces by property, wavelength, angle and measurement unit", () => {
  expect(
    ntu.telemetry.graphs
      .slice(5)
      .map((g) => [propertyByParam[g.param], g.tab, g.subtitle, initialUnits[g.param]]),
  ).toEqual([
    ["T90IR", "turb90", "880 NM", "NTU"],
    ["T90VS", "turb90", "465 NM", "NTU"],
    ["TDBK", "turb180", "880 NM", "NTU"],
    ["TDIR", "turbD", "880 NM", "AU"],
    ["TDVS", "turbD", "465 NM", "AU"],
    ["TDUV", "turbD", "280 NM", "AU"],
  ]);
});
it("retains full wire vocabulary and separates orientation", () => {
  expect(allTelemetry).toEqual(Object.keys(dictionary.properties));
  expect(new Set(properties)).toEqual(new Set(allTelemetry));
  for (const prop of properties)
    if (prop !== "ACC") expect(propertyByParam[paramByProperty[prop]]).toBe(prop);
  expect(channels).toEqual(["UV-C", "UV-B", "UV-A", 415, 445, 480, 515, 555, 590, 630, 680, 880]);
  expect(initialUnits.TURB3).toBe("NTU");
  expect(initialUnits.turbD).toBe("AU");
  for (const bad of [1, "TMP", "temp", " PH", "constructor", null])
    expect(isTelemetryProperty(bad)).toBe(false);
});
it.each([abs, ntu])(
  "orders $variant views, static queries and legends",
  ({ variant, telemetry: t, opticalTabs }) => {
    const isAbs = variant === "abs";
    const optical = isAbs ? ["ABS", "T90"] : ["TURB1", "TURB2", "TURB3", "TURB4", "TURB5", "TURB6"];
    expect(t.graphs.map((g) => g.param)).toEqual(["TEMP", "PRS", "FLW", "EC", "PH", ...optical]);
    expect(t.compact.map((g) => g.param)).toEqual(["PRS", "TEMP", "EC", "FLW", "PH", ...optical]);
    expect(t.tabs.map((g) => g.id)).toEqual([
      "grid",
      "compact",
      "list",
      "PRS",
      "FLW",
      "TEMP",
      "EC",
      "pH",
      ...opticalTabs,
    ]);
    expect(t.tabs[0]?.properties).toEqual([
      "TEMP",
      "PRS",
      "FLW",
      "EC",
      "PH",
      ...(isAbs ? [] : ["T90IR", "T90VS", "TDBK", "TDIR", "TDVS", "TDUV"]),
      "ABS",
      "T90",
      "UV",
    ]);
    expect(t.tabs.at(-2)?.properties).toEqual(isAbs ? ["ABS"] : ["TDIR", "TDVS", "TDUV"]);
    expect(Object.keys(t.legend()).filter((k) => Reflect.get(t.legend(), k))).toEqual([
      "TEMP",
      "PRS",
      "FLW",
    ]);
    expect(t.spectra).toHaveLength(isAbs ? 2 : 0);
    expect(t.tabFlags(true).turb90).toBe(isAbs ? undefined : true);
  },
);
