import { test, expect, type WebSocketRoute } from "@playwright/test";
import { start, tileFixture } from "../tileFixture";
const abs = process.env.APP_VARIANT === "Absorbance";
test("optical readings, static selection, offline history and reconnection", async ({
  page,
  baseURL,
}) => {
  const board = "00000123",
    other = "00000456";
  let live: WebSocketRoute | undefined, conn: WebSocketRoute | undefined;
  const queries: URLSearchParams[] = [],
    errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket("**/*", (s) => {
    if (s.url().includes("/connectivity/")) conn = s;
    else if (s.url().includes("/live/")) live = s;
    else errors.push("socket");
  });
  const rows: Record<string, Array<{ UT64: number; [k: string]: unknown }>> = {
    ...tileFixture(),
    T90VS: [{ UT64: start + 12345, T90VS: 0, ts: start + 999 }],
    TDIR: [
      { UT64: start + 15000, TDIR: -1.25 },
      { UT64: start + 16000, TDIR: null },
      { UT64: start + 18000, TDIR: 0 },
    ],
  };
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url()),
      p = u.pathname;
    const reply = (data: unknown) => route.fulfill({ json: { data } });
    if (u.origin === baseURL) {
      if (p === "/" || p.startsWith("/assets/") || p === "/emFavicon.png") return route.continue();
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
        const results = Object.fromEntries(
          q
            .get("propNames")!
            .split(",")
            .map((k) => [
              k,
              (rows[k] ?? []).filter(
                (r) =>
                  r.UT64 >= from &&
                  r.UT64 <= to &&
                  (q.get("boardId") === board || k === "TDUV" || k === "ABS"),
              ),
            ]),
        );
        return route.fulfill({ json: { results } });
      }
    }
    errors.push("request");
    return route.abort();
  });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const select = (id: string) => page.locator(".board").getByText(id, { exact: true }).click();
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "review/" + (abs ? "m20/abs-" : "m19/ntu-") + name + ".png",
      animations: "disabled",
    });
  };
  await page.clock.setFixedTime(start + 33000);
  await page.addInitScript(
    (t) => localStorage.setItem("INIT_DATES", JSON.stringify({ from: t - 15000, to: t + 45000 })),
    start,
  );
  await page.goto("/#/telemetry");
  await expect.poll(() => !!conn && !!live).toBe(true);
  conn!.send(
    JSON.stringify({
      boardInfo: [{ BOARD_ID: board, SENSOR_CONNECTED: true, SENSOR_ID: 1, ts: Date.now() }],
    }),
  );
  await select(board);
  await expect(page.locator("[data-param=TEMP] .measure")).toBeVisible();
  const recover = async () => {
    const previous = live,
      n = queries.length;
    await previous!.close({ code: 1011 });
    await expect.poll(() => live !== previous, { timeout: 15000 }).toBe(true);
    await expect.poll(() => queries.length).toBeGreaterThan(n);
  };
  if (!abs) {
    await button("Turbidity 90°").click();
    const panel = (p: string) => page.locator('article[data-metric="' + p + '"]');
    const plots = page.locator(".turbidity article");
    await expect(plots).toHaveCount(2);
    await expect(panel("T90IR")).toContainText("12.59 NTU");
    await expect(panel("T90VS")).toContainText("0.00 NTU");
    await button("Tooltip 465 NM").click();
    await expect(panel("T90VS").getByRole("tooltip")).toHaveCount(0);
    await expect(panel("T90IR").getByRole("tooltip")).toHaveCount(1);
    await button("Tooltip 465 NM").click();
    await capture("90-live");
    await recover();
    await button("Turbidity Backscattered").click();
    await expect(panel("TDBK")).toContainText("-3.56 NTU");
    await button("Turbidity Direct").click();
    await expect(plots).toHaveCount(3);
    await expect(panel("TDIR")).toContainText("0.00 AU");
    await expect(panel("TDVS")).toContainText("0.01 AU");
    await expect(panel("TDUV")).toContainText("1.13 AU");
    await button("Auto scaling Custom Y axis").click();
    await page.getByRole("spinbutton", { name: "min" }).fill("-2");
    await page.getByRole("spinbutton", { name: "max" }).fill("2");
    await expect(page.locator('.single-plot[data-low="-2"][data-high="2"]')).toHaveCount(3);
    await button("Auto scaling Custom Y axis").click();
    await button("Dark theme").click();
    await button("Realtime Static").click();
    const end = page.getByRole("slider", { name: "Selection end" });
    await expect(end).toBeVisible();
    await page.setViewportSize({ width: 1366, height: 768 });
    const count = queries.length;
    await end.press("ArrowLeft");
    await expect(page.locator('.single-plot[data-to="' + (start + 29000) + '"]')).toHaveCount(3);
    const hit = panel("TDIR").locator(".single-hit");
    const box = (await hit.boundingBox())!;
    await hit.hover({ position: { x: (box.width * 15) / 29, y: box.height * 0.4 } });
    await expect(panel("TDIR")).toContainText("-1.25 AU");
    await capture("direct-zoom-dark");
    expect(queries).toHaveLength(count);
    await button("Reload selection").click();
    await expect.poll(() => queries.at(-1)?.get("tsUntil")).toBe(String(start + 29000));
    await select(other);
    await expect(plots).toHaveCount(1);
    await expect(panel("TDUV")).toBeVisible();
    await expect(button("Offset unavailable")).toHaveCount(0);
    await button("Realtime Static").click();
    await button("History").click();
    await expect(panel("TDUV")).toBeVisible();
  }
  expect(errors).toEqual([]);
});
