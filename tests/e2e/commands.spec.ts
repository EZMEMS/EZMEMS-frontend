import { captureScreen } from "./review";
import { test, expect, type WebSocketRoute } from "@playwright/test";
import { tileFixture, start } from "../tileFixture";
const variant = process.env.APP_VARIANT === "Absorbance" ? "abs" : "ntu";
test("guarded identification, property offset, reset, priming and cancellation", async ({
  page,
  baseURL,
}) => {
  const writes: { path: string; body: unknown }[] = [];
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
    if (
      route.request().method() === "POST" &&
      ["/api/telemetry/setZero", "/api/telemetry/clearZero", "/api/telemetry/c2dMsg"].includes(p)
    ) {
      writes.push({ path: p, body: route.request().postDataJSON() });
      return reply({ success: true });
    }
    errors.push(p);
    return route.abort();
  });
  await page.clock.install({ time: start + 30000 });
  await page.clock.pauseAt(start + 33000);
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

  report(true);
  await select(id);
  await button("Identify Docking Station").click();
  await expect(page.locator(".command-notice")).toContainText("Request accepted");
  expect(writes[0]).toMatchObject({
    path: "/api/telemetry/c2dMsg",
    body: { boardId: "sn" + id, msg: expect.any(Number) },
  });
  const offset = (param: string) =>
    page
      .locator('[data-param="' + param + '"]')
      .getByRole("button", { name: "Offset", exact: true });
  live!.send(
    JSON.stringify({
      BOARD_ID: id,
      SENSOR_ID: 19,
      propNames: ["PRS", "FLW"],
      UT64: start + 31000,
      ts: start + 32000,
      PRS_MEAN: 79,
      FLW_MEAN: 3.5,
    }),
  );
  await offset("PRS").click();
  await expect(page.getByRole("dialog")).toContainText("79 mBar");
  await captureScreen(page, "offset");
  await page.getByLabel("New value").fill("4001");
  await button("Apply new offset").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(writes).toHaveLength(1);
  await page.getByLabel("New value").fill("4");
  await button("Apply new offset").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(writes[1]).toEqual({
    path: "/api/telemetry/setZero",
    body: { boardId: id, userSetZero: '[{"name":"PRS","value":"4"}]' },
  });
  await button("Temperature").click();
  await button("Offset").click();
  await button("Set initial offset").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(writes[2]).toEqual({
    path: "/api/telemetry/clearZero",
    body: { boardId: id, params: '[{"name":"TEMP"}]' },
  });
  await button("Grid view").click();
  if (variant === "ntu") {
    await offset("TURB3").click();
    await button("Cancel").click();
    await button("Turbidity 90°").click();
    await page
      .locator('article[data-metric="T90IR"]')
      .getByRole("button", { name: "Offset" })
      .click();
    await button("Set initial offset").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(writes.at(-1)?.body).toEqual({ boardId: id, params: '[{"name":"T90IR"}]' });
    await button("Grid view").click();
  } else {
    await expect(offset("ABS")).toHaveCount(0);
    await expect(offset("T90")).toHaveCount(0);
  }
  const count = writes.length;
  await button("Start Priming").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(variant === "ntu" ? "Step 1 of 4" : "Step 1 of 2");
  await button("Next").click();
  await page.clock.runFor(10000);
  await expect(dialog).toContainText("Sensor verified");
  expect(writes).toHaveLength(count + 1);
  await button("Next").click();
  await button("Next").click();
  await page.clock.runFor(5000);
  await expect.poll(() => writes.length).toBe(count + 2);
  await expect(dialog).toContainText("79 mBar");
  await captureScreen(page, "priming");
  await button("Abort").click();
  await page.clock.runFor(6000);
  expect(writes).toHaveLength(count + 2);
  await button("Start Priming").click();
  await button("Next").click();
  await button("Close command").click();
  await page.clock.runFor(11000);
  expect(writes).toHaveLength(count + 2);
  await button("Start Priming").click();
  await button("Next").click();
  report(false);
  await expect(dialog).toHaveCount(0);
  await expect(button("Start Priming")).toHaveCount(0);
  await expect(button("Identify Docking Station")).toHaveCount(0);
  await page.clock.runFor(11000);
  expect(writes).toHaveLength(count + 2);
  report(true);
  await button("Start Priming").click();
  await button("Next").click();
  await page.evaluate(() => {
    location.hash = "#/";
  });
  await expect(dialog).toHaveCount(0);
  await page.clock.runFor(11000);
  expect(writes).toHaveLength(count + 2);
  expect(errors).toEqual([]);
});
