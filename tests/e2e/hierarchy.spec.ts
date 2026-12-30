import { captureScreen } from "./review";
import { test, expect, type WebSocketRoute } from "@playwright/test";

test("hierarchy, filters, offline selection and live recovery", async ({ page, baseURL }) => {
  const unexpected: string[] = [];
  const polls: string[] = [];
  const requests: string[] = [];
  const live: WebSocketRoute[] = [];
  const sent: string[] = [];
  let connectivity: WebSocketRoute | undefined;
  let empty = false;
  let large = false;
  const longBoard = "Station-" + "1234567890".repeat(9);
  const longPlace = "ProductionLine".repeat(8);
  let loads = 0;
  page.on("pageerror", () => unexpected.push("page error"));
  await page.routeWebSocket("**/*", (socket) => {
    const path = new URL(socket.url()).pathname;
    if (path === "/api/telemetry/connectivity/fixture") {
      connectivity = socket;
      socket.onMessage((message) => polls.push(String(message)));
    } else if (path === "/api/telemetry/live/fixture") {
      live.push(socket);
      socket.onMessage((message) => sent.push(String(message)));
    } else unexpected.push("socket");
  });
  await page.route("**/*", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    requests.push(path);
    if (url.origin === baseURL) {
      if (path === "/" || path.startsWith("/assets/") || path === "/emFavicon.png")
        return route.continue();
      if (path === "/api/telemetry/get" && req.method() === "GET")
        return route.fulfill({ json: { results: {} } });
      const respond = (data: unknown) => route.fulfill({ json: { data } });
      if (path === "/api/markers/getMarkers" && route.request().method() === "POST")
        return respond([]);
      if (path === "/api/admin/getNewSessionUUID") return respond({ sessionUUID: "fixture" });
      if (path === "/api/admin/getSensorTypes") return respond({});
      if (
        path === "/api/admin/getSensorGroupHierarchyById" &&
        req.method() === "POST" &&
        req.postData() === "{}"
      ) {
        loads++;
        return respond({
          assetHierarchy: empty
            ? [{ id: "x", name: "Empty plant", parentPlaceId: null }]
            : [
                { id: 1, name: "Plant 1", parentPlaceId: null },
                { id: 2, name: large ? longPlace : "Line A", parentPlaceId: 1 },
                { id: 3, name: "Line B", parentPlaceId: 1 },
              ],
        });
      }
      if (path === "/api/admin/getMyBoards" && req.method() === "GET")
        return respond({
          boards: large
            ? Array.from({ length: 250 }, (_, i) => ({
                id: i === 248 ? longBoard : "SN" + i,
                parentId: 2,
              }))
            : empty
              ? []
              : [
                  { id: "00001234", parentId: 2 },
                  { id: "00005678", parentId: 2 },
                  { id: "00009012", parentId: 3 },
                  { id: "00003456", parentId: null },
                ],
        });
    }
    unexpected.push("request");
    return route.abort();
  });

  const capture = async (name: string) => {
    await captureScreen(page, name);
  };
  await page.goto("/#/telemetry");
  await expect(page.locator(".board")).toHaveCount(4);
  await expect.poll(() => !!connectivity).toBe(true);
  await expect.poll(() => polls[0]).toBe("[]");
  await expect(page.getByTitle("Plant 1")).toBeVisible();
  await expect(page.getByText("Root", { exact: true })).toHaveCount(1);
  const now = Date.now();
  const first = {
    BOARD_ID: "00001234",
    ts: now,
    SENSOR_CONNECTED: true,
    SENSOR_ID: 0xabcd,
    sensorTTL: 75,
  };
  const others = [
    { BOARD_ID: "00005678", ts: now, SENSOR_CONNECTED: false },
    { BOARD_ID: "00009012", ts: now - 120000, SENSOR_CONNECTED: true },
  ];
  connectivity!.send(JSON.stringify({ boardInfo: [first, ...others] }));
  await expect(page.locator(".device-hierarchy").getByText("0000ABCD")).toBeVisible();
  await expect(page.locator(".active.node")).toHaveCount(0);
  await capture("populated");
  await page.locator(".device-hierarchy").getByText("00001234").click();
  await expect.poll(() => sent).toEqual(['{"boardId":"00001234"}']);
  await capture("selected");
  await page.getByText("Line A").click();
  await expect(page.locator(".board")).toHaveCount(2);
  await page.locator(".selector-toggler").click();
  await page.getByRole("button", { name: "Connected", exact: true }).click();
  await expect(page.locator(".board")).toHaveCount(1);
  await page.locator(".selector-toggler").click();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.getByRole("searchbox").fill("3456");
  await expect(page.locator(".board")).toHaveCount(1);
  await page.getByRole("searchbox").fill("");
  await page.locator(".hierarchy_toggler").click();
  await expect(page.locator(".tree-wrapper")).toBeHidden();
  await page.locator(".hierarchy_toggler").click();
  await live[0]!.close({ code: 1012 });
  await page.locator(".device-hierarchy").getByText("00003456").click();
  await expect.poll(() => sent.at(-1)).toBe('{"boardId":"00003456"}');
  await expect(page.locator(".active.node")).toContainText("Unknown");
  await page.locator(".device-hierarchy").getByText("00001234").click();
  connectivity!.send(
    JSON.stringify({ boardInfo: [{ ...first, ts: now + 1, SENSOR_CONNECTED: false }, ...others] }),
  );
  await expect(page.locator(".active.node")).toContainText("Not inserted");
  await page.locator(".device-hierarchy").getByText("00009012").click();
  await expect(page.locator(".active.node")).toContainText("Not connected");
  await page.getByRole("button", { name: "Dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await capture("disconnected");
  expect(loads).toBe(1);
  empty = true;
  await page.reload();
  await expect(page.locator("aside")).toHaveAttribute("aria-busy", "false");
  await expect(page.getByTitle("Empty plant")).toBeVisible();
  await expect(page.locator(".board")).toHaveCount(0);
  await capture("empty");
  large = true;
  empty = false;
  await page.reload();
  await expect(page.locator(".board")).toHaveCount(250);
  await page.getByText("SN249", { exact: true }).click();
  expect(await page.locator(".tree-wrapper").evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect(page.locator(".active.node")).toContainText("SN249");
  await page.setViewportSize({ width: 1024, height: 576 });
  await page.locator(".board").getByText(longBoard, { exact: true }).click();
  await expect(page.locator(".telemetry-header h2")).toContainText(longBoard);
  await capture("long-station-panel");
  await expect(page.getByTitle(longPlace)).toHaveCount(1);
  await expect(page.locator(".telemetry-header nav button").last()).toBeInViewport({ ratio: 0.95 });
  expect(
    await page.locator(".tree-wrapper").evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(2);
  expect(new Set(polls)).toEqual(new Set(["[]"]));
  expect(requests).not.toContain("/api/admin/getAllAccounts");
  expect(unexpected).toEqual([]);
});
