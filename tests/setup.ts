import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw new Error("Unexpected network request");
    }),
  );
  vi.stubGlobal(
    "WebSocket",
    class {
      constructor() {
        throw new Error("Unexpected socket connection");
      }
    },
  );
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});
