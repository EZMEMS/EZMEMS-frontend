import { captureScreen } from "./review";
import { test, expect, type WebSocketRoute } from "@playwright/test";
import { tileFixture, start } from "../tileFixture";

test("General diagnostics and live model follow only the selected sensor", async ({
  page,
  baseURL,
}) => {
  let live: WebSocketRoute | undefined, conn: WebSocketRoute | undefined;
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket("**/*", (s) => {
    if (s.url().includes("/connectivity/")) conn = s;
    else live = s;
  });
  const id = "00000123",
    other = "00000456";
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url()),
      p = u.pathname;
    if (u.origin !== baseURL) return route.abort();
    if (p === "/" || p.startsWith("/assets/") || p.startsWith("/models/") || p === "/emFavicon.png")
      return route.continue();
    const reply = (data: unknown) => route.fulfill({ json: { data } });
    if (p === "/api/markers/getMarkers" && route.request().method() === "POST") return reply([]);
    if (p === "/api/admin/getNewSessionUUID") return reply({ sessionUUID: "fixture" });
    if (p === "/api/admin/getSensorTypes") return reply({ 3: { name: "Inline" } });
    if (p === "/api/admin/getSensorGroupHierarchyById")
      return reply({ assetHierarchy: [{ id: 0, name: "Plant", parentPlaceId: null }] });
    if (p === "/api/admin/getMyBoards")
      return reply({ boards: [id, other].map((id) => ({ id, parentId: null })) });
    if (p === "/api/telemetry/get") return route.fulfill({ json: { results: tileFixture() } });
    errors.push(p);
    return route.abort();
  });
  await page.clock.setFixedTime(start + 33000);
  await page.goto("/#/telemetry");
  await expect.poll(() => !!conn && !!live).toBe(true);
  let ts = start;
  function report(inserted: boolean, sensor = 19) {
    conn!.send(
      JSON.stringify({
        boardInfo: [
          {
            BOARD_ID: id,
            SENSOR_ID: sensor,
            SENSOR_CONNECTED: inserted,
            ts: ++ts,
            ADC1_PERIOD: 250,
            FW_REV: 0x0102030a,
            HW_REV: "41",
            RESET_TIME: 1700000000,
            sensorTTL: 72,
          },
        ],
      }),
    );
  }
  const select = (value: string) =>
    page.locator(".board").getByText(value, { exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const panel = page.locator(".general");
  const capture = (name: string) => captureScreen(page, name);
  report(true);
  await select(id);
  await expect(panel).toContainText("01.02.03.0A");
  await expect(panel).toContainText("Hardware version: A");
  await expect(panel).toContainText("Inline");
  await expect(panel).toContainText("00000013");
  await expect(panel.getByRole("img")).toBeVisible();
  const send = (x: number, sensor = 19) =>
    live!.send(
      JSON.stringify({
        propNames: ["ACC"],
        BOARD_ID: id,
        SENSOR_ID: sensor,
        ACC_X: x,
        ACC_Y: 1,
        ACC_Z: 0,
        UT64: start + 10000 + x,
        ts: start + 20000,
      }),
    );
  const canvas = panel.locator("canvas[data-rendered]");
  send(0);
  await expect(canvas).toBeVisible({ timeout: 12000 });
  const first = await canvas.screenshot();
  await capture("general");
  if (process.env.VISUAL_RUN) {
    await button("Dark theme").click();
    await capture("general");
    await button("Dark theme").click();
  }
  send(1);
  await expect(panel).toContainText("X1.00 g");
  await expect.poll(async () => first.equals(await canvas.screenshot())).toBe(false);
  await button("Show connectivity statuses").click();
  await expect(page.getByRole("dialog")).toContainText("2023");
  await capture("connectivity");
  await button("Close connectivity status").click();
  await button("Dark theme").click();
  for (let i = 0; i < 2; i++) {
    await button("Pressure").click();
    await expect(page.locator("canvas")).toHaveCount(0);
    await button("Grid view").click();
    await expect(canvas).toBeVisible();
  }
  await button("Compact view").click();
  await capture("tilt-dark");
  await button("List view").click();
  await expect(canvas).toHaveCount(0);
  await button("General").click();
  await expect(canvas).toBeVisible();
  const previous = live;
  await previous!.close({ code: 1011 });
  await expect(canvas).toHaveCount(0);
  await expect.poll(() => live !== previous, { timeout: 15000 }).toBe(true);
  send(2);
  await expect(canvas).toBeVisible();
  report(false);
  await expect(canvas).toHaveCount(0);
  report(true, 20);
  await expect(panel).toContainText("00000014");
  await expect(panel.getByRole("img")).toBeVisible();
  await select(other);
  await expect(panel).not.toContainText("00000014");
  // A missing lazy chunk must leave the rest of the application operational.
  const oldConnection = conn;
  const oldLive = live;
  await page.route("**/assets/MultisensorRenderer-*.js", (route) => route.abort());
  await page.reload();
  await expect.poll(() => conn !== oldConnection && live !== oldLive).toBe(true);
  report(true);
  await select(id);
  await expect(panel).toContainText("00000013");
  send(0);
  await expect(panel).toContainText("3D model unavailable");
  await button("Pressure").click();
  await expect(page.locator(".telemetry-header")).toBeVisible();
  expect(errors).toEqual([]);
});
