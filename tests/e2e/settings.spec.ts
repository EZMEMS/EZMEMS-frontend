import { captureScreen } from "./review";
import { expect, test } from "@playwright/test";

test("default settings, cancel, theme and origin-local persistence", async ({ page, baseURL }) => {
  const unexpected: string[] = [];
  page.on("pageerror", () => unexpected.push("page error"));
  await page.routeWebSocket("**/*", (socket) => {
    if (!/^\/api\/telemetry\/(live|connectivity)\/fixture$/.test(new URL(socket.url()).pathname))
      unexpected.push("socket");
    socket.onMessage((frame) => {
      if (!socket.url().includes("/connectivity/") || frame !== "[]")
        unexpected.push("unexpected frame");
    });
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (
      url.origin === baseURL &&
      url.pathname === "/api/admin/getSensorGroupHierarchyById" &&
      route.request().method() === "POST"
    )
      return route.fulfill({
        json: { data: { assetHierarchy: [{ id: 1, name: "Plant", parentPlaceId: null }] } },
      });
    if (url.origin === baseURL && route.request().method() === "GET") {
      if (url.pathname === "/api/admin/getMyBoards")
        return route.fulfill({ json: { data: { boards: [] } } });
      if (
        url.pathname === "/" ||
        url.pathname.startsWith("/assets/") ||
        url.pathname === "/emFavicon.png"
      )
        return route.continue();
      if (url.pathname === "/api/admin/getNewSessionUUID")
        return route.fulfill({ json: { data: { sessionUUID: "fixture" } } });
      if (url.pathname === "/api/admin/getSensorTypes")
        return route.fulfill({ json: { data: {} } });
    }
    unexpected.push("request");
    return route.abort();
  });
  const variant = process.env.APP_VARIANT === "Absorbance" ? "abs" : "ntu";
  const capture = async (name: string) => {
    await captureScreen(page, name);
  };
  const open = () => page.getByRole("button", { name: "Settings", exact: true }).click();
  const button = (name: string) =>
    page.getByRole("dialog").getByRole("button", { name, exact: true });
  const select = async (label: string, value: string) => {
    await button(label).click();
    await button(value).click();
  };
  await page.addInitScript(() => {
    Object.defineProperty(window, "showDirectoryPicker", {
      value: async () => ({ name: "fixture", kind: "directory" }),
    });
  });
  await page.goto("/");
  await open();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("switch")).toHaveCount(variant === "abs" ? 5 : 8);
  await expect(button("Period")).toHaveText("30 sec");
  await expect(dialog.getByText("Static")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await capture("defaults");
  if (variant === "ntu") {
    const back = dialog.getByRole("switch", { name: "Turbidity Backscattered" });
    await back.scrollIntoViewIfNeeded();
    await expect(back).toBeInViewport();
    await capture("turbidity");
  }
  await select("Pressure", "Bar");
  await button("Cancel").click();
  await open();
  await expect(button("Pressure")).toHaveText("mBar");
  await select("Pressure", "Bar");
  await select("Temperature", "Fahrenheit");
  await select("Period", "5 min");
  await select("Run every", "hourly");
  await button("Browse...").click();
  await expect(dialog.getByLabel("Backup location")).toHaveValue(".../fixture");
  await dialog.getByRole("switch", { name: "Pressure" }).click();
  await dialog.getByRole("spinbutton", { name: "Pressure Y min" }).fill("0");
  await dialog.getByRole("spinbutton", { name: "Pressure Y max" }).fill("8");
  await button("Set as default").click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await page.getByRole("button", { name: "Dark theme" }).click();
  await open();
  await expect(button("Pressure")).toHaveText("Bar");
  await expect(button("Temperature")).toHaveText("Fahrenheit");
  await expect(button("Period")).toHaveText("5 min");
  await expect(button("Run every")).toHaveText("hourly");
  await expect(dialog.getByLabel("Backup location")).toHaveValue(".../fixture");
  await expect(dialog.getByRole("spinbutton", { name: "Pressure Y min" })).toHaveValue("0");
  await expect(dialog.getByRole("spinbutton", { name: "Pressure Y max" })).toHaveValue("8");
  await capture("custom-dark");
  await button("Period").click();
  await capture("period");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await open();
  await page.mouse.click(10, 10);
  await expect(dialog).toBeHidden();
  expect(unexpected).toEqual([]);
});
