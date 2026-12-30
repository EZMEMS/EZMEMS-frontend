import { mockSockets } from "./mockSockets";
import { StrictMode } from "react";
import { render, screen, renderHook, fireEvent, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { config } from "../../src/config";
import { AuthProvider, useAuth } from "../../src/context/AuthContext";
import { UserContextProvider, useUser } from "../../src/UserContext";
import { generalSvc } from "../../src/svc/general";

it("allows on-premises access without login and permits a replacement adapter", async () => {
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  expect(result.current.isAuthenticated).toBe(true);
  expect(result.current.can("/device-manager")).toBe(true);
  expect(Boolean(await result.current.getAccessTokenSilently())).toBe(true);
  const adapter = { isAuthenticated: false, can: () => false, getAccessTokenSilently: vi.fn() };
  const denied = renderHook(useAuth, {
    wrapper: ({ children }) => (
      <AuthProvider adapter={adapter}>
        <UserContextProvider>{children}</UserContextProvider>
      </AuthProvider>
    ),
  });
  expect(denied.result.current.can("/device-manager")).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
});

it("initializes one session and one independent sensor lookup even with StrictMode", async () => {
  const request = vi.mocked(fetch);
  request
    .mockResolvedValueOnce(Response.json({ data: { sessionUUID: "fixture-session" } }))
    .mockResolvedValueOnce(Response.json({ data: { "1": { name: "test" } } }));
  const { result, unmount } = renderHook(useUser, {
    wrapper: ({ children }) => (
      <StrictMode>
        <AuthProvider>
          <UserContextProvider>{children}</UserContextProvider>
        </AuthProvider>
      </StrictMode>
    ),
  });
  await waitFor(() => expect(result.current.sessionUUID).toBe("fixture-session"));
  expect(result.current.sensorTypes).toEqual({ "1": { name: "test" } });
  expect(
    request.mock.calls.map(([path]) => new URL(String(path), "http://localhost").pathname),
  ).toEqual(["/api/admin/getNewSessionUUID", "/api/admin/getSensorTypes"]);
  for (const [, init] of request.mock.calls) {
    expect(init?.method).toBe("GET");
    expect(new Headers(init?.headers).has("authorization")).toBe(true);
  }
  unmount();
  expect(request.mock.calls.every(([, init]) => init?.signal?.aborted)).toBe(true);
});

it("retains sensor types when the session response is malformed", async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ data: {} }))
    .mockResolvedValueOnce(Response.json({ data: [] }));
  const { result } = renderHook(useUser, {
    wrapper: ({ children }) => (
      <AuthProvider>
        <UserContextProvider>{children}</UserContextProvider>
      </AuthProvider>
    ),
  });
  await waitFor(() => expect(result.current.errors.session?.kind).toBe("invalid-response"));
  expect(result.current.sessionUUID).toBeNull();
  expect(result.current.sensorTypes).toEqual([]);
});

it("keeps GET and POST response envelopes distinct and preserves server errors", async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ data: 0 }))
    .mockResolvedValueOnce(Response.json({ ok: true }))
    .mockResolvedValueOnce(Response.json({ data: false }))
    .mockResolvedValueOnce(Response.json({ reason: "fixture" }, { status: 409 }));
  expect(await generalSvc.getSvc("", "/api/read")).toBe(0);
  expect(await generalSvc.postSvc({}, "", "/api/read")).toEqual({ ok: true });
  expect(await generalSvc.postSvc({}, "", "/api/read")).toBe(false);
  await expect(generalSvc.postSvc({}, "", "/api/read")).rejects.toMatchObject({
    kind: "http",
    status: 409,
    payload: { reason: "fixture" },
  });
});

it("ignores URL brand segments, switches original logos and persists theme", async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ data: { sessionUUID: "session" } }))
    .mockResolvedValueOnce(Response.json({ data: {} }));
  localStorage.setItem("IS_DARK_THEME", "false");
  const { brand } = config;
  window.location.hash = brand.name === "Renolit" ? "#/default/telemetry" : "#/renolit/telemetry";
  mockSockets();
  render(<App />);
  expect(screen.getByRole("img", { name: brand.name }).getAttribute("src")).toBe(brand.logo.light);
  const link = screen.getByRole("link", { name: "Telemetry" });
  expect(link.getAttribute("href")).toBe("#/telemetry");
  await waitFor(() => expect(window.location.hash).toBe("#/telemetry"));
  expect(screen.getByRole("link", { name: "Home" }).getAttribute("href")).toBe("#/telemetry");
  await waitFor(() => expect(link.getAttribute("aria-current")).toBe("page"));
  fireEvent.click(screen.getByRole("button", { name: "Dark theme" }));
  expect(screen.getByRole("img").getAttribute("src")).toBe(brand.logo.dark);
  expect(localStorage.getItem("IS_DARK_THEME")).toBe("true");
});
