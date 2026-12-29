import brand from "@selected-brand";
import capabilities from "@selected-variant";

export const config = {
  brand,
  rootName: __ROOT_PLACE_NAME__,
  capabilities,
  connection: __CONNECTION__,
  ...__TELEMETRY__,
  api: {
    history: "/api/telemetry/get",
    live: "telemetry/live",
    connectivity: "telemetry/connectivity",
    queryLimit: 1000,
    exportLimit: 500000,
    initialPeriodMs: 30000,
  },
} as const;
