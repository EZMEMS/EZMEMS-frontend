import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";
import type { Connection, Variant } from "../src/config/types";

type Env = Readonly<Record<string, string | undefined>>;

const brands = ["default", "renolit"] as const;
const profiles = [
  "onprem",
  "onprem_abs",
  "onprem_local_vok",
  "onprem_abs_local_vok",
  "onprem_remote_vok",
  "onprem_local_panel_pc",
  "onprem_azure",
  "build_onprem",
  "build_onprem_abs",
  "build_onprem_debug",
  "build_onprem_azure",
];

export function selectVariant(value?: string): Variant {
  if (value === undefined) return "ntu";
  if (value.trim().toLowerCase() === "absorbance") return "abs";
  throw new Error("APP_VARIANT must be omitted or set to Absorbance");
}

export function selectBrand(value = "default") {
  const brand = brands.find((name) => name === value);
  if (!brand) throw new Error("Unsupported APP_BRAND");
  return brand;
}

function duration(env: Env, key: string, fallback: number, allowZero = false) {
  const value = env[key];
  if (value === undefined) return fallback;
  if (allowZero && value === "0") return 0;
  if (!/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) throw new Error("Invalid " + key);
  return Number(value);
}

function connection(env: Env): Connection {
  const timing = {
    pollMs: duration(env, "CONNECTIVITY_POLL_MS", 10000),
    offlineMs: duration(env, "CONNECTIVITY_OFFLINE_MS", 120000),
  };
  const raw = env.BE_URL;
  const debug = env.DEBUG_WS_TELEMETRY ?? "false";
  if (debug !== "true" && debug !== "false") throw new Error("Invalid DEBUG_WS_TELEMETRY");
  if (raw === undefined) throw new Error("BE_URL is required (empty for same origin)");
  if (raw === "")
    return { ...timing, origin: "", wsApi: "/api", debugWsTelemetry: debug === "true" };

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid BE_URL");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    !/^https?:\/\/[^/?#@\\\s]+\/?$/.test(raw)
  ) {
    throw new Error("BE_URL must be a public HTTP(S) origin without credentials, path or query");
  }
  return {
    ...timing,
    origin: url.origin,
    wsApi: url.origin.replace(/^http/, "ws") + "/api",
    debugWsTelemetry: debug === "true",
  };
}

export function parseProfile(env: Env) {
  const mode = env.LIVE_TIMELINE_MODE ?? "continuous";
  if (mode !== "continuous" && mode !== "freeze") throw new Error("Invalid LIVE_TIMELINE_MODE");
  return {
    variant: selectVariant(env.APP_VARIANT),
    brand: selectBrand(env.APP_BRAND),
    rootName: env.ROOT_PLACE_NAME?.trim() || "Root",
    connection: connection(env),
    telemetry: {
      liveTimeline: { mode, delayMs: duration(env, "LIVE_TIMELINE_DELAY_MS", 3000, true) },
      alertHighlightMs: duration(env, "ALERT_HIGHLIGHT_MS", 15000),
      opticalPersistenceMs: duration(env, "OPTICAL_PERSISTENCE_MS", 180000),
    },
  };
}

export function loadProfile(mode: string, overrides: Env) {
  const profile =
    mode === "production"
      ? "build_onprem"
      : mode === "development" || mode === "test"
        ? "onprem"
        : mode;
  if (!profiles.includes(profile)) throw new Error("Unknown build profile");
  const env = parseEnv(readFileSync(join(import.meta.dirname, "env", profile + ".env"), "utf8"));
  for (const key of [
    "APP_VARIANT",
    "APP_BRAND",
    "ROOT_PLACE_NAME",
    "BE_URL",
    "DEBUG_WS_TELEMETRY",
    "CONNECTIVITY_POLL_MS",
    "CONNECTIVITY_OFFLINE_MS",
    "LIVE_TIMELINE_MODE",
    "LIVE_TIMELINE_DELAY_MS",
    "OPTICAL_PERSISTENCE_MS",
    "ALERT_HIGHLIGHT_MS",
  ]) {
    const value = overrides[key];
    if (value !== undefined) env[key] = value;
  }
  const result = parseProfile(env);
  if (profile.includes("_abs") && result.variant !== "abs") {
    throw new Error("Absorbance profile requires APP_VARIANT=Absorbance");
  }
  return result;
}
