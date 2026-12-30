import js from "@eslint/js";
import ts from "typescript-eslint";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig(
  globalIgnores([
    "dist/",
    ".toolchain/",
    ".npm-cache/",
    "coverage/",
    "playwright-report/",
    "review/",
    "test-results/",
  ]),
  js.configs.recommended,
  ts.configs.recommended,
  { files: ["src/**/*.{ts,tsx}"], rules: { "no-eval": "error", "no-console": "error" } },
  prettier,
);
