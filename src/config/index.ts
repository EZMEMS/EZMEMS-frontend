import brand from "@selected-brand";
import capabilities from "@selected-variant";

export const config = {
  brand,
  capabilities,
  connection: __CONNECTION__,
  api: {
    history: "/api/telemetry/get",
    live: "telemetry/live",
    connectivity: "telemetry/connectivity",
    pollingMs: 5000,
    queryLimit: 1000,
    initialPeriodMs: 30000,
  },
} as const;
