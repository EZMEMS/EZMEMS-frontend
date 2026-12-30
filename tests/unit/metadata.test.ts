import { expect, test, vi, afterEach } from "vitest";
import { generalSvc } from "../../src/svc/general";
import { catalog, deleteLabel, saveLabel } from "../../src/svc/metadata";
const ctx = { token: "fixture", signal: new AbortController().signal };
test.each([{ ok: false }, { errors: ["failed"] }, null, [], "failed"])(
  "halts the child sequence on an invalid reply %j",
  async (data) => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ data }));
    await expect(
      saveLabel(ctx, label, { ...label, name: "Revised", subLabels: [] }),
    ).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);
const label = {
  id: 5,
  name: "Batch",
  color: "red",
  subLabels: [
    { id: 6, name: "a" },
    { id: 7, name: "b" },
  ],
};
afterEach(() => vi.restoreAllMocks());
test.each([
  { startedAt: null },
  { label: { label: { color: {} } } },
  { description: [] },
  { id: {} },
  { boards: [{ boardId: "x", stoppedAt: 0 }] },
])("rejects malformed recording fields %j before rendering or editing", async (bad) => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ data: [] }))
    .mockResolvedValueOnce(
      Response.json({
        data: [{ id: 1, name: "Run", startedAt: "2026-01-01", boards: [], ...bad }],
      }),
    );
  await expect(catalog(ctx)).rejects.toMatchObject({ kind: "invalid-response" });
});
test("keeps child IDs and deletes labels without modifying recordings", async () => {
  const post = vi.spyOn(generalSvc, "postSvc").mockResolvedValue({});
  await saveLabel(ctx, label, { ...label, subLabels: [{ id: 6, name: "c" }, { name: "d" }] });
  await deleteLabel(ctx, label.id);
  expect(post.mock.calls.map(([body, , path]) => [path, body])).toEqual([
    ["/api/labels/updateLabel", { label_id: 6, name: "c" }],
    ["/api/labels/addSubLabel", { label_id: 5, name: "d" }],
    ["/api/labels/deleteSubLabel", { id: 7 }],
    ["/api/labels/deleteLabel", { id: 5 }],
  ]);
});
test("uses returned parent ID and stops after failure", async () => {
  const post = vi
    .spyOn(generalSvc, "postSvc")
    .mockResolvedValueOnce({ id: 8 })
    .mockResolvedValue({ success: false });
  await expect(
    saveLabel(ctx, undefined, { ...label, subLabels: [{ name: "a" }, { name: "b" }] }),
  ).rejects.toThrow();
  expect(post).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenLastCalledWith(
    { label_id: 8, name: "a" },
    ctx.token,
    "/api/labels/addSubLabel",
    ctx.signal,
  );
});
import { interval, activeBoards } from "../../src/utils/intervals";
test("resolves board intervals independently including a partially stopped bundle", () => {
  const a = {
    boardId: "a",
    startedAt: "2026-02-01T09:00:00.123Z",
    stoppedAt: "2026-02-01T09:15:00.999Z",
  };
  const b = { boardId: "b", stoppedAt: null };
  const r = { id: 2, name: "Run", startedAt: "2026-02-01T08:59:00Z", boards: [a, b] };
  expect(activeBoards(r)).toEqual(["b"]);
  expect(interval(r, a)).toEqual({ from: Date.parse(a.startedAt), to: Date.parse(a.stoppedAt) });
  expect(interval(r, b)).toEqual({ from: Date.parse(r.startedAt), to: null });
});
