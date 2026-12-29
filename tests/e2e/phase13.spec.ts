import { test, expect } from "@playwright/test";
const folder =
  "review/phase13/" +
  (process.env.APP_VARIANT === "Absorbance" ? "abs" : "ntu") +
  "-" +
  (process.env.APP_BRAND || "default") +
  "-" +
  Date.now();

test("manage offline Stations, reconcile a partial deletion and retain history", async ({
  page,
  baseURL,
}) => {
  const errors: string[] = [];
  page.on("pageerror", () => errors.push("page error"));
  const boards = [
    { id: "00000123", parentId: 2 as number | null, createdAt: "2025-03-02T07:00:00Z" },
    { id: "00000456", parentId: 1 as number | null },
    { id: "00000789", parentId: null as number | null },
    { id: "00000234", parentId: null as number | null },
  ];
  let places = [
    { id: 0, parentPlaceId: null as number | null, name: "Backend" },
    { id: 1, parentPlaceId: 0, name: "Plant" },
    { id: 2, parentPlaceId: 1, name: "Tank" },
  ];
  const writes: string[] = [];
  const history: string[] = [];
  let fail = false;
  await page.routeWebSocket("**/*", (socket) => {
    if (socket.url().includes("/connectivity/"))
      socket.onMessage(() =>
        socket.send(
          JSON.stringify({
            boardInfo: [
              {
                BOARD_ID: "00000123",
                ts: Date.now() - 190000,
                FW_REV: 12345,
                SENSOR_CONNECTED: true,
              },
              { BOARD_ID: "00000456", ts: Date.now(), SENSOR_CONNECTED: true, SENSOR_ID: 5 },
            ],
          }),
        ),
      );
  });
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    const reply = (data: unknown) => route.fulfill({ json: { data } });
    if (url.origin === baseURL) {
      if (path === "/" || path.startsWith("/assets/") || path === "/emFavicon.png")
        return route.continue();
      if (path === "/api/admin/getNewSessionUUID") return reply({ sessionUUID: "fixture" });
      if (path === "/api/admin/getSensorTypes") return reply({});
      if (path === "/api/admin/getSensorGroupHierarchyById")
        return reply({ assetHierarchy: places });
      if (path === "/api/admin/getMyBoards") return reply({ boards });
      if (path === "/api/markers/getMarkers") return reply([]);
      if (path === "/api/telemetry/get") {
        history.push(url.searchParams.get("boardId")!);
        return route.fulfill({ json: { results: {} } });
      }
      if (req.method() === "POST" && path.startsWith("/api/admin/")) {
        const op = path.split("/").at(-1)!;
        const body = req.postDataJSON();
        writes.push(op);
        if (op === "assignBoardToAsset") {
          if (fail && body.boardId === "00000456") return route.fulfill({ status: 503 });
          boards.find((b) => b.id === body.boardId)!.parentId = body.assetId;
          return reply({});
        }
        if (op === "addAsset" || op === "editAsset") {
          const fields = {
            name: body.assetName,
            parentPlaceId: body.parentId,
            description: body.description,
          };
          if (op === "addAsset") places.push({ id: 3, ...fields });
          else
            Object.assign(
              places.find((p) => p.id === body.assetId)!,
              fields,
            );
          return reply({});
        }
        if (op === "deleteAsset") {
          places = places.filter((p) => p.id !== body.assetId);
          return reply({});
        }
      }
    }
    errors.push(path);
    return route.abort();
  });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const row = (text: string) => page.locator(".dm-row").filter({ hasText: text });
  const pool = page.locator("aside section");
  const confirm = async () => {
    await button("Confirm").click();
    await expect(page.locator("aside")).toHaveAttribute("aria-busy", "false");
  };
  await page.goto("/#/device-manager");
  const rootName = process.env.ROOT_PLACE_NAME?.trim() || "Root";
  await expect(row(rootName)).toHaveCount(1);
  await expect(row(rootName).getByText("Delete")).toHaveCount(0);
  await button("Toggle Plant").click();
  await expect(row("Tank")).toHaveCount(0);
  const search = page.getByLabel("Search hierarchy");
  await search.fill("0123");
  await expect(row("00000123")).toBeVisible();
  await expect(row("00000456")).toHaveCount(0);
  await search.fill("");
  await button("Toggle Plant").click();
  await page.locator(".selector-toggler").first().click();
  await button("Not connected").click();
  await expect(row("00000456")).toHaveCount(0);
  await page.locator(".selector-toggler").first().click();
  await page.locator(".option-toggler").getByText("All").first().click();
  await page.getByLabel("Sort unassigned").selectOption("az");
  await expect(pool.locator(".dm-row").first()).toContainText("00000234");
  await row("00000123").locator(".dm-item").click();
  await expect(page.locator(".dm-details")).toContainText("12,345");
  await expect(page.locator(".dm-details")).toContainText("02/03/2025");
  await page.screenshot({ path: folder + "/details.png" });
  await row("00000123").dragTo(row("Plant"));
  await button("Cancel").click();
  expect(writes).toEqual([]);
  await row("00000123").dragTo(row("Plant"));
  await confirm();
  await expect(page.locator(".dm-details")).toContainText("Plant");
  await row("00000123").getByText("Unassign").click();
  await confirm();
  await expect(pool).toContainText("00000123");
  await row("00000123").getByText("Assign").click();
  await page.getByLabel("Destination").selectOption("2");
  await confirm();
  await expect(page.locator(".dm-details")).toContainText("Tank");
  await button("Add Place under " + rootName).click();
  await page.getByLabel("Place name").fill("West");
  await page.getByLabel("Description").fill("Intake");
  await confirm();
  await row("West").getByText("Edit").click();
  await page.getByLabel("Place name").fill("East");
  await confirm();
  await button("East").click();
  await expect(page.locator(".dm-details")).toContainText("Intake");
  await button("Dark theme").click();
  await row("Plant").getByText("Delete").click();
  await expect(page.getByRole("dialog")).toContainText("2 Stations");
  await page.screenshot({ path: folder + "/delete.png" });
  fail = true;
  await confirm();
  await expect(page.getByText(/Could not confirm/)).toBeVisible();
  await expect(pool).toContainText("00000123");
  await expect(pool).not.toContainText("00000456");
  expect(writes).not.toContain("deleteAsset");
  fail = false;
  await button("Tank").click();
  await row("Plant").getByText("Delete").click();
  await confirm();
  await expect(pool.locator(".dm-row")).toHaveCount(4);
  await expect(row("Tank")).toHaveCount(0);
  await expect(page.locator(".dm-details")).not.toContainText("Tank");
  await page.screenshot({ path: folder + "/unassigned.png" });
  await page.getByRole("link", { name: "Telemetry" }).click();
  await expect(page.locator(".device-hierarchy")).toContainText(rootName);
  await expect(page.locator(".device-hierarchy")).toContainText("East");
  await expect(page.locator(".device-hierarchy")).not.toContainText("Plant");
  await expect(page.locator(".active.node")).toContainText("00000123");
  await expect(page.locator(".unassigned .board")).toHaveCount(4);
  await button("History").click();
  await expect.poll(() => history).toContain("00000123");
  expect(errors).toEqual([]);
});
