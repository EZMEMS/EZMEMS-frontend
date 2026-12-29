import { expect, test, vi, afterEach } from "vitest";
import { generalSvc } from "../../src/svc/general";
import { deleteLabel, saveLabel } from "../../src/svc/metadata";
const ctx = { token: "fixture", signal: new AbortController().signal };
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
