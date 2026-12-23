import { test, expect, type WebSocketRoute } from "@playwright/test";
import { tileFixture, start } from "../tileFixture";
const abs = process.env.APP_VARIANT === "Absorbance";
const brand = process.env.APP_BRAND || "default";
const optics = abs ? ["ABS", "T90"] : ["TURB1", "TURB2", "TURB3", "TURB4", "TURB5", "TURB6"];
test("grid telemetry and property updates", async ({ page, baseURL }) => {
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
      if (path === "/api/admin/getNewSessionUUID") return reply({ sessionUUID: "fixture" });
      if (path === "/api/admin/getSensorTypes") return reply({});
      if (path === "/api/admin/getSensorGroupHierarchyById") return reply({ assetHierarchy: [] });
      if (path === "/api/admin/getMyBoards")
        return reply({ boards: [board, other].map((id) => ({ id, parentId: null })) });
      if (path === "/api/telemetry/get" && route.request().method() === "GET") {
        const id = url.searchParams.get("boardId")!;
        queries.push(id);
        const results =
          id === board ? tileFixture() : { PH: [{ UT64: start, ts: start + 4, PH: null }] };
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
  const alert = () => live!.send(JSON.stringify({ alert: { BOARD_ID: board, prop: "FLW" } }));
  alert();
  await expect(tile("FLW")).toHaveClass("alert");
  if (brand === "default") await capture("live-alert");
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
  if (brand === "renolit") await capture("dark-history");
  await select(other);
  await expect(button("History")).toBeVisible();
  if (!abs && brand === "default") await capture("offline");
  connect([board, other]);
  await expect(tile("TEMP").locator(".lock")).toBeVisible();
  await expect(tile("PH").locator(".measure")).toBeEmpty();
  await expect(tile("FLW")).not.toHaveClass("alert");
  if (abs && brand === "default") await capture("missing");
  expect(unexpected).toEqual([]);
});
