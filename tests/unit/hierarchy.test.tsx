import { Profiler, StrictMode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Link } from "react-router-dom";
import { it, expect, vi, afterEach } from "vitest";
import { AuthProvider } from "../../src/context/AuthContext";
import { UserContext } from "../../src/UserContext";
import { WSMgr, DeviceControls, useSocketSession } from "../../src/components/WSMgr";
import { HierarchyTree } from "../../src/components/HierarchyTree/HierarchyTree";
import { mockSockets } from "./mockSockets";
import * as hierarchy from "../../src/utils/hierarchy";
import { connectivityRows } from "../../src/utils/connectivity";
import { deviceMgmtSvc } from "../../src/svc/deviceMgmt";

afterEach(() => vi.restoreAllMocks());
const assets = [
  { id: 1, name: "Factory" },
  { id: "2", name: "Line", parentId: 1 },
];
const station = { id: "001", parentId: 2 };
function fixture() {
  const sockets = mockSockets();
  const renderCount = vi.fn();
  let owner: ReturnType<typeof useSocketSession>;
  function Probe() {
    owner = useSocketSession();
    return (
      <DeviceControls boardId="001">
        <button>Command</button>
      </DeviceControls>
    );
  }
  const mount = () =>
    render(
      <StrictMode>
        <MemoryRouter>
          <AuthProvider>
            <UserContext.Provider value={{ sessionUUID: "fixture", sensorTypes: null, errors: {} }}>
              <WSMgr>
                <Link to="/refresh">Refresh</Link>
                <Probe />
                <Profiler id="tree" onRender={renderCount}>
                  <HierarchyTree />
                </Profiler>
              </WSMgr>
            </UserContext.Provider>
          </AuthProvider>
        </MemoryRouter>
      </StrictMode>,
    );
  return { ...sockets, mount, renderCount, session: () => owner! };
}
function respond(boards: unknown[]) {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ data: { assetHierarchy: assets } }))
    .mockResolvedValueOnce(Response.json({ data: { boards } }));
}
it("preserves server order, nested groups, missing parents, exact ids and unassigned last", () => {
  const stations = [{ id: "1", parentId: null }, station, { id: "AbCD", parentId: 44 }];
  const root = hierarchy.buildDevicesHierarchy({ assets, stations }, "");
  expect(root.children).toMatchObject([
    { name: "Factory", children: [{ name: "Line", children: [station] }] },
    stations[2],
    stations[0],
  ]);
  expect(hierarchy.buildDevicesHierarchy({ assets, stations }, "bc").children).toHaveLength(2);
  expect(hierarchy.sensorName(0xffffffff)).toBe("No sensor found");
  expect(hierarchy.sensorName(15)).toBe("0000000F");
});
it("handles HTTP failure and rejects numeric board IDs without fabricating a selection", async () => {
  const f = fixture();
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({}, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ data: { boards: [station] } }));
  f.mount();
  await waitFor(() =>
    expect(screen.getByRole("complementary").getAttribute("aria-busy")).toBe("false"),
  );
  expect(screen.queryByText("001")).toBeNull();
  expect(f.session().getConnections().requestedBoard).toBeNull();
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ data: { boards: [{ id: 1 }] } }));
  await expect(deviceMgmtSvc.getMyBoards("", new AbortController().signal)).rejects.toMatchObject({
    kind: "invalid-response",
  });
});
it("selects without a report, gates visible controls, ignores replaced responses and clears removed boards", async () => {
  const f = fixture();
  respond([station, { id: "1" }]);
  f.mount();
  await screen.findByText("001");
  expect(fetch).toHaveBeenCalledTimes(2);
  const c = f.connectivity[0]!,
    l = f.live[0]!;
  act(() => {
    c.open();
    l.open();
  });
  expect(c.sent).toEqual(['["001","1"]']);
  expect(l.sent).toEqual([]);
  for (const id of ["001", "1", "001", "001"]) fireEvent.click(screen.getByText(id));
  expect(l.sent).toEqual(['{"boardId":"001"}', '{"boardId":"1"}', '{"boardId":"001"}']);
  expect(screen.queryByText("Command")).toBeNull();
  const now = Date.now();
  const wire = { BOARD_ID: "001", ts: now, SENSOR_CONNECTED: true, SENSOR_ID: 42 };
  act(() =>
    c.receive({
      boardInfo: [
        wire,
        { BOARD_ID: "recent", ts: now - 120000 },
        { BOARD_ID: "old", ts: now - 7 * 86400000 },
      ],
    }),
  );
  expect(screen.getByText("recent")).toBeTruthy();
  expect(screen.queryByText("old")).toBeNull();
  expect(screen.getByText("Command")).toBeTruthy();
  act(() => c.receive({ boardInfo: [{ ...wire, SENSOR_CONNECTED: false }] }));
  expect(screen.queryByText("Command")).toBeNull();
  expect(f.session().getTelemetry().selection?.boardId).toBe("001");
  let resolve!: (response: Response) => void;
  const delayed = new Promise<Response>((done) => {
    resolve = done;
  });
  vi.mocked(fetch)
    .mockReturnValueOnce(delayed)
    .mockResolvedValueOnce(Response.json({ data: { boards: [station] } }));
  fireEvent.click(screen.getByText("Refresh"));
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(4));
  respond([{ id: "1" }]);
  fireEvent.click(screen.getByText("Refresh"));
  await waitFor(() => expect(screen.queryByText("001")).toBeNull());
  await act(async () => resolve(Response.json({ data: { assetHierarchy: assets } })));
  expect(screen.queryByText("001")).toBeNull();
  expect(f.session().getConnections().requestedBoard).toBeNull();
  expect(f.session().getTelemetry().selection).toBeNull();
});
it("measures hierarchy commits and builds during live traffic and changing receipts", async () => {
  const f = fixture();
  const build = vi.spyOn(hierarchy, "buildDevicesHierarchy");
  respond([station]);
  f.mount();
  await screen.findByText("001");
  const c = f.connectivity[0]!,
    l = f.live[0]!;
  act(() => {
    c.open();
    l.open();
  });
  fireEvent.click(screen.getByText("001"));
  const before = f.renderCount.mock.calls.length;
  const initial = build.mock.calls.length;
  for (let i = 0; i < 200; i++)
    act(() =>
      l.receive({
        BOARD_ID: "001",
        UT64: i * 1000,
        ts: i,
        propNames: ["TEMP", "PH"],
        TEMP: i,
        PH: 7,
      }),
    );
  expect(f.session().getTelemetry().updatedTS).toBeGreaterThan(0);
  expect(f.renderCount).toHaveBeenCalledTimes(before);
  const now = Date.now();
  for (let i = 0; i < 20; i++)
    act(() =>
      c.receive({ boardInfo: [{ BOARD_ID: "001", ts: now + i, SENSOR_CONNECTED: i % 2 === 0 }] }),
    );
  expect(f.renderCount).toHaveBeenCalledTimes(before + 20);
  expect(build).toHaveBeenCalledTimes(initial);
  expect(fetch).toHaveBeenCalledTimes(2);
});
it("counts a 5000-station hierarchy once per station across 50 groups", () => {
  const assets = Array.from({ length: 50 }, (_, i) => ({ name: "Group " + i, id: i + 1 }));
  const stations = Array.from({ length: 5000 }, (_, i) => ({
    id: String(i).padStart(8, "0"),
    parentId: (i % 50) + 1,
  }));
  const root = hierarchy.buildDevicesHierarchy({ assets, stations }, "");
  const reports = connectivityRows(
    {
      boardInfo: stations.map(({ id }, i) => ({
        BOARD_ID: id,
        ts: 1,
        SENSOR_CONNECTED: i % 2 === 0,
      })),
    },
    1,
  );
  const totals = hierarchy.indicators(root, new Map(reports.map((row) => [row.boardId, row])));
  expect(totals.size).toBe(51);
  expect(totals.get(root)).toEqual({ CONNECTED: 2500, OUTSERTED: 2500 });
});
