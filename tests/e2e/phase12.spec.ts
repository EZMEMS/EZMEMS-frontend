import { test, expect, type Page, type Route } from "@playwright/test";
import { start, tileFixture } from "../tileFixture";
const folder =
  "review/phase12/" + (process.env.APP_VARIANT === "Absorbance" ? "abs" : "ntu") + "-" + Date.now();
const ids = ["00000123", "00000456"];
async function fixture(
  page: Page,
  baseURL: string | undefined,
  handle: (route: Route, url: URL) => Promise<void> | undefined,
) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket("**/*", (socket) => {
    if (socket.url().includes("/connectivity/"))
      socket.onMessage(() =>
        socket.send(
          JSON.stringify({
            boardInfo: ids.map((BOARD_ID) => ({
              BOARD_ID,
              ts: Date.now(),
              SENSOR_CONNECTED: true,
              SENSOR_ID: 5,
            })),
          }),
        ),
      );
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url()),
      path = url.pathname;
    if (url.origin !== baseURL) return route.abort();
    if (path === "/" || path.startsWith("/assets/") || path === "/emFavicon.png")
      return route.continue();
    const reply = (data: unknown) => route.fulfill({ json: { data } });
    if (path === "/api/admin/getNewSessionUUID") return reply({ sessionUUID: "fixture" });
    if (path === "/api/admin/getSensorTypes") return reply({});
    if (path === "/api/admin/getSensorGroupHierarchyById")
      return reply({ assetHierarchy: [{ id: 0, name: "Plant", parentPlaceId: null }] });
    if (path === "/api/admin/getMyBoards")
      return reply({ boards: ids.map((id) => ({ id, parentId: null })) });
    if (path === "/api/telemetry/get" && url.searchParams.get("download") === "false")
      return route.fulfill({ json: { results: tileFixture() } });
    const handled = handle(route, url);
    if (handled) return handled;
    if (["getLabels", "getRecordings", "getMarkers"].includes(path.split("/").at(-1)!))
      return reply([]);
    errors.push(path);
    return route.abort();
  });
  await page.addInitScript((t) => {
    localStorage.setItem("INIT_IS_STATIC", "true");
    localStorage.setItem("INIT_DATES", JSON.stringify({ from: t, to: t + 30000 }));
  }, start);
  await page.goto("/#/telemetry");
  await page.locator(".board").getByText(ids[0]!, { exact: true }).click();
  return {
    errors,
    button: (name: string) => page.getByRole("button", { name, exact: true }),
    capture: (name: string) => page.screenshot({ path: folder + "/" + name + ".png" }),
  };
}
test("exports originals, stops transfer and retries explicitly", async ({ page, baseURL }) => {
  const requests: URLSearchParams[] = [];
  let held: Route | undefined;
  const { button, capture, errors } = await fixture(page, baseURL, (route, url) => {
    if (url.pathname !== "/api/telemetry/get") return;
    requests.push(url.searchParams);
    if (requests.length === 1) {
      held = route;
      return Promise.resolve();
    }
    if (requests.length === 2) return route.fulfill({ json: { error: "unavailable" } });
    return route.fulfill({
      body: Buffer.from([1, 0, 254]),
      headers: { "Content-Disposition": 'attachment; filename="original.bin"' },
    });
  });
  await button("Temperature").click();
  await button("Download telemetry").click();
  await expect.poll(() => !!held).toBe(true);
  await capture("export");
  await button("Stop download").click();
  await held!.fulfill({ body: "discard" }).catch(() => {});
  await expect(page.getByText("Download cancelled")).toBeVisible();
  await button("Download telemetry").click();
  await expect(page.getByText("Download failed.", { exact: false })).toBeVisible();
  const file = page.waitForEvent("download");
  await button("Download telemetry").click();
  expect((await file).suggestedFilename()).toBe("original.bin");
  expect(requests).toHaveLength(3);
  expect(requests[0]?.get("limit")).toBe("500000");
  expect(requests[0]?.get("boardId")).toBe(ids[0]);
  expect(requests[0]?.get("tsFrom")).toBe(String(start));
  expect(requests[0]?.get("propNames")).toContain("ABS,T90,UV");
  expect(errors).toEqual([]);
});
