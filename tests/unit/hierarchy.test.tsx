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
import { boardApi } from "../../src/svc/boardApi";

afterEach(() => vi.restoreAllMocks());
const places = [
  { id: 0, name: "Factory", parentPlaceId: null, parentId: 33 },
  { id: "2", name: "Line", parentPlaceId: "0", parentId: 66 },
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
function respond(boards: unknown[], rows: unknown[] = places) {
  vi.mocked(fetch)
    .mockResolvedValueOnce(
      Response.json({
        data: {
          assetHierarchy: rows,
          places: [{ id: 1, name: "Incomplete", parentPlaceId: null }],
        },
      }),
    )
    .mockResolvedValueOnce(Response.json({ data: { boards } }));
}
it("orders nested Places, root members and unassigned stations without changing ids", () => {
  const stations = [
    { id: "1", placeId: null },
    { id: "001", placeId: 2 },
    { id: "AbCD", placeId: 0 },
  ];
  const root = hierarchy.buildTree([...places].reverse(), stations);
  expect(root.name).toBe("Factory");
  expect(root.children).toEqual([
    { ...places[1], children: [stations[1]] },
    stations[2],
    stations[0],
  ]);
  for (const id of [0, null, "15", 0xffffffff, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1])
    expect(hierarchy.sensorName(id)).toBe("No sensor found");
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
  await expect(boardApi.list("", new AbortController().signal)).rejects.toMatchObject({
    kind: "invalid-response",
  });
});
it("selects without a report, gates visible controls, ignores replaced responses and keeps discovered stations after membership removal", async () => {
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
  expect(c.sent).toEqual(["[]"]);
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
  expect(screen.getByText("old")).toBeTruthy();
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
  act(() => c.receive({ boardInfo: [wire] }));
  await waitFor(() => expect(screen.queryByText("Command")).toBeNull());
  await act(async () => resolve(Response.json({ data: { assetHierarchy: places } })));
  expect(screen.getByText("001")).toBeTruthy();
  expect(f.session().getConnections().requestedBoard).toBe("001");
  expect(f.session().getTelemetry().selection?.boardId).toBe("001");
  expect(f.session().canCommand("001")).toBe(false);
  act(() => c.receive({ boardInfo: [] }));
  expect(screen.queryByText("001")).toBeNull();
  expect(f.session().getConnections().requestedBoard).toBeNull();
});
it("measures hierarchy commits and builds during live traffic and changing receipts", async () => {
  const f = fixture();
  const build = vi.spyOn(hierarchy, "buildTree");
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
  const base = Date.now() - 204000;
  for (let i = 0; i < 200; i++)
    act(() =>
      l.receive({
        BOARD_ID: "001",
        UT64: base + i * 1000,
        ts: i,
        propNames: ["TEMP", "PH"],
        TEMP: i,
        PH: 7,
      }),
    );
  act(() => f.session().dispatch({ type: "tick" }));
  expect(f.session().getTelemetry().latestLiveTime).toBeGreaterThan(0);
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
  const places = Array.from({ length: 50 }, (_, i) => ({
    name: "Place " + i,
    id: i + 1,
    parentPlaceId: i === 0 ? null : 1,
  }));
  const stations = Array.from({ length: 5000 }, (_, i) => ({
    id: String(i).padStart(8, "0"),
    placeId: (i % 50) + 1,
  }));
  const root = hierarchy.buildTree(places, stations);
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
  expect(totals.size).toBe(50);
  expect(totals.get(root)).toEqual({ CONNECTED: 2500, OUTSERTED: 2500 });
});

it("polls and allows offline discovery before the directory resolves", async () => {
  const f = fixture();
  let resolve!: (r: Response) => void;
  vi.mocked(fetch)
    .mockImplementationOnce(
      () =>
        new Promise<Response>((done) => {
          resolve = done;
        }),
    )
    .mockResolvedValueOnce(Response.json({ data: { boards: [station] } }));
  f.mount();
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  const c = f.connectivity[0]!;
  act(() => {
    c.open();
    c.receive({ boardInfo: [{ BOARD_ID: "001", ts: 0, SENSOR_ID: null }] });
  });
  expect(c.sent).toEqual(["[]"]);
  fireEvent.click(screen.getByText("001"));
  expect(screen.getByText("Not connected", { selector: ".connection-text" })).toBeTruthy();
  expect(screen.queryByText("ROOT")).toBeNull();
  await act(async () => resolve(Response.json({ data: { assetHierarchy: places } })));
  expect(screen.getByTitle("Factory")).toBeTruthy();
  expect(
    screen.getByText("001").closest(".board")?.parentElement?.parentElement?.querySelector("h5")
      ?.textContent,
  ).toBe("Line");
  expect(f.session().getConnections().requestedBoard).toBe("001");
  expect(c.sent).toEqual(["[]"]);
});
it("keeps the last valid tree and selection through invalid refreshes", async () => {
  const f = fixture();
  respond([station]);
  f.mount();
  fireEvent.click(await screen.findByText("001"));
  const root = { id: 5, name: "Invalid", parentPlaceId: null };
  const child = { id: 6, name: "Child", parentPlaceId: 5 };
  const invalid = [
    [],
    [null],
    [{ id: 5, name: "Missing parent field" }],
    [{ ...root, name: " " }],
    [root, { ...root, id: "5", parentPlaceId: 5 }],
    [root, { ...child, parentPlaceId: null }],
    [root, { ...child, parentPlaceId: 99 }],
    [root, { ...child, parentPlaceId: 6 }],
    [root, { ...child, parentPlaceId: 7 }, { ...child, id: 7, parentPlaceId: 6 }],
  ];
  for (const rows of invalid) {
    respond([], rows);
    await act(async () => {
      fireEvent.click(screen.getByText("Refresh"));
    });
    expect(screen.getByTitle("Factory")).toBeTruthy();
    expect(screen.getByText("001")).toBeTruthy();
    expect(screen.queryByTitle("Invalid")).toBeNull();
    expect(f.session().getConnections().requestedBoard).toBe("001");
  }
  for (const boards of [[station, station], [{ ...station, parentId: 99 }]]) {
    respond(boards, [root, child]);
    await act(async () => {
      fireEvent.click(screen.getByText("Refresh"));
    });
    expect(screen.getByTitle("Factory")).toBeTruthy();
  }
  respond(
    [{ ...station, parentId: 6 }],
    [
      { ...root, name: "Renamed" },
      { id: 6, name: "Legacy", parentId: 5 },
    ],
  );
  fireEvent.click(screen.getByText("Refresh"));
  expect(await screen.findByTitle("Renamed")).toBeTruthy();
  expect(screen.getByText("Legacy")).toBeTruthy();
  expect(screen.queryByText("Incomplete")).toBeNull();
  expect(f.session().getConnections().requestedBoard).toBe("001");
});
