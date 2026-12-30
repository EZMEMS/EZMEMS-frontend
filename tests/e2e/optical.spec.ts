import { captureScreen } from "./review";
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
  let receipt = start + 33000;
  function report() {
    conn!.send(
      JSON.stringify({
        boardInfo: [{ BOARD_ID: board, SENSOR_CONNECTED: true, SENSOR_ID: 1, ts: receipt }],
      }),
    );
  }
  await page.routeWebSocket("**/*", (s) => {
    if (s.url().includes("/connectivity/")) {
      conn = s;
      s.onMessage(report);
    } else if (s.url().includes("/live/")) live = s;
    else errors.push("socket");
  });
  const rows: Record<string, Array<{ UT64: number; [k: string]: unknown }>> = {
    ...tileFixture(),
    ABS: [
      { UT64: start, ts: start + 90000, 415: 0, 445: -0.2 },
      { UT64: start + 10000, ts: start + 1, 415: 0.99, 515: 0.5, 555: 0.72 },
      {
        UT64: start + 20000,
        ts: start + 80,
        415: 1.11,
        445: 0.56,
        480: 0.42,
        515: 0.44,
        555: 0.78,
        590: 1.04,
        630: 0.9,
        680: 0.3,
        880: 0.56,
      },
      { UT64: start + 29000, ts: start + 14, 415: null, 880: 0.85 },
    ],
    UV: [
      { UT64: start + 5000, ts: start + 900, "UV-C ABS": 0.61, "UV-B ABS": 0.74 },
      { UT64: start + 26000, ts: start + 4, "UV-A ABS": 0.44 },
    ],
    T90: [
      { UT64: start, ts: start + 500, 415: 0 },
      {
        UT64: start + 28000,
        ts: start + 99,
        445: -2.55,
        515: 4.18,
        555: 5.13,
        590: 5.86,
        630: 6,
        680: 11.51,
        880: 7.11,
      },
    ],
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
    await captureScreen(page, name);
  };
  await page.clock.setFixedTime(start + 33000);
  await page.addInitScript(
    (t) => localStorage.setItem("INIT_DATES", JSON.stringify({ from: t - 15000, to: t + 45000 })),
    start,
  );
  await page.goto("/#/telemetry");
  await expect.poll(() => !!conn && !!live).toBe(true);
  report();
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
    await expect.poll(() => queries.length).toBe(count + 1);
    await button("Reload selection").click();
    await expect.poll(() => queries.at(-1)?.get("tsUntil")).toBe(String(start + 29000));
    await select(other);
    await expect(plots).toHaveCount(1);
    await expect(panel("TDUV")).toBeVisible();
    await expect(button("Offset unavailable")).toHaveCount(0);
    await button("Realtime Static").click();
    await button("History").click();
    await expect(panel("TDUV")).toBeVisible();
  } else {
    const band = (c: string) => page.locator('[data-spectrum=ABS] [data-channel="' + c + '"]');
    const selected = page.locator(".channel-card:not(.hover)");
    const plot = page.locator(".channel-plot");
    const ruler = page.getByRole("slider", { name: "Timestamp" });
    await expect(band("415")).toHaveAttribute("data-time", String(start + 20000));
    await expect(band("415")).toHaveAttribute("data-held", "true");
    await expect(band("UV-A")).toHaveAttribute("data-time", String(start + 26000));
    await expect(page.locator("[data-spectrum=T90] [data-channel^=UV]")).toHaveCount(0);
    await capture("grid");
    await button("Compact view").click();
    await expect(band("880")).toHaveAttribute("data-time", String(start + 29000));
    await capture("compact");
    await button("List view").click();
    await expect(page.locator(".list-plot")).toBeVisible();
    await button("Absorbance Spectrum").click();
    await expect(plot).toBeVisible();
    await band("415").locator("button").click();
    await expect(selected).toContainText("1.11 AU");
    await expect(selected).toContainText("Retained");
    await capture("live");
    // Delayed and partial live cycles leave unrelated channels intact.
    live!.send(
      JSON.stringify({
        BOARD_ID: board,
        propNames: ["ABS"],
        UT64: start + 31000,
        ts: start + 80000,
        445: 0,
      }),
    );
    live!.send(
      JSON.stringify({
        BOARD_ID: board,
        propNames: ["ABS"],
        UT64: start + 32000,
        ts: start + 77000,
        880: -0.4,
      }),
    );
    await page.clock.setFixedTime(start + 36000);
    await expect(band("445")).toHaveAttribute("data-time", String(start + 31000));
    await expect(band("880")).toHaveAttribute("data-time", String(start + 32000));
    await expect(band("415")).toHaveAttribute("data-time", String(start + 20000));
    receipt = start + 203000;
    await page.clock.setFixedTime(receipt);
    report();
    await expect(band("415").locator("button")).toHaveCount(0);
    await expect(band("445")).toHaveAttribute("data-time", String(start + 31000));
    await expect(band("UV-A")).toHaveAttribute("data-time", String(start + 26000));
    await recover();
    await button("Realtime Static").click();
    await expect(ruler).toBeVisible();
    await expect(ruler).toHaveAttribute("aria-valuemax", "5");
    await expect(button("415")).toHaveAttribute("aria-pressed", "true");
    const n = queries.length;
    await ruler.press("Home");
    await expect(selected).toContainText("0.00 AU");
    await expect(band("880").locator("button")).toHaveCount(0);
    await ruler.press("ArrowRight");
    await expect(selected).toHaveAttribute("data-time", String(start));
    await expect(band("UV-C")).toHaveAttribute("data-time", String(start + 5000));
    await expect(band("UV-A").locator("button")).toHaveCount(0);
    const box = (await plot.boundingBox())!;
    await plot.click({ position: { x: (box.width * 25) / 60, y: box.height * 0.75 } });
    await expect(selected).toContainText("0.99 AU");
    const pin = (await ruler.boundingBox())!;
    await page.mouse.move(pin.x + pin.width / 2, pin.y + 10);
    await page.mouse.down();
    await page.mouse.move(box.x + (box.width * 41) / 60, box.y + 40, { steps: 5 });
    await page.mouse.up();
    await expect(ruler).toHaveAttribute("aria-valuenow", "4");
    await expect(selected).toHaveAttribute("data-time", String(start + 20000));
    await button("Auto scaling Custom Y axis").click();
    await page.getByRole("spinbutton", { name: "min" }).fill("-1");
    await page.getByRole("spinbutton", { name: "max" }).fill("2");
    await expect(plot).toHaveAttribute("data-low", "-1");
    await expect(plot).toHaveAttribute("data-high", "2");
    await button("Dark theme").click();
    await page.setViewportSize({ width: 1366, height: 768 });
    const separation = await page
      .locator(".spectra .spectrum-axis")
      .evaluate(
        (axis) =>
          axis.querySelector(".band-value")!.getBoundingClientRect().left -
          axis.querySelector(":scope > span")!.getBoundingClientRect().right,
      );
    expect(separation).toBeGreaterThan(0);
    await capture("ruler-dark");
    expect(queries).toHaveLength(n);
    await button("Turbidity Spectrum").click();
    await expect(page.locator(".channel-buttons button")).toHaveCount(9);
    await button("445").click();
    await expect(selected).toContainText("-2.55 NTU");
    await expect(page.locator(".channel-buttons")).not.toContainText("UV");
    await capture("t90-dark");
    await select(other);
    await expect(page.getByText("NO DATA FOUND")).toBeVisible();
    await button("Absorbance Spectrum").click();
    await expect(ruler).toBeVisible();
    await expect(button("Offset")).toHaveCount(0);
    await button("Realtime Static").click();
    await button("History").click();
    await expect(ruler).toBeVisible();
  }
  expect(errors).toEqual([]);
});
