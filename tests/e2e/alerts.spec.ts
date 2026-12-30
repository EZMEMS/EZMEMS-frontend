import { captureScreen } from "./review";
import { expect, test, type WebSocketRoute, type Route } from "@playwright/test";
test("Board thresholds, stale selection, copy and global notifications", async ({
  page,
  baseURL,
}) => {
  const errors: string[] = [];
  const boards = ["00000123", "00000456", "00000789"];
  const saves: Record<string, unknown>[] = [];
  const live: WebSocketRoute[] = [];
  let connectivity: WebSocketRoute | undefined;
  let held: Route | undefined;
  const types = [
    "TEMP",
    "PRS",
    "FLW",
    "EC",
    "PH",
    ...(process.env.APP_VARIANT
      ? ["ABS", "T90"]
      : ["T90IR", "T90VS", "TDIR", "TDVS", "TDBK", "TDUV"]),
  ].flatMap((prop, i) =>
    ["min", "max"].map((valueType, j) => ({
      prop,
      valueType,
      id: i * 2 + j,
      name:
        ["Process temperature at the treatment station discharge", "Pressure", "Flow", "EC", "pH"][
          i
        ] ?? prop,
      units: [
        ["°C", "mBar", "L/min", "mS/cm", "pH"][i] ??
          (["T90", "T90IR", "T90VS", "TDBK"].includes(prop) ? "NTU" : "AU"),
      ],
      value: j ? 10 : 0,
      psid: 91,
    })),
  );
  page.on("pageerror", () => errors.push("page error"));
  await page.routeWebSocket("**/*", (s) => {
    if (s.url().includes("/live/")) live.push(s);
    else connectivity = s;
  });
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    const reply = (data: unknown) => route.fulfill({ json: { data } });
    if (url.origin === baseURL) {
      if (path === "/" || path.startsWith("/assets/") || path === "/emFavicon.png")
        return route.continue();
      if (path === "/api/admin/getNewSessionUUID") return reply({ sessionUUID: "fixture" });
      if (path === "/api/admin/getSensorTypes") return reply({});
      if (path === "/api/admin/getSensorGroupHierarchyById")
        return reply({ assetHierarchy: [{ id: 1, name: "Plant", parentPlaceId: null }] });
      if (path === "/api/admin/getMyBoards")
        return reply({ boards: boards.map((id) => ({ id, parentId: 1 })) });
      if (path === "/api/admin/getAlertTypes") return reply(types);
      if (path === "/api/admin/getBoardAlerts") {
        const { boardId } = req.postDataJSON();
        if (boardId === boards[2] && !held) {
          held = route;
          return;
        }
        return reply({
          alerts: [{ prop: "FLW", valueType: "min", value: boardId === boards[0] ? -1 : 0 }],
        });
      }
      if (path === "/api/admin/saveBoardAlerts") {
        saves.push(req.postDataJSON());
        if (req.postDataJSON().boardId === boards[2]) return reply({ success: false });
        return reply({ success: true });
      }
      if (path === "/api/markers/getMarkers") return reply([]);
      if (path === "/api/telemetry/get") return route.fulfill({ json: { results: {} } });
    }
    errors.push(path);
    return route.abort();
  });
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const select = (i: number) => page.locator(".board").getByText(boards[i]!).click();
  const flow = page.getByLabel("Flow min", { exact: true });
  await page.goto("/#/alerts");
  await select(2);
  await expect.poll(() => !!held).toBeTruthy();
  await select(0);
  await expect(flow).toHaveValue("-1");
  await held!.fulfill({ json: { data: { alerts: [] } } }).catch(() => {});
  await expect(flow).toHaveValue("-1");
  await click("Edit");
  await flow.fill("-0.125");
  await page.getByLabel("Enable EC max").check();
  await page.getByLabel("EC max", { exact: true }).fill("0");
  await captureScreen(page, "edit");
  if (process.env.VISUAL_RUN) {
    await click("Dark theme");
    await captureScreen(page, "edit");
    await click("Dark theme");
  }
  await click("Save");
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toBeVisible();
  await expect(flow).toBeDisabled();
  expect(saves[0]).toMatchObject({
    boardId: boards[0],
    psid: 2,
    alerts: expect.arrayContaining([
      expect.objectContaining({ prop: "EC", valueType: "max", value: 0, enabled: true, psid: 91 }),
      expect.objectContaining({ prop: "FLW", value: -0.125 }),
    ]),
  });
  await click("Edit");
  await flow.fill("3");
  await click("Cancel");
  await expect(flow).toHaveValue("-0.125");
  await click("Alarm sets");
  const modal = page.getByRole("dialog");
  await modal.getByRole("checkbox", { name: boards[1]! }).check();
  await captureScreen(page, "copy");
  await click("Apply settings");
  await expect(modal).toHaveCount(0);
  expect(saves).toHaveLength(2);
  expect(saves[1]).toMatchObject({
    boardId: boards[1],
    alerts: expect.arrayContaining([
      expect.objectContaining({ prop: "FLW", value: -0.125 }),
      expect.objectContaining({ enabled: false, value: "" }),
    ]),
  });
  await click("Alarm sets");
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Alarm sets", exact: true })).toBeFocused();
  await click("Alarm sets");
  const target = (i: number) => modal.getByRole("checkbox", { name: boards[i]! });
  await expect(target(0)).toBeDisabled();
  await target(1).check();
  await target(2).check();
  await click("Apply settings");
  await expect(modal.getByRole("alert")).toContainText("Confirmed 1 of 2");
  await expect(target(1)).not.toBeChecked();
  await expect(target(2)).toBeChecked();
  await click("Cancel");
  expect(saves.map((s) => s.boardId)).toEqual([boards[0], boards[1], boards[1], boards[2]]);
  const send = (i: number, when: number) =>
    live.at(-1)!.send(
      JSON.stringify({
        alert: {
          BOARD_ID: boards[i],
          when,
          valueType: "min",
          prop: "FLW",
          alertType: 5,
          value: -0.125,
          payload: { FLW: 0 },
        },
      }),
    );
  await expect.poll(() => live.length).toBe(1);
  connectivity!.send(
    JSON.stringify({
      boardInfo: [{ BOARD_ID: boards[0], ts: Date.now(), SENSOR_CONNECTED: true, SENSOR_ID: 12 }],
    }),
  );
  send(1, 1000);
  send(1, 2000);
  await expect(page.getByRole("alert")).toHaveCount(1);
  await click("Snooze");
  send(1, 3000);
  send(0, 4000);
  await expect(page.getByRole("alert")).toContainText(boards[0]!);
  await click("Dark theme");
  await captureScreen(page, "notification");
  await page.getByRole("link", { name: "Telemetry" }).click();
  await expect(page.getByRole("alert")).toContainText("0 L/min");
  await click("Acknowledge");
  send(0, 4000);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await live[0]!.close({ code: 1012 });
  await expect.poll(() => live.length).toBe(2);
  send(0, 5000);
  await expect(page.getByRole("alert")).toHaveCount(1);
  expect(errors).toEqual([]);
});
