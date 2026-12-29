import { test, expect, type WebSocketRoute } from "@playwright/test";
import { start, tileFixture } from "../tileFixture";

test("List keeps each sensor clock across legend edits, recovery, zoom and offline history", async ({
  page,
  baseURL,
}) => {
  const board = "00000123",
    offline = "00000456";
  const variant = process.env.APP_VARIANT === "Absorbance" ? "abs" : "ntu";
  let conn: WebSocketRoute | undefined, live: WebSocketRoute | undefined;
  const queries: URLSearchParams[] = [],
    unexpected: string[] = [];
  page.on("pageerror", (e) => unexpected.push(e.message));
  await page.routeWebSocket("**/*", (socket) => {
    if (socket.url().includes("/connectivity/")) conn = socket;
    else if (socket.url().includes("/live/")) live = socket;
    else unexpected.push("socket");
  });
  const fixture = tileFixture();
  const source: Record<string, Array<{ UT64: number; [key: string]: unknown }>> = {
    ...fixture,
    TEMP: [0, 20].map((t) => ({ UT64: start + t * 1000, ts: start + 90000 - t, TEMP: t })),
    PRS: [5, 10, 25].map((t) => ({
      UT64: start + t * 1000,
      ts: start - t,
      PRS_MEAN: t * 100,
      PRS_MAX: 50000,
    })),
    FLW: [8, 18, 28].map((t) => ({ UT64: start + t * 1000, ts: start + 9000, FLW_MEAN: t })),
    EC: [{ UT64: start + 9500, EC: 0 }],
  };
  const other = { EC: [{ UT64: start + 9500, EC: 0, ts: start + 123 }] } as Record<
    string,
    Array<{ UT64: number; [key: string]: unknown }>
  >;
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url()),
      p = u.pathname;
    const reply = (data: unknown) => route.fulfill({ json: { data } });
    if (u.origin === baseURL) {
      if (p === "/" || p.startsWith("/assets/") || p === "/emFavicon.png") return route.continue();
      if (p === "/api/markers/getMarkers" && route.request().method() === "POST") return reply([]);
      if (p === "/api/admin/getNewSessionUUID") return reply({ sessionUUID: "fixture" });
      if (p === "/api/admin/getSensorTypes") return reply({});
      if (p === "/api/admin/getSensorGroupHierarchyById")
        return reply({ assetHierarchy: [{ id: 0, name: "Plant", parentPlaceId: null }] });
      if (p === "/api/admin/getMyBoards")
        return reply({ boards: [board, offline].map((id) => ({ id, parentId: null })) });
      if (p === "/api/telemetry/get" && route.request().method() === "GET") {
        const q = u.searchParams;
        queries.push(q);
        const from = Number(q.get("tsFrom")),
          to = Number(q.get("tsUntil"));
        const rows = q.get("boardId") === board ? source : other;
        const results = Object.fromEntries(
          q
            .get("propNames")!
            .split(",")
            .map((key) => [key, (rows[key] ?? []).filter((r) => r.UT64 >= from && r.UT64 <= to)]),
        );
        return route.fulfill({ json: { results } });
      }
    }
    unexpected.push("request");
    return route.abort();
  });
  await page.clock.setFixedTime(start + 33000);
  await page.addInitScript(
    (t) => localStorage.setItem("INIT_DATES", JSON.stringify({ from: t - 15000, to: t + 45000 })),
    start,
  );
  const select = (id: string) => page.locator(".board").getByText(id, { exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const legend = page.getByRole("dialog", { name: "Legend" });
  const metric = (name: string) => legend.getByRole("button", { name, exact: true });
  const reading = (name: string) => page.locator('[data-reading="' + name + '"]');
  const axis = (name: string) => page.locator('.list-axis[data-axis="' + name + '"]');
  const plot = page.locator(".list-plot");
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "review/m17/" + variant + "-" + name + ".png",
      animations: "disabled",
    });
  };
  await page.goto("/#/telemetry");
  await expect.poll(() => !!conn && !!live).toBe(true);
  conn!.send(
    JSON.stringify({
      boardInfo: [{ BOARD_ID: board, SENSOR_CONNECTED: true, SENSOR_ID: 1, ts: Date.now() }],
    }),
  );
  await button("List view").click();
  await select(board);
  await expect(plot).toHaveAttribute("data-to", String(start + 30000));
  await expect(page.locator(".list-layer")).toHaveCount(3);
  await expect(reading("TEMP")).toHaveAttribute("data-time", String(start + 20000));
  await expect(reading("PRS")).toHaveAttribute("data-time", String(start + 25000));
  await expect(page.locator(".time-brush")).toHaveCount(0);
  await capture("live");
  const previous = live;
  await previous!.close({ code: 1011 });
  await expect.poll(() => live !== previous, { timeout: 15000 }).toBe(true);
  await expect.poll(() => queries.length).toBeGreaterThan(1);
  await expect(reading("FLW")).toHaveAttribute("data-time", String(start + 28000));
  await button("Realtime Static").click();
  const right = page.getByRole("slider", { name: "Selection end" });
  await expect(right).toBeVisible();
  const count = queries.length;
  const track = (await page.locator(".time-brush").boundingBox())!;
  await page.mouse.move(track.x + track.width, track.y + 7);
  await page.mouse.down();
  await page.mouse.move(track.x + (track.width * 25) / 60, track.y + 7, { steps: 4 });
  expect(queries).toHaveLength(count);
  await page.mouse.up();
  await expect.poll(() => queries.length).toBe(count + 1);
  await expect(plot).toHaveAttribute("data-to", String(start + 10000));
  await right.press("Escape");
  await expect(plot).toHaveAttribute("data-to", String(start + 45000));
  expect(queries.at(-1)!.get("propNames")).toContain("ABS,T90,UV");
  await button("View legend").click();
  await expect(legend.locator("li")).toHaveCount(variant === "ntu" ? 11 : 5);
  await expect(metric("EC")).toHaveAttribute("data-available", "true");
  await metric("EC").click();
  if (variant === "ntu") {
    for (const name of ["Turbidity 90° 880 NM", "Turbidity 90° 465 NM", "Turbidity 180° 880 NM"])
      await metric(name).click();
  }
  await capture("legend");
  await button("Close legend").click();
  await expect(page.locator(".list-axis")).toHaveCount(variant === "ntu" ? 6 : 4);
  await expect(reading("EC")).toContainText("0.00 mS/cm");
  await expect(page.locator("[data-field=PRS_MAX]")).toHaveCount(0);
  const overlay = page.locator(".list-overlay");
  const box = (await overlay.boundingBox())!;
  await overlay.hover({ position: { x: (box.width * 25) / 60, y: box.height * 0.5 } });
  await expect(reading("TEMP")).toContainText("0.0 °C");
  await expect(reading("TEMP")).toHaveAttribute("data-time", String(start));
  await expect(reading("PRS")).toHaveAttribute("data-time", String(start + 10000));
  await expect(reading("FLW")).toHaveAttribute("data-time", String(start + 8000));
  await page.mouse.move(1, 1);
  await button("Tooltip").click();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await button("Tooltip").click();
  await button("Auto scaling Custom Y axis").click();
  const choose = page.getByRole("combobox", { name: "Y axis" });
  await choose.selectOption("TEMP");
  await page.getByRole("spinbutton", { name: "min" }).fill("-4");
  await page.getByRole("spinbutton", { name: "max" }).fill("40");
  await button("Save as default settings").click();
  await choose.selectOption("PRS");
  await page.getByRole("spinbutton", { name: "max" }).fill("2900");
  await expect(axis("TEMP")).toHaveAttribute("data-low", "-4");
  await expect(axis("PRS")).toHaveAttribute("data-high", "2900");
  await button("Auto scaling Custom Y axis").click();
  await button("Dark theme").click();
  await page.setViewportSize({ width: 1366, height: 768 });
  await right.press("ArrowLeft");
  await expect(plot).toHaveAttribute(
    "data-to",
    String(start + (variant === "ntu" ? 29000 : 25000)),
  );
  await expect(reading("FLW")).toHaveAttribute(
    "data-time",
    String(start + (variant === "ntu" ? 28000 : 18000)),
  );
  await capture("zoom-dark");
  await button("From").click();
  await page.getByLabel("From date and time").press("Escape");
  await expect(button("Reload selection")).toBeVisible();
  await expect.poll(() => queries.length).toBe(count + 2);
  await button("Reload selection").click();
  await expect.poll(() => queries.length).toBe(count + 3);
  expect(queries.at(-1)!.get("tsUntil")).toBe(String(start + (variant === "ntu" ? 29000 : 25000)));
  await expect(right).toBeVisible();
  await right.press("ArrowLeft");
  await button("View legend").click();
  await metric("EC").click();
  await button("Close legend").click();
  await expect(button("Reload selection")).toHaveCount(0);
  await select(offline);
  await expect(page.getByText("No selected measurements available")).toBeVisible();
  await button("View legend").click();
  await expect(metric("Temperature")).toHaveAttribute("data-available", "false");
  await metric("EC").click();
  await button("Close legend").click();
  await expect(reading("EC")).toContainText("0.00 mS/cm");
  await expect(page.locator(".list-layer")).toHaveCount(1);
  await button("Realtime Static").click();
  await button("History").click();
  await expect(reading("EC")).toContainText("0.00 mS/cm");
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
    "ezmems.telemetry.legend.v1." + variant,
  );
  expect(saved).toContain("EC");
  expect(unexpected).toEqual([]);
});
