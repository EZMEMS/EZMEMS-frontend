import { test, expect, type WebSocketRoute } from "@playwright/test";
import { tileFixture, start } from "../tileFixture";
const abs = process.env.APP_VARIANT === "Absorbance";
const brand = process.env.APP_BRAND || "default";
const optics = abs ? ["ABS", "T90"] : ["TURB1", "TURB2", "TURB3", "TURB4", "TURB5", "TURB6"];
test("grid and compact telemetry and property updates", async ({ page, baseURL }) => {
  const unexpected: string[] = [];
  const queries: string[] = [];
  let live: WebSocketRoute | undefined, connectivity: WebSocketRoute | undefined;
  page.on("pageerror", (e) => unexpected.push(e.message));
  await page.routeWebSocket("**/*", (s) => {
    if (s.url().includes("/connectivity/")) connectivity = s;
    else if (s.url().includes("/live/")) live = s;
    else unexpected.push("socket");
  });
  const board = "00000123",
    other = "00000456";
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url()),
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
        return reply({ boards: [board, other].map((id) => ({ id, parentId: null })) });
      if (path === "/api/telemetry/get" && route.request().method() === "GET") {
        const id = url.searchParams.get("boardId")!;
        queries.push(id);
        const history =
          Number(url.searchParams.get("tsUntil")) - Number(url.searchParams.get("tsFrom")) ===
          60000;
        const temperatures = history
          ? [0, 3, 9, 18, 20, 30].map((second, i) => ({
              UT64: start + second * 1000,
              ts: start + 75000 + i,
              TEMP: [14, 19, 7, 26, 11, 23.58][i],
            }))
          : Array.from({ length: 1000 }, (_, i) => ({
              UT64: start + Math.round((i * 30000) / 999),
              ts: start + 75000 + i,
              TEMP: i === 999 ? 23.58 : 18 + 6 * Math.sin(i / 94) + 2 * Math.cos(i / 29),
            }));
        const results =
          id === board
            ? {
                ...tileFixture(),
                TEMP: temperatures,
                PRS: tileFixture().PRS!.filter((_, i) => i < 5 || i >= 10),
                T90VS: tileFixture().T90VS!.slice(12, 13),
              }
            : { PH: [{ UT64: start + 5000, ts: start + 5004, PH: null }] };
        return route.fulfill({ json: { results } });
      }
    }
    unexpected.push("request");
    return route.abort();
  });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const select = (id: string) => page.locator(".board").getByText(id, { exact: true }).click();
  const tile = (p: string) => page.locator('[data-param="' + p + '"]');
  const capture = async (state: string, folder = "m15") => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "review/" + folder + "/" + [abs ? "abs" : "ntu", brand, state].join("-") + ".png",
    });
  };
  await page.clock.setFixedTime(start + 33000);
  await page.addInitScript(
    (time) =>
      localStorage.setItem("INIT_DATES", JSON.stringify({ from: time - 15000, to: time + 45000 })),
    start,
  );
  await page.goto("/#/telemetry");
  await expect.poll(() => !!connectivity && !!live).toBe(true);
  const connect = (ids: string[]) =>
    connectivity!.send(
      JSON.stringify({
        boardInfo: ids.map((BOARD_ID) => ({
          BOARD_ID,
          SENSOR_CONNECTED: true,
          SENSOR_ID: 123,
          ts: Date.now(),
        })),
      }),
    );
  connect([board]);
  await select(board);
  await expect(tile("TEMP").locator(".measure")).toHaveText("23.5°C");
  expect(
    await page.locator(".grid-view li").evaluateAll((nodes) => nodes.map((n) => n.dataset.param)),
  ).toEqual(["TEMP", "PRS", "FLW", "EC", "PH", ...optics]);
  await expect(tile("PH").locator(".measure")).toHaveText("7.13pH");
  await expect(tile("EC").locator(".measure")).toHaveText("0.00mS/cm");
  await expect(tile("FLW")).toContainText("Flow (D)");
  await expect(tile("FLW")).toContainText("-2.123L/min");
  await expect(tile("FLW")).toContainText("Frq: 1.234 Hz");
  await expect(tile("PRS")).toContainText("1234mBar");
  if (abs) await expect(tile("ABS").locator(".spectrum-space")).toHaveAttribute("data-uv", "3");
  else await expect(tile("TURB1")).toContainText("12.5NTU");
  const checkWidth = async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const size = await tile("TEMP").boundingBox();
    expect(size!.width).toBeGreaterThan(150);
    expect(size!.width).toBeLessThan(400);
    await page.setViewportSize({ width: 1920, height: 1080 });
  };
  await checkWidth();
  await expect(tile("PRS").locator('[data-gap="silence"]')).toHaveCount(1);
  const temperatureReview = async (density: "dense" | "sparse", dark: boolean) => {
    const bars = tile("TEMP").locator(".tile-plot rect");
    await expect(bars).toHaveCount(density === "dense" ? 30 : 6);
    if (brand !== "default") return;
    for (const alternate of [false, true]) {
      const theme = dark !== alternate ? "dark" : "light";
      await page.evaluate(() => document.fonts.ready);
      await tile("TEMP").screenshot({
        path: "review/phase7-13/" + (abs ? "abs" : "ntu") + "-" + density + "-" + theme + ".png",
        animations: "disabled",
      });
      await tile("TEMP").locator("h3").click();
      await button("Dark theme").click();
      await button("Grid view").click();
      await expect(bars).toHaveCount(density === "dense" ? 30 : 6);
    }
  };
  await temperatureReview("dense", false);
  await tile(abs ? "ABS" : "TURB2").click();
  await expect(page.locator(abs ? '[data-view="ABS"]' : '[data-view="turb90"]')).toBeVisible();
  await button("Grid view").click();
  const alert = () => live!.send(JSON.stringify({ alert: { BOARD_ID: board, prop: "FLW" } }));
  alert();
  await expect(tile("FLW")).toHaveClass("alert");
  if (brand === "default") await capture("live-alert");
  await button("Compact view").click();
  expect(
    await page
      .locator(".compact-view li")
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.param)),
  ).toEqual(["PRS", "TEMP", "EC", "FLW", "PH", ...optics]);
  await expect(tile("FLW")).not.toHaveClass("alert");
  await expect(tile("FLW")).toContainText("Flow (D)");
  await expect(tile("FLW")).toContainText("-2.123L/min");
  await expect(tile("FLW")).toContainText("Unfiltered: 0.000 L/min");
  await expect(tile("TEMP")).toContainText("23.5°C");
  if (abs) {
    const a = await tile("ABS").boundingBox(),
      b = await tile("T90").boundingBox();
    expect(a!.y).toBe(b!.y);
    expect(a!.x).toBeLessThan(b!.x);
    await tile("ABS").click();
    await expect(page.locator(".compact-view")).toBeVisible();
  }
  await expect(tile("TEMP").locator(".measure span")).toHaveCSS("font-size", /^(51|52)/);
  if (brand === "default") await capture("live", "m16");
  await tile("TEMP").locator(".tab-btn").click();
  await expect(page.locator('[data-view="TEMP"]')).toBeVisible();
  await button("Grid view").click();
  await button("Compact view").click();
  await checkWidth();
  await button("Grid view").click();
  const message = (i: number) =>
    live!.send(
      JSON.stringify({
        BOARD_ID: board,
        propNames: ["TEMP", "EC"],
        UT64: start + 31000 + i * 10,
        ts: start + 90000 + i,
        TEMP: i,
        EC: i,
      }),
    );
  for (let i = 0; i < 110; i++) message(i);
  await expect(tile("TEMP").locator(".measure")).toHaveText("23.5°C");
  await page.clock.setFixedTime(start + 36000);
  await expect(tile("TEMP").locator(".measure")).toHaveText("109.0°C");
  await expect(tile("EC").locator(".measure")).toHaveText("109.00mS/cm");
  await tile("TEMP").locator("h3").click();
  await button("Dark theme").click();
  await page.getByRole("combobox", { name: "Units", exact: true }).selectOption("°F");
  await button("Grid view").click();
  await expect(tile("TEMP")).toContainText("228.2°F");
  expect(queries).toHaveLength(1);
  await tile("PH").click();
  await button("Realtime Static").click();
  await expect(page.locator('[data-view="pH"]')).toBeVisible();
  await button("Grid view").click();
  await expect(tile("TEMP")).toContainText("74.4°F");
  await expect(tile("PRS").locator('[data-gap="silence"]')).toHaveAttribute(
    "stroke-dasharray",
    "0 6",
  );
  await temperatureReview("sparse", true);
  if (brand === "renolit") await capture("dark-history");
  await button("Compact view").click();
  await expect(tile("TEMP")).toContainText("74.4°F");
  if (brand === "renolit") await capture("dark-history", "m16");
  expect(queries).toHaveLength(3);
  await button("Grid view").click();
  await select(other);
  await expect(button("History")).toBeVisible();
  if (!abs && brand === "default") await capture("offline");
  connect([board, other]);
  await expect(tile("TEMP").locator(".lock")).toBeVisible();
  await expect(tile("PH").locator(".measure")).toBeEmpty();
  await expect(tile("FLW")).not.toHaveClass("alert");
  if (abs && brand === "default") await capture("missing");
  await button("Compact view").click();
  await expect(tile("TEMP").locator(".tab-btn")).toBeDisabled();
  await expect(tile("PH").locator(".measure")).toBeEmpty();
  await expect(tile("PH").locator(".tab-btn")).toBeEnabled();
  if (!abs && brand === "default") await capture("missing", "m16");
  expect(queries).toHaveLength(4);
  await tile("PH").locator(".tab-btn").click();
  await button("Realtime Static").click();
  await button("Compact view").click();
  await expect(tile("PH").locator(".measure")).toBeEmpty();
  // The individual PH read is covered by the prior static grid response.
  expect(queries).toEqual([board, board, board, other, other]);
  expect(unexpected).toEqual([]);
});
