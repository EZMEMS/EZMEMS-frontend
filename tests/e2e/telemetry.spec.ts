import { test, expect, type WebSocketRoute, type Route } from "@playwright/test";

test("telemetry layout, offline history, filters and live return", async ({ page, baseURL }) => {
  const variant = process.env.APP_VARIANT === "Absorbance" ? "abs" : "ntu";
  const capture = (state: string) =>
    page.screenshot({
      path: ["review/m14/" + variant, process.env.APP_BRAND || "default", state + ".png"].join("-"),
    });
  const unexpected: string[] = [];
  page.on("pageerror", () => unexpected.push("application"));
  let connectivity: WebSocketRoute | undefined;
  await page.routeWebSocket("**/*", (socket) => {
    if (socket.url().includes("/connectivity/")) connectivity = socket;
    else if (!socket.url().includes("/live/")) unexpected.push("socket");
  });
  let hold: Route | undefined;
  const queries: URLSearchParams[] = [];
  await page.route("**/*", (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname;
    const reply = (data: unknown) => route.fulfill({ json: { data } });
    if (url.origin === baseURL) {
      if (path === "/" || path.startsWith("/assets/") || path === "/emFavicon.png")
        return route.continue();
      if (path === "/api/markers/getMarkers" && route.request().method() === "POST")
        return reply([]);
      if (path === "/api/admin/getNewSessionUUID") return reply({ sessionUUID: "fixture" });
      if (path === "/api/admin/getSensorTypes") return reply({});
      if (path === "/api/admin/getSensorGroupHierarchyById")
        return reply({ assetHierarchy: [{ id: 0, name: "Plant", parentPlaceId: null }] });
      if (path === "/api/admin/getMyBoards")
        return reply({
          boards: [
            { id: "00000123", parentId: null },
            { id: "00000456", parentId: null },
          ],
        });
      if (path === "/api/telemetry/get" && request.method() === "GET") {
        const q = url.searchParams;
        queries.push(q);
        if (q.get("propNames") === "TEMP" && !hold) {
          hold = route;
          return;
        }
        if (q.get("propNames") === "PRS") return route.fulfill({ status: 503 });
        if (q.get("propNames") === "TEMP")
          return route.fulfill({ json: { results: { TEMP: [{ UT64: 10, ts: 55, TEMP: 23 }] } } });
        return route.fulfill({ json: { results: {} } });
      }
    }
    unexpected.push("request");
    return route.abort();
  });
  await page.goto("/#/telemetry");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const board = (id: string) => page.locator(".board").getByText(id, { exact: true });
  await expect(board("00000123")).toBeVisible();
  const titles = await page
    .locator(".telemetry-header button")
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("title")));
  expect(titles).toEqual([
    "Grid view",
    "Compact view",
    "List view",
    "Pressure",
    "Flow",
    "Temperature",
    "EC",
    "pH",
    ...(variant === "abs"
      ? ["Absorbance Spectrum", "Turbidity Spectrum"]
      : ["Turbidity 90°", "Turbidity Direct", "Turbidity Backscattered"]),
  ]);
  await capture("unselected");
  await expect.poll(() => !!connectivity).toBe(true);
  connectivity!.send(
    JSON.stringify({
      boardInfo: [{ BOARD_ID: "00000123", SENSOR_CONNECTED: true, SENSOR_ID: 123, ts: Date.now() }],
    }),
  );
  await board("00000123").click();
  await expect(page.getByText("Waiting for telemetry...")).toBeVisible();
  await capture("selected");
  await button("Compact view").click();
  await button("Temperature").click();
  await expect(page.getByRole("combobox", { name: "Period", exact: true })).toHaveValue("30");
  expect(queries).toHaveLength(1);
  await page.getByRole("combobox", { name: "Period", exact: true }).selectOption("60");
  await expect.poll(() => queries.length).toBe(2);
  expect(Number(queries[1]!.get("tsUntil")) - Number(queries[1]!.get("tsFrom"))).toBe(60000);
  await page.getByRole("combobox", { name: "Units", exact: true }).selectOption("°F");
  await button("Save as default settings").click();
  await capture("live");
  await button("Grid view").click();
  await board("00000456").click();
  await expect(button("History")).toBeVisible();
  await capture("disconnected");
  await button("History").click();
  await expect(page.getByText("NO DATA FOUND")).toBeVisible();
  expect(queries.at(-1)?.get("boardId")).toBe("00000456");
  expect(queries.at(-1)?.get("propNames")).toContain("TEMP,PRS,FLW");
  await capture("empty");
  await button("Temperature").click();
  await expect.poll(() => !!hold).toBe(true);
  await expect(page.locator(".chart-loader")).toBeVisible();
  await capture("loading");
  await hold!.fulfill({ json: { results: { TEMP: [] } } });
  await expect(page.getByText("NO DATA FOUND")).toBeVisible();
  await button("From").click();
  const picker = page.getByLabel("From date and time");
  await picker.fill("2024-01-02T03:04:05.123");
  await picker.press("Enter");
  await expect(page.locator('[data-view="TEMP"]')).toBeVisible();
  expect(queries.at(-1)?.get("tsFrom")).toBe(
    await page.evaluate(() => String(new Date("2024-01-02T03:04:05.123").getTime())),
  );
  await capture("historical");
  await button("Dark theme").click();
  await capture("dark");
  await button("Pressure").click();
  await expect(page.getByRole("alert")).toHaveText("Unable to load telemetry from server");
  const count = queries.length;
  await button("Temperature").click();
  await expect(page.locator('[data-view="TEMP"]')).toBeVisible();
  expect(queries).toHaveLength(count);
  await page.locator(".mode-switch").last().click();
  await expect(page.getByRole("combobox", { name: "Period", exact: true })).toHaveValue("60");
  await expect.poll(() => queries.length).toBe(count + 1);
  await page.reload();
  await board("00000456").click();
  await button("Temperature").click();
  await expect(page.getByRole("combobox", { name: "Units", exact: true })).toHaveValue("°F");
  await expect(page.getByRole("combobox", { name: "Period", exact: true })).toHaveValue("60");
  await page.evaluate(() => {
    localStorage.setItem("INIT_IS_STATIC", "true");
    localStorage.setItem("INIT_DATES", JSON.stringify({ from: 101, to: 205 }));
  });
  await page.reload();
  await board("00000456").click();
  await button(variant === "abs" ? "Absorbance Spectrum" : "Turbidity Direct").click();
  await expect(page.getByText("NO DATA FOUND")).toBeVisible();
  const last = queries.at(-1)!;
  expect(last.get("propNames")).toBe(variant === "abs" ? "ABS,UV" : "TDIR,TDVS,TDUV");
  expect(last.get("tsFrom")).toBe("101");
  expect(last.get("tsUntil")).toBe("205");
  await capture("optical");
  expect(unexpected).toEqual([]);
});
