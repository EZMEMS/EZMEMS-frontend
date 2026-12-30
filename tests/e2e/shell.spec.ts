import { captureScreen } from "./review";
import { expect, test } from "@playwright/test";

test("recovers a failed startup without replacing the successful lookup", async ({
  page,
  baseURL,
}) => {
  let sessions = 0,
    types = 0;
  const channels: string[] = [];
  const unexpected: string[] = [];
  await page.routeWebSocket("**/*", (socket) => {
    channels.push(new URL(socket.url()).pathname.split("/")[3] ?? "");
  });
  await page.route("**/*", (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin === baseURL) {
      if (pathname === "/" || pathname.startsWith("/assets/") || pathname === "/emFavicon.png")
        return route.continue();
      const reply = (data: unknown) => route.fulfill({ json: { data } });
      if (pathname.endsWith("/getNewSessionUUID")) {
        sessions++;
        return sessions === 1
          ? route.fulfill({ status: 503 })
          : reply({ sessionUUID: "local-fixture" });
      }
      if (pathname.endsWith("/getSensorTypes")) {
        types++;
        return reply({});
      }
      if (pathname.endsWith("/getSensorGroupHierarchyById"))
        return reply({ assetHierarchy: [{ id: 0, name: "Plant", parentPlaceId: null }] });
      if (pathname.endsWith("/getMyBoards")) return reply({ boards: [] });
    }
    unexpected.push("unexpected request");
    return route.abort();
  });
  await page.goto("/");
  await expect(page.getByText("Unable to start the live session.")).toBeVisible();
  expect(channels).toEqual([]);
  await page.getByRole("button", { name: "Retry startup" }).click();
  await expect.poll(() => [...channels].sort()).toEqual(["connectivity", "live"]);
  await expect(page.getByText("Retry startup")).toHaveCount(0);
  expect([sessions, types]).toEqual([2, 1]);
  expect(unexpected).toEqual([]);
});

test("production shell uses the selected build and keeps routing independent of branding", async ({
  page,
  baseURL,
}) => {
  const calls: string[] = [];
  const unexpected: string[] = [];
  page.on("pageerror", () => unexpected.push("uncaught application error"));
  const channels = { connectivity: 0, live: 0 };
  await page.routeWebSocket("**/*", (socket) => {
    const url = new URL(socket.url());
    const name = url.pathname.split("/")[3];
    if (
      (name !== "connectivity" && name !== "live") ||
      url.pathname !== "/api/telemetry/" + name + "/local-fixture" ||
      url.host !== new URL(baseURL!).host ||
      !url.searchParams.has("token")
    ) {
      unexpected.push("unexpected socket");
      void socket.close();
      return;
    }
    channels[name]++;
    socket.onMessage((message) => {
      if (name !== "connectivity" || message !== "[]") unexpected.push("unexpected subscription");
    });
    if (name === "connectivity") {
      socket.send("{");
      socket.send(
        JSON.stringify({
          boardInfo: [{ BOARD_ID: "001", ts: Date.now(), SENSOR_CONNECTED: true }],
        }),
      );
    } else if (channels.live === 1) {
      void socket.close({ code: 1012 });
    }
  });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (
      url.origin === baseURL &&
      path === "/api/admin/getSensorGroupHierarchyById" &&
      route.request().method() === "POST"
    )
      return route.fulfill({
        json: { data: { assetHierarchy: [{ id: 0, name: "Plant", parentPlaceId: null }] } },
      });
    if (
      url.origin === baseURL &&
      path === "/api/admin/getMyBoards" &&
      route.request().method() === "GET"
    )
      return route.fulfill({ json: { data: { boards: [{ id: "001" }] } } });
    if (route.request().method() === "GET" && url.origin === baseURL) {
      if (path === "/api/admin/getNewSessionUUID" || path === "/api/admin/getSensorTypes") {
        calls.push(path);
        const data = path.endsWith("UUID") ? { sessionUUID: "local-fixture" } : {};
        return route.fulfill({ json: { data } });
      }
      if (path === "/api/labels/getLabels" || path === "/api/recordings/getRecordings")
        return route.fulfill({ json: { data: [] } });
      if (path === "/" || path === "/emFavicon.png" || path.startsWith("/assets/")) {
        return route.continue();
      }
    }
    unexpected.push("unexpected request");
    return route.abort();
  });
  const brand = process.env.APP_BRAND === "renolit" ? "Renolit" : "EZMEMS";
  const variant = process.env.APP_VARIANT?.trim().toLowerCase() === "absorbance" ? "abs" : "ntu";
  await page.goto("/");
  await expect(page).toHaveURL(/#\/telemetry$/);
  await expect(page.locator(".telemetry-header")).toBeVisible();
  await expect(page.locator("#root")).toHaveAttribute("data-variant", variant);
  const logo = page.getByRole("img", { name: brand });
  await expect(logo).toBeVisible();
  await expect
    .poll(() => logo.evaluate((element) => (element as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  const original = await logo.getAttribute("src");
  await page.getByRole("button", { name: "Dark theme" }).click();
  await expect(logo).not.toHaveAttribute("src", original!);
  await page.getByRole("link", { name: "Device Manager" }).click();
  await expect(page).toHaveURL(/#\/device-manager$/);
  await expect(page.getByRole("link", { name: "Device Manager" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(calls.sort()).toEqual(["/api/admin/getNewSessionUUID", "/api/admin/getSensorTypes"]);
  await expect
    .poll(() => ({ ...channels }), { timeout: 10000 })
    .toEqual({ connectivity: 1, live: 2 });
  await page.reload();
  await expect(page.getByRole("button", { name: "Dark theme" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("link", { name: "Label Management" })).toHaveAttribute(
    "href",
    "#/label-management",
  );
  await expect.poll(() => ({ ...channels })).toEqual({ connectivity: 2, live: 3 });
  await expect(page.locator(".manager")).toBeVisible();
  await logo.click();
  await expect(page).toHaveURL(/#\/telemetry$/);
  await expect(page.locator(".telemetry-header")).toBeVisible();
  for (const path of [
    "geolocation",
    "GeoDev",
    "user-manager",
    "DeviceHierarchyMgmt",
    "svcdev",
    "default/draft",
    "admin",
    "renolit/geolocation",
    "modbus",
    "renolit",
    "unknown/path",
  ]) {
    await page.goto("/#/" + path);
    await expect(page).toHaveURL(/#\/telemetry$/);
    await expect(page.locator(".telemetry-header")).toBeVisible();
  }
  await page.goto("/#/default/alerts");
  await expect(page).toHaveURL(/#\/alerts$/);
  await expect(page.locator(".device-hierarchy")).toBeVisible();
  await page.goto("/#/renolit/device-manager");
  await expect(page).toHaveURL(/#\/device-manager$/);
  await expect(page.locator(".manager")).toBeVisible();
  await expect(logo).toBeVisible();
  await page.goto("/#/label-management");
  await expect(page.locator(".labels-page")).toBeVisible();
  await page.reload();
  await expect(page.locator(".labels-page")).toBeVisible();
  await expect(page.getByRole("link", { name: "Home" })).toHaveAttribute("href", "#/telemetry");
  await logo.click();
  await expect(page.locator(".telemetry-header")).toBeVisible();
  await captureScreen(page, "telemetry");
  expect(unexpected).toEqual([]);
});
