import { expect, it, vi } from "vitest";
import { changeDirectory, subtree, type DirectoryChange } from "../../src/svc/directory";
import { buildTree } from "../../src/utils/hierarchy";

function fixture(failure = "") {
  const places = [
    { id: 0, parentPlaceId: null, name: "Real root" },
    { id: 1, parentPlaceId: 0, name: "Line" },
    { id: 2, parentPlaceId: 1, name: "Tank" },
  ];
  const boards = [
    { id: "A", parentId: 1 as number | null },
    { id: "B", parentId: 2 as number | null },
    { id: "C", parentId: 0 as number | null },
  ];
  const root = buildTree(
    places,
    boards.map((b) => ({ id: b.id, placeId: b.parentId })),
  );
  const {
    places: [tank, line],
    stations: [b],
  } = subtree(root);
  const writes: unknown[] = [];
  const controller = new AbortController();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const op = url.split("/").pop()!;
      const respond = (data: unknown) => Response.json({ data });
      if (op === "getSensorGroupHierarchyById") return respond({ assetHierarchy: places });
      if (op === "getMyBoards") return respond({ boards });
      const args = JSON.parse(String(init.body));
      writes.push([op, args]);
      if (failure === "abort") controller.abort();
      if (failure === "error" && writes.length === 2) return respond({ error: true });
      if (failure === "unchanged") return respond({});
      if (op === "assignBoardToAsset")
        boards.find((row) => row.id === args.boardId)!.parentId = args.assetId;
      else if (op === "deleteAsset") {
        expect(boards.every((s) => s.parentId !== args.assetId)).toBe(true);
        expect(places.every((p) => p.parentPlaceId !== args.assetId)).toBe(true);
        places.splice(
          places.findIndex((p) => p.id === args.assetId),
          1,
        );
        if (failure === "late") boards.push({ id: "new", parentId: 1 });
      } else if (op === "editAsset") {
        Object.assign(
          places.find((p) => p.id === args.assetId)!,
          { name: args.assetName, parentPlaceId: args.parentId, description: args.description },
        );
      } else throw new Error("unexpected operation");
      return respond({});
    }),
  );
  const run = (change: DirectoryChange) => changeDirectory(root, change, "", controller.signal);
  return { run, writes, boards, root, line: line!, tank: tank!, b: b! };
}

it("empties nested Places before leaf-first deletion and retains every Station", async () => {
  const { run, writes, line } = fixture();
  const result = await run({ kind: "delete", place: line });
  expect(writes).toEqual([
    ["assignBoardToAsset", { boardId: "B", assetId: null }],
    ["assignBoardToAsset", { boardId: "A", assetId: null }],
    ["deleteAsset", { assetId: 2 }],
    ["deleteAsset", { assetId: 1 }],
  ]);
  expect(subtree(result).stations.map((s) => [s.id, s.placeId])).toEqual([
    ["C", 0],
    ["A", null],
    ["B", null],
  ]);
});
it.each([
  ["error", 2],
  ["abort", 1],
  ["unchanged", 1],
  ["late", 3],
] as const)("stops at %s without deleting a populated Place", async (failure, count) => {
  const { run, writes, line } = fixture(failure);
  await expect(run({ kind: "delete", place: line })).rejects.toThrow();
  expect(writes).toHaveLength(count);
  expect(writes.slice(0, 2).every((w) => Array.isArray(w) && w[0] === "assignBoardToAsset")).toBe(
    true,
  );
});
it("guards the actual root, invalid targets, cycles and stale membership", async () => {
  const { run, writes, boards, root, line, tank, b } = fixture();
  await expect(run({ kind: "delete", place: root })).rejects.toThrow();
  for (const [place, target] of [
    [root, line],
    [line, line],
    [line, tank],
    [tank, { ...root }],
  ] as const)
    await expect(
      run({ kind: "edit", place, target, name: "x", description: "" }),
    ).rejects.toThrow();
  boards[1]!.parentId = null;
  await expect(run({ kind: "assign", station: b, target: line })).rejects.toThrow();
  await expect(run({ kind: "delete", place: line })).rejects.toThrow();
  expect(writes).toEqual([]);
});
it("uses a real zero root identifier on reassignment and edit", async () => {
  const f = fixture();
  await f.run({ kind: "assign", station: f.b, target: f.root });
  expect(f.writes).toEqual([["assignBoardToAsset", { boardId: "B", assetId: 0 }]]);
  const g = fixture();
  await g.run({ kind: "edit", place: g.tank, target: g.root, name: "Moved", description: "Notes" });
  expect(g.writes).toEqual([
    ["editAsset", { assetId: 2, parentId: 0, assetName: "Moved", description: "Notes" }],
  ]);
});
