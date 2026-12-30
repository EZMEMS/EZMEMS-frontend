import { captureScreen } from "./review";
import { test, expect, type WebSocketRoute } from "@playwright/test";
import { start, tileFixture } from "../tileFixture";

test("individual charts, zoom, reload, recovery and offline history", async ({ page, baseURL }) => {
  const board = "00000123",
    other = "00000456";
  let conn: WebSocketRoute | undefined, live: WebSocketRoute | undefined;
  const unexpected: string[] = [],
    queries: URLSearchParams[] = [];
  page.on("pageerror", (e) => unexpected.push(e.message));
  await page.routeWebSocket("**/*", (socket) => {
    if (socket.url().includes("/connectivity/")) conn = socket;
    else if (socket.url().includes("/live/")) live = socket;
    else unexpected.push("socket");
  });
  const pressure = [
    0, 1, 2, 3, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30,
    55,
  ].map((t, i) => {
    const mean = 1200 + 100 * Math.sin(i * 0.55);
    return {
      UT64: start + t * 1000,
      ts: start + 99999 - i,
      PRS_MEAN: mean,
      PRS_MIN: mean - 40,
      PRS_MAX: mean + 80,
      PRS_UNFILTERED: mean + 30 * Math.cos(i),
      PRS_FRQ: i,
    };
  });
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
        return reply({ boards: [board, other].map((id) => ({ id, parentId: null })) });
      if (p === "/api/telemetry/get" && route.request().method() === "GET") {
        const q = u.searchParams;
        queries.push(q);
        const from = Number(q.get("tsFrom")),
          to = Number(q.get("tsUntil"));
        const temp = Array.from({ length: 2001 }, (_, i) => ({
          UT64: from + Math.floor(((to - from) * i) / 2000),
          ts: start - i,
          TEMP: 20 + 7 * Math.sin(i / 130) + 3 * Math.cos(i / 90),
        }));
        const source: Record<string, unknown[]> =
          q.get("boardId") === other
            ? {
                PRS: [{ UT64: start + 12000, PRS_MEAN: null }],
                EC: [{ UT64: start + 15000, ts: start, EC: 0 }],
              }
            : {
                ...tileFixture(),
                TEMP: temp,
                PRS: pressure.filter((r) => r.UT64 >= from && r.UT64 <= to),
              };
        const results = Object.fromEntries(
          q
            .get("propNames")!
            .split(",")
            .map((k) => [k, source[k] ?? []]),
        );
        return route.fulfill({ json: { results } });
      }
    }
    unexpected.push("request");
    return route.abort();
  });

  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await captureScreen(page, name);
  };
  await page.clock.setFixedTime(start + 33000);
  await page.addInitScript(
    (time) =>
      localStorage.setItem("INIT_DATES", JSON.stringify({ from: time - 15000, to: time + 45000 })),
    start,
  );
  await page.goto("/#/telemetry");
  await expect.poll(() => !!conn && !!live).toBe(true);
  conn!.send(
    JSON.stringify({
      boardInfo: [{ BOARD_ID: board, SENSOR_ID: 1, SENSOR_CONNECTED: true, ts: start + 33000 }],
    }),
  );
  const select = (id: string) => page.locator(".board").getByText(id, { exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const plot = page.locator(".single-plot"),
    card = page.getByRole("tooltip");
  const bars = plot.locator("rect"),
    brush = page.locator(".time-brush");
  const left = page.getByRole("slider", { name: "Selection start" }),
    right = page.getByRole("slider", { name: "Selection end" });
  await button("Pressure").click();
  await select(board);
  await expect(plot).toHaveAttribute("data-to", String(start + 30000));
  await expect(plot.locator("g[data-field]")).toHaveCount(4);
  await expect(brush).toHaveCount(0);
  await expect(card).toContainText("24.000 Hz");
  await capture("pressure-live");
  const previous = live;
  await previous!.close({ code: 1011 });
  await expect.poll(() => live !== previous, { timeout: 15000 }).toBe(true);
  await expect.poll(() => queries.length).toBeGreaterThan(1);
  await expect(plot).toBeVisible();
  await button("EC").click();
  const beforeReplay = queries.length;
  for (let i = 0; i < 8; i++)
    live!.send(
      JSON.stringify({
        BOARD_ID: board,
        propNames: ["EC"],
        UT64: start + 31000 + 100 * i,
        ts: start + 99000 - i,
        EC: i + 1,
      }),
    );
  await page.clock.setFixedTime(start + 35000);
  await expect(card).toContainText("8.00 mS/cm");
  const replay = (mode: string) =>
    page.evaluate((mode) => {
      const key = "ezmems.telemetry.averaging.v1";
      const newValue = JSON.stringify({
        version: 1,
        properties: { EC: { mode, targetPoints: 10 } },
      });
      localStorage.setItem(key, newValue);
      window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
    }, mode);
  await capture("ec");
  await replay("mean");
  await expect(card).toContainText("4.50 mS/cm");
  await replay("raw");
  await expect(card).toContainText("8.00 mS/cm");
  expect(queries).toHaveLength(beforeReplay);
  await button("Flow").click();
  await expect(card).toContainText("-2.123 L/min");
  await expect(card).toContainText("1.234 Hz");
  await capture("flow");
  await button("Tooltip").click();
  await expect(card).toHaveCount(0);
  await button("pH").click();
  await expect(card).toContainText("7.13 pH");
  await capture("ph");
  await button("Temperature").click();
  // Recovery requested through PC now, including the gated three-second tail.
  await expect(plot).toHaveAttribute("data-to", String(start + 32000));
  await expect(bars).toHaveCount(90);
  await page.getByRole("combobox", { name: "Units", exact: true }).selectOption("°F");
  await expect(plot).toHaveAttribute("data-low", "32");
  await expect(card).toContainText("°F");
  const min = page.getByRole("spinbutton", { name: "Min" });
  await min.fill("90");
  await expect(plot).toHaveAttribute("data-low", "90");
  await expect(bars).toHaveCount(0);
  await min.fill("");
  await expect(plot).toHaveAttribute("data-low", "90");
  await expect(bars).toHaveCount(0);
  await min.fill("0");
  await expect(plot).toHaveAttribute("data-low", "0");
  await button("Auto scaling Custom Y axis").click();
  await expect(plot).not.toHaveAttribute("data-low", "32");
  await button("Dark theme").click();
  await plot.hover({ position: { x: 260, y: 150 } });
  await expect(card).toContainText("Temperature · average");
  await capture("temperature-hover-dark");
  await button("Pressure").click();
  await button("Realtime Static").click();
  await expect(brush).toBeVisible();
  await expect(plot.locator('[data-field="PRS"] [data-gap="dotted"]')).toHaveCount(1);
  const line = plot.locator('[data-field="PRS"] path').first();
  const box = await line.evaluate((el) => {
    const { x, width } = (el as SVGPathElement).getBBox();
    return { x, width };
  });
  expect(box.x).toBeCloseTo(25);
  expect(box.width).toBeCloseTo(50);
  const count = queries.length;
  await right.press("ArrowLeft");
  await expect(card).toContainText("Latest visible value");
  await expect(card).toContainText("23.000 Hz");
  await expect(plot).toHaveAttribute("data-to", String(start + 29000));
  await left.press("ArrowRight");
  await expect(plot).toHaveAttribute("data-from", String(start + 1000));
  await right.press("Escape");
  await expect(button("Reload selection")).toHaveCount(0);
  const track = (await brush.boundingBox())!;
  const drag = async (x: number, target: number) => {
    await page.mouse.move(x, track.y + 7);
    await page.mouse.down();
    await page.mouse.move(target, track.y + 7, { steps: 5 });
    await page.mouse.up();
  };
  await drag(track.x, track.x + (track.width * 25) / 60);
  await expect(plot).toHaveAttribute("data-from", String(start + 10000));
  await drag(track.x + track.width * 0.75 + 6, track.x + (track.width * 35) / 60);
  await expect(plot).toHaveAttribute("data-to", String(start + 20000));
  await drag(track.x + track.width * 0.5, track.x + (track.width * 32) / 60);
  await expect(plot).toHaveAttribute("data-from", String(start + 12000));
  await expect(plot).toHaveAttribute("data-to", String(start + 22000));
  await expect.poll(() => queries.length).toBe(count + 5);
  await page.setViewportSize({ width: 1366, height: 768 });
  await capture("pressure-zoom-dark");
  await button("Reload selection").click();
  await expect(brush).toBeVisible();
  await expect(button("Reload selection")).toHaveCount(0);
  expect(queries.at(-1)!.get("tsFrom")).toBe(String(start + 12000));
  expect(queries.at(-1)!.get("tsUntil")).toBe(String(start + 22000));
  await right.press("ArrowLeft");
  await button("From").click();
  await page.getByLabel("From date and time").press("Escape");
  await expect.poll(() => queries.at(-1)?.get("tsUntil")).toBe(String(start + 21000));
  await button("Temperature").click();
  await expect(bars).toHaveCount(90);
  const tempRequests = queries.length;
  await left.press("End");
  await expect(bars).toHaveCount(1);
  await expect(plot).toHaveAttribute("data-from", String(start + 21000));
  await expect(plot).toHaveAttribute("data-to", String(start + 21000));
  // A singleton refinement collapses all fixture UT64s to the same time.
  // Wait for the first retained response value (23 °C), not the preview.
  await expect
    .poll(async () => Number(await bars.first().getAttribute("data-value")))
    .toBeCloseTo(73.4);
  const lastValue = Number(await bars.first().getAttribute("data-value"));
  await page.getByRole("combobox", { name: "Units", exact: true }).selectOption("°C");
  await expect(bars).toHaveCount(1);
  expect(Number(await bars.first().getAttribute("data-value"))).toBeCloseTo(
    ((lastValue - 32) * 5) / 9,
  );
  await left.press("Home");
  await expect(bars).toHaveCount(90);
  expect(queries).toHaveLength(tempRequests + 1);
  await button("Pressure").click();
  await right.press("ArrowLeft");
  await select(other);
  await expect(button("Reload selection")).toHaveCount(0);
  await expect(page.getByText("No valid measurements")).toBeVisible();
  await expect(button("Offset")).toHaveCount(0);
  await button("EC").click();
  await expect(card).toContainText("0.00 mS/cm");
  await expect(brush).toHaveCount(0);
  await capture("offline-singleton");
  await button("Realtime Static").click();
  await expect(button("History")).toBeVisible();
  await button("History").click();
  await expect(card).toContainText("0.00 mS/cm");
  expect(unexpected).toEqual([]);
});
