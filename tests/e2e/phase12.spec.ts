import { test, expect, type Page, type Route } from "@playwright/test";
import { start, tileFixture } from "../tileFixture";
const folder =
  "review/phase12/" + (process.env.APP_VARIANT === "Absorbance" ? "abs" : "ntu") + "-" + Date.now();
const ids = ["00000123", "00000456"];
async function fixture(
  page: Page,
  baseURL: string | undefined,
  handle: (route: Route, url: URL) => Promise<void> | undefined,
) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket("**/*", (socket) => {
    if (socket.url().includes("/connectivity/"))
      socket.onMessage(() =>
        socket.send(
          JSON.stringify({
            boardInfo: ids.map((BOARD_ID) => ({
              BOARD_ID,
              ts: Date.now(),
              SENSOR_CONNECTED: true,
              SENSOR_ID: 5,
            })),
          }),
        ),
      );
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url()),
      path = url.pathname;
    if (url.origin !== baseURL) return route.abort();
    if (path === "/" || path.startsWith("/assets/") || path === "/emFavicon.png")
      return route.continue();
    const reply = (data: unknown) => route.fulfill({ json: { data } });
    if (path === "/api/admin/getNewSessionUUID") return reply({ sessionUUID: "fixture" });
    if (path === "/api/admin/getSensorTypes") return reply({});
    if (path === "/api/admin/getSensorGroupHierarchyById")
      return reply({ assetHierarchy: [{ id: 0, name: "Plant", parentPlaceId: null }] });
    if (path === "/api/admin/getMyBoards")
      return reply({ boards: ids.map((id) => ({ id, parentId: null })) });
    if (path === "/api/telemetry/get" && url.searchParams.get("download") === "false")
      return route.fulfill({ json: { results: tileFixture() } });
    const handled = handle(route, url);
    if (handled) return handled;
    if (["getLabels", "getRecordings", "getMarkers"].includes(path.split("/").at(-1)!))
      return reply([]);
    errors.push(path);
    return route.abort();
  });
  await page.addInitScript((t) => {
    localStorage.setItem("INIT_IS_STATIC", "true");
    localStorage.setItem("INIT_DATES", JSON.stringify({ from: t, to: t + 30000 }));
  }, start);
  await page.goto("/#/telemetry");
  await page.locator(".board").getByText(ids[0]!, { exact: true }).click();
  return {
    errors,
    button: (name: string) => page.getByRole("button", { name, exact: true }),
    capture: (name: string) => page.screenshot({ path: folder + "/" + name + ".png" }),
  };
}
test("exports originals, stops transfer and retries explicitly", async ({ page, baseURL }) => {
  const requests: URLSearchParams[] = [];
  let held: Route | undefined;
  const { button, capture, errors } = await fixture(page, baseURL, (route, url) => {
    if (url.pathname !== "/api/telemetry/get") return;
    requests.push(url.searchParams);
    if (requests.length === 1) {
      held = route;
      return Promise.resolve();
    }
    if (requests.length === 2) return route.fulfill({ json: { error: "unavailable" } });
    return route.fulfill({
      body: Buffer.from([1, 0, 254]),
      headers: { "Content-Disposition": 'attachment; filename="original.bin"' },
    });
  });
  await button("Temperature").click();
  await button("Download telemetry").click();
  await expect.poll(() => !!held).toBe(true);
  await capture("export");
  await button("Stop download").click();
  await held!.fulfill({ body: "discard" }).catch(() => {});
  await expect(page.getByText("Download cancelled")).toBeVisible();
  await button("Download telemetry").click();
  await expect(page.getByText("Download failed.", { exact: false })).toBeVisible();
  const file = page.waitForEvent("download");
  await button("Download telemetry").click();
  expect((await file).suggestedFilename()).toBe("original.bin");
  expect(requests).toHaveLength(3);
  expect(requests[0]?.get("limit")).toBe("500000");
  expect(requests[0]?.get("boardId")).toBe(ids[0]);
  expect(requests[0]?.get("tsFrom")).toBe(String(start));
  expect(requests[0]?.get("propNames")).toContain("ABS,T90,UV");
  expect(errors).toEqual([]);
});
test("labels keep recording IDs on failure, edit and deletion", async ({ page, baseURL }) => {
  const record = {
    id: 12,
    name: "Test run",
    boards: [{ boardId: ids[0] }],
    label: { labelId: 1, sublabelId: 2 },
  };
  const child = { id: 2, name: "Old" };
  let labels = [{ id: 1, name: "Batch", color: "blue", subLabels: [child] }];
  const writes: string[] = [];
  const { errors, capture, button } = await fixture(page, baseURL, (route, url) => {
    const path = url.pathname.split("/").at(-1)!;
    if (path === "getRecordings") return route.fulfill({ json: { data: [record] } });
    if (path === "getLabels") return route.fulfill({ json: { data: labels } });
    if (!url.pathname.includes("/labels/")) return;
    writes.push(path);
    if (writes.length === 1) return route.fulfill({ status: 500 });
    if (path === "updateLabel") {
      expect(route.request().postDataJSON()).toEqual({ label_id: 2, name: "Edited" });
      child.name = "Edited";
    }
    if (path === "deleteLabel") labels = [];
    return route.fulfill({ json: { data: {} } });
  });
  await page.locator('a[href*="label-management"]').click();
  await page.getByLabel("Label Name").fill("Batch");
  await button("blue").click();
  await expect(button("Save")).toBeDisabled();
  await page
    .getByText(/Batch Already used/)
    .or(page.getByRole("button", { name: /Batch/ }))
    .first()
    .click();
  const sub = page.getByRole("textbox", { name: "Sub-label 1" });
  await sub.fill("Edited");
  await button("Save").click();
  await expect(page.getByText(/Save failed/)).toBeVisible();
  await expect(sub).toHaveValue("Old");
  await sub.fill("Edited");
  await button("Save").click();
  await expect(page.getByRole("button", { name: "Remove Edited" })).toBeEnabled();
  await button("Delete").click();
  await expect(page.getByText(/Recordings will be kept/)).toBeVisible();
  await capture("labels");
  await button("Confirm").click();
  await expect(page.getByText("No labels yet")).toBeVisible();
  expect(writes).toEqual(["updateLabel", "updateLabel", "deleteLabel"]);
  expect(errors).toEqual([]);
});
test("recordings restore, stop individual intervals, download ZIP and add history", async ({
  page,
  baseURL,
}) => {
  const startedAt = new Date(start).toISOString(),
    stoppedAt = new Date(start + 30000).toISOString();
  const record = {
    id: 7,
    name: "Bundle",
    startedAt,
    boards: ids.map((boardId) => ({ boardId, startedAt, stoppedAt: null as string | null })),
    label: { labelId: 1, sublabelId: 2 },
  };
  const writes: { path: string; body: Record<string, unknown> }[] = [];
  let saved = false;
  const { button, capture, errors } = await fixture(page, baseURL, (route, url) => {
    const path = url.pathname.split("/").at(-1)!;
    if (path === "getLabels")
      return route.fulfill({
        json: {
          data: [{ id: 1, name: "Test", color: "green", subLabels: [{ id: 2, name: "Child" }] }],
        },
      });
    if (path === "getRecordings") return route.fulfill({ json: { data: saved ? [record] : [] } });
    if (!url.pathname.includes("/recordings/")) return;
    const body = route.request().postDataJSON();
    writes.push({ path, body });
    if (path === "startRecording") saved = true;
    if (path === "stopRecording")
      for (const b of record.boards) if (body.boardIds.includes(b.boardId)) b.stoppedAt = stoppedAt;
    if (path === "downloadRecording")
      return route.fulfill({ body: Buffer.from([80, 75, 0]), contentType: "application/zip" });
    if (path === "editRecording") record.name = body.name;
    if (path === "deleteRecording") saved = false;
    return route.fulfill({ json: { data: {} } });
  });
  async function panel() {
    if (await page.locator(".general.collapsed").count()) await button("General").click();
    await button("Recording").click();
  }
  await panel();
  await page.getByRole("button", { name: /Start recording/ }).click();
  await page.getByLabel("Recording name").fill("Bundle");
  await page.getByRole("checkbox", { name: ids[1]! }).check();
  await page.getByRole("combobox", { name: "Label", exact: true }).selectOption("1");
  await page.getByRole("combobox", { name: "Sub-label", exact: true }).selectOption("2");
  await button("Start").dblclick();
  await expect(page.getByRole("button", { name: /Stop recording/ })).toBeVisible();
  expect(writes).toHaveLength(1);
  expect(writes[0]).toMatchObject({
    path: "startRecording",
    body: { boardIds: ids, label_id: 1, sub_label_id: 2, name: "Bundle" },
  });
  await page.reload();
  await page.locator(".board").getByText(ids[0]!, { exact: true }).click();
  await panel();
  await page.getByRole("button", { name: /Stop recording/ }).click();
  await button("Currently selected").click();
  await expect(page.getByRole("button", { name: /Start recording/ })).toBeVisible();
  expect(writes.at(-1)?.body).toEqual({ recordingId: 7, boardIds: [ids[0]] });
  await page.getByText("Bundle", { exact: true }).click();
  await capture("recordings");
  const file = page.waitForEvent("download");
  await button("Download").click();
  expect((await file).suggestedFilename()).toBe("Bundle.zip");
  expect(writes.at(-1)).toEqual({ path: "downloadRecording", body: { recordingId: 7 } });
  await button("Edit").click();
  await page.getByLabel("Recording name").fill("Changed");
  await button("Save").click();
  await expect(page.getByText("Changed", { exact: true })).toBeVisible();
  await button("Remove").click();
  await button("Confirm deletion").click();
  await expect(page.getByText("No recordings")).toBeVisible();
  await button("Temperature").click();
  await button("Add recording").click();
  await button("Save").click();
  await expect.poll(() => writes.at(-1)?.path).toBe("addRecording");
  expect(writes.at(-1)?.body).toMatchObject({ boardIds: [ids[0]], startedAt, stoppedAt });
  expect(errors).toEqual([]);
});
