import { describe, expect, it } from "vitest";
import { loadProfile, parseProfile, selectBrand, selectVariant } from "../../cfg/profile";
import ntu from "../../src/config/variants/ntu";
import abs from "../../src/config/variants/abs";
import standard from "../../src/config/brands/default";
import renolit from "../../src/config/brands/renolit";

describe("build selections", () => {
  it("defaults to NTU and accepts the legacy Absorbance spelling", () => {
    expect(selectVariant()).toBe("ntu");
    expect(selectVariant(" Absorbance ")).toBe("abs");
    expect(selectVariant("absorbance")).toBe("abs");
    for (const value of ["", "ABS", "NTU", "other"]) {
      expect(() => selectVariant(value)).toThrow(/APP_VARIANT/);
    }
  });

  it("separates optical capabilities without inferring hardware", () => {
    expect(ntu.opticalTabs).toEqual(["turb90", "turbD", "turb180"]);
    expect(ntu.opticalProperties).toHaveLength(6);
    expect(ntu.ntuCommands).toBe(true);
    expect(abs.opticalTabs).toEqual(["ABS", "T90"]);
    expect(abs.opticalProperties).toEqual(["ABS", "T90", "UV"]);
    expect(abs.ntuCommands).toBe(false);
  });

  it.each([
    ["build_onprem", "ntu"],
    ["build_onprem_abs", "abs"],
  ])("keeps branding independent for %s", (mode, variant) => {
    for (const brand of ["default", "renolit"]) {
      expect(loadProfile(mode, { APP_BRAND: brand })).toEqual({
        variant,
        brand,
        rootName: "Root",
        telemetry: {
          liveTimeline: { mode: "continuous", delayMs: 3000 },
          alertHighlightMs: 15000,
          opticalPersistenceMs: 180000,
        },
        connection: {
          pollMs: 10000,
          offlineMs: 120000,
          origin: "",
          wsApi: "/api",
          debugWsTelemetry: false,
        },
      });
    }
    expect(loadProfile(mode, { ROOT_PLACE_NAME: " Factory " }).rootName).toBe("Factory");
    expect(loadProfile(mode, {}).brand).toBe("default");
  });

  it("selects a build-wide timeline and wavelength lifetime", () => {
    for (const delayMs of [0, 1250])
      expect(
        loadProfile("production", {
          LIVE_TIMELINE_MODE: "freeze",
          LIVE_TIMELINE_DELAY_MS: String(delayMs),
          OPTICAL_PERSISTENCE_MS: "60000",
        }).telemetry,
      ).toEqual({
        alertHighlightMs: 15000,
        liveTimeline: { mode: "freeze", delayMs },
        opticalPersistenceMs: 60000,
      });
    for (const [key, value] of [
      ["LIVE_TIMELINE_MODE", "local"],
      ["LIVE_TIMELINE_DELAY_MS", "-1"],
      ["LIVE_TIMELINE_DELAY_MS", "1.5"],
      ["OPTICAL_PERSISTENCE_MS", "0"],
    ] as const)
      expect(() => loadProfile("production", { [key]: value })).toThrow(key);
  });

  it("validates both connectivity durations at build time", () => {
    expect(
      loadProfile("production", { CONNECTIVITY_POLL_MS: "2500", CONNECTIVITY_OFFLINE_MS: "8000" })
        .connection,
    ).toMatchObject({ pollMs: 2500, offlineMs: 8000 });
    for (const key of ["CONNECTIVITY_POLL_MS", "CONNECTIVITY_OFFLINE_MS"]) {
      for (const value of ["", "0", "-1", "3.5", "2147483648", "x"])
        expect(() => loadProfile("production", { [key]: value })).toThrow(key);
    }
  });

  it("uses distinct theme assets for each brand", () => {
    const logos = [standard.logo.light, standard.logo.dark, renolit.logo.light, renolit.logo.dark];
    expect(new Set(logos).size).toBe(4);
    expect(renolit.logo.dark).toContain("logo.renolit.dark");
    expect(standard.logo.light).toContain("emLogoForLightBg");
    expect(() => selectBrand("../invalid")).toThrow(/APP_BRAND/);
  });

  it.each([
    ["development", "localhost:3000", "ntu"],
    ["onprem_abs", "localhost:3000", "abs"],
    ["onprem_local_vok", "192.168.203.37:3000", "ntu"],
    ["onprem_abs_local_vok", "192.168.203.37:3000", "abs"],
    ["onprem_remote_vok", "5.28.174.219:30003", "ntu"],
    ["onprem_local_panel_pc", "192.168.68.60:3000", "ntu"],
    ["build_onprem_debug", "web-api:3000", "ntu"],
    ["onprem_azure", "ezmems-phr-onp-sng.israelcentral.cloudapp.azure.com", "ntu"],
    ["build_onprem_azure", "ezmems-phr-onp-sng.israelcentral.cloudapp.azure.com", "ntu"],
  ])("loads %s with matching HTTP and WebSocket addresses", (mode, host, variant) => {
    const profile = loadProfile(mode, {});
    expect(profile.variant).toBe(variant);
    expect(profile.connection.origin).toBe("http://" + host);
    expect(profile.connection.wsApi).toBe("ws://" + host + "/api");
  });

  it("allows only public configuration and derives secure sockets", () => {
    const profile = parseProfile({
      BE_URL: "https://lan.example:8080",
      VITE_PRIVATE: "do-not-bundle",
    });
    expect(profile.connection.wsApi).toBe("wss://lan.example:8080/api");
    expect(JSON.stringify(profile)).not.toContain("do-not-bundle");
    expect(loadProfile("production", {}).connection.origin).toBe("");
    expect(() => loadProfile("../onprem", {})).toThrow();
    expect(() => parseProfile({})).toThrow(/BE_URL/);
    expect(() => parseProfile({ BE_URL: "", DEBUG_WS_TELEMETRY: "1" })).toThrow();
  });

  it.each([
    "ftp://host",
    "http://a:b@host",
    "https://host/api",
    "https://host?q=1",
    "https://host#hash",
    "//invalid",
    "http://host:99999",
  ])("rejects an unsafe or invalid origin %s", (BE_URL) => {
    expect(() => parseProfile({ BE_URL })).toThrow(/BE_URL/);
  });
});
