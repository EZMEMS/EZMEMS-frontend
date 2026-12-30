import { StrictMode } from "react";
import { act, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import {
  WSMgr,
  useSocketSession,
  useBoardReports,
  useConnections,
  useTelemetryState,
} from "../../src/components/WSMgr";
import { AuthProvider } from "../../src/context/AuthContext";
import { onPrem } from "../../src/context/onPrem";
import { UserContext, UserContextProvider } from "../../src/UserContext";
import { mockSockets } from "./mockSockets";

// Observe the real provider through a consumer where feature screens will mount.
let owner: ReturnType<typeof useSocketSession>;
let connections: ReturnType<typeof useConnections>;
let boards: ReturnType<typeof useBoardReports>;
let data: ReturnType<typeof useTelemetryState>;
const connectionRender = vi.fn();
function ConnectionProbe() {
  owner = useSocketSession();
  connections = useConnections();
  connectionRender();
  return null;
}
function DataProbe() {
  boards = useBoardReports();
  data = useTelemetryState();
  return null;
}
vi.mock("../../src/components/AppHeader/AppHeader", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/components/AppHeader/AppHeader")>();
  return {
    ...actual,
    AppHeader: () => (
      <>
        <actual.AppHeader />
        <ConnectionProbe />
        <DataProbe />
      </>
    ),
  };
});
afterEach(() => {
  vi.restoreAllMocks();
});

it("runs the real app with StrictMode and two authenticated sockets across unmount and remount", async () => {
  const { paths, sockets } = mockSockets();
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  const visibility = vi.spyOn(document, "addEventListener");
  const clear = vi.spyOn(document, "removeEventListener");
  for (let i = 0; i < 2; i++) {
    vi.mocked(fetch).mockImplementation(async (request) => {
      const path = new URL(String(request), location.href).pathname;
      const reply = (data: unknown) => Response.json({ data });
      switch (path) {
        case "/api/admin/getNewSessionUUID":
          return reply({ sessionUUID: "test-" + i });
        case "/api/admin/getSensorTypes":
          return reply({});
        case "/api/admin/getSensorGroupHierarchyById":
          return reply({ assetHierarchy: [{ id: 1, name: "Plant", parentPlaceId: null }] });
        case "/api/admin/getMyBoards":
          return reply({ boards: [{ id: "001", parentId: 1 }] });
        case "/api/markers/getMarkers":
          return reply([]);
        case "/api/telemetry/get":
          return Response.json({ results: {} });
        default:
          throw Error("Unexpected bootstrap call");
      }
    });
    const ui = render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    await waitFor(() => expect(sockets).toHaveLength(2 * i + 2));
    expect(paths.slice(i * 2)).toEqual([
      "/api/telemetry/connectivity/test-" + i,
      "/api/telemetry/live/test-" + i,
    ]);
    const c = sockets[2 * i]!,
      l = sockets[2 * i + 1]!;
    act(() => {
      owner!.setMembers(["001"]);
      owner!.selectBoard("001");
      c.open();
      l.open();
    });
    expect(c.sent).toEqual(["[]"]);
    expect(l.sent).toEqual(['{"boardId":"001"}']);
    expect(owner!.getConnections().sentBoardId).toBe("001");
    await waitFor(() => expect(connections?.sentBoardId).toBe("001"));
    const base = Date.now() - 4000;
    const before = connectionRender.mock.calls.length;
    act(() => {
      c.receive({ boardInfo: [{ BOARD_ID: "001", ts: Date.now(), SENSOR_CONNECTED: true }] });
      for (const UT64 of [0, 100])
        l.receive({
          BOARD_ID: "001",
          propNames: ["TEMP", "PH"],
          TEMP: 0,
          PH: 6,
          UT64: base + UT64,
          ts: 100 - UT64,
        });
    });
    expect(connectionRender).toHaveBeenCalledTimes(before);
    expect(boards?.get("001")?.fresh).toBe(true);
    await waitFor(() => expect(data?.latestLiveTime).toBe(base + 100));
    expect(owner!.read({ boardId: "001" }, "TEMP").raw[0]?.receivedAt).toBe(0);
    act(() => l.disconnect());
    expect(owner!.getConnections().sentBoardId).toBeNull();
    await waitFor(() => expect(connections?.sentBoardId).toBeNull());
    expect(boards?.get("001")?.sensorConnected).toBe(true);
    ui.unmount();
    expect(sockets.every((ws) => !ws.handlers && ws.readyState === 3)).toBe(true);
  }
  for (const [type, handler] of add.mock.calls) {
    if (["online", "offline", "pageshow", "storage"].includes(type))
      expect(remove).toHaveBeenCalledWith(type, handler);
  }
  for (const [type, handler] of visibility.mock.calls) {
    if (type === "visibilitychange") expect(clear).toHaveBeenCalledWith(type, handler);
  }
  const calls = vi
    .mocked(fetch)
    .mock.calls.map(([url]) => new URL(String(url), location.href).pathname);
  for (const operation of [
    "getNewSessionUUID",
    "getSensorTypes",
    "getMyBoards",
    "getSensorGroupHierarchyById",
  ])
    expect(calls.filter((p) => p === "/api/admin/" + operation)).toHaveLength(2);
});
it("suspends without auth or session and closes superseded session sockets", async () => {
  const { sockets, paths } = mockSockets();
  const denied = { ...onPrem, isAuthenticated: false };
  function tree(sessionUUID: string | null, allowed = true) {
    return (
      <StrictMode>
        <AuthProvider adapter={allowed ? onPrem : denied}>
          <UserContext.Provider value={{ sessionUUID, sensorTypes: null, errors: {} }}>
            <WSMgr>
              <ConnectionProbe />
            </WSMgr>
          </UserContext.Provider>
        </AuthProvider>
      </StrictMode>
    );
  }
  const ui = render(tree(null));
  await act(async () => ui.rerender(tree("a", false)));
  expect(sockets).toHaveLength(0);
  await act(async () => ui.rerender(tree("a")));
  const stale = sockets[0]!.onopen!;
  await act(async () => ui.rerender(tree("b")));
  expect(paths).toHaveLength(4);
  expect(sockets[0]!.handlers + sockets[1]!.handlers).toBe(0);
  act(() => stale());
  expect(connections?.connectivity.phase).toBe("connecting");
  ui.rerender(tree("b", false));
  expect(sockets.every((ws) => ws.readyState === 3)).toBe(true);
  expect(owner).toBeNull();
});

it("never requests new credentials for the previous adapter's session", async () => {
  const { paths, sockets } = mockSockets();
  const next = { ...onPrem, getAccessTokenSilently: vi.fn(onPrem.getAccessTokenSilently) };
  for (const id of ["original", "replacement"])
    vi.mocked(fetch)
      .mockResolvedValueOnce(Response.json({ data: { sessionUUID: id } }))
      .mockResolvedValueOnce(Response.json({ data: {} }));
  function tree(adapter: typeof onPrem) {
    return (
      <AuthProvider adapter={adapter}>
        <UserContextProvider>
          <WSMgr>
            <ConnectionProbe />
          </WSMgr>
        </UserContextProvider>
      </AuthProvider>
    );
  }
  const ui = render(tree(onPrem));
  await waitFor(() => expect(paths).toHaveLength(2));
  ui.rerender(tree(next));
  expect(owner).toBeNull();
  expect(sockets.every((socket) => socket.handlers === 0)).toBe(true);
  await waitFor(() => expect(paths).toHaveLength(4));
  expect(paths.slice(2)).toEqual([
    "/api/telemetry/connectivity/replacement",
    "/api/telemetry/live/replacement",
  ]);
  expect(next.getAccessTokenSilently).toHaveBeenCalledTimes(2);
  ui.unmount();
});
