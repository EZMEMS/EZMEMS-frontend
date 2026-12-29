import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { loadProfile } from "./cfg/profile.ts";

export default defineConfig(({ mode }) => {
  const profile = loadProfile(mode, process.env);
  return {
    plugins: [react()],
    envDir: false,
    envPrefix: [],
    define: {
      __ROOT_PLACE_NAME__: JSON.stringify(profile.rootName),
      __TELEMETRY__: JSON.stringify(profile.telemetry),
      __CONNECTION__: JSON.stringify(profile.connection),
    },
    resolve: {
      alias: {
        "@optical-view": resolve(
          import.meta.dirname,
          "src/components/Telemetry",
          profile.variant === "ntu" ? "TurbidityView.tsx" : "SpectrumView.tsx",
        ),
        "@selected-brand": resolve(import.meta.dirname, "src/config/brands", profile.brand + ".ts"),
        "@selected-variant": resolve(
          import.meta.dirname,
          "src/config/variants",
          profile.variant + ".ts",
        ),
      },
    },
    server: { host: "localhost", port: 9202, strictPort: true },
    build: { assetsInlineLimit: 0 },
    test: {
      // Each file creates an isolated jsdom worker. Bound concurrent cold starts on Windows.
      maxWorkers: 3,
      include: ["tests/unit/**/*.test.{ts,tsx}"],
      environment: "jsdom",
      setupFiles: ["./tests/setup.ts"],
      restoreMocks: true,
      unstubGlobals: true,
    },
  };
});
