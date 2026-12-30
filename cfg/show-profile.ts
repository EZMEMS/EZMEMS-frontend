import { loadProfile } from "./profile.ts";

const mode = process.argv[2] ?? "onprem";
const { variant, brand, rootName, connection, telemetry } = loadProfile(mode, process.env);
const { origin, wsApi, pollMs, offlineMs } = connection;
console.log({
  mode,
  variant,
  brand,
  rootName,
  backend: origin || "same origin",
  wsApi,
  pollMs,
  offlineMs,
  ...telemetry,
});
