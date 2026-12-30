import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { config } from "../../src/config";
import {
  createSettings,
  readSettings,
  changeBound,
  changeUnit,
  menuScales,
  periods,
} from "../../src/utils/settings";
import { storageKey } from "../../src/utils/averaging";
import { onPrem } from "../../src/context/onPrem";
import { SettingsContext, connectSettings, useSetting } from "../../src/context/SettingsContext";
import { createSocketSession } from "../../src/svc/socketSession";
import { DefSettingsMenu } from "../../src/components/DefSettingsMenu/DefSettingsMenu";
import { mockSockets } from "./mockSockets";

afterEach(() => vi.restoreAllMocks());
function put(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}
function get(key: string): unknown {
  return JSON.parse(localStorage.getItem(key)!);
}
it("initializes missing keys idempotently and computes a separate fifteen-second date window", () => {
  const settings = readSettings(30000);
  expect(settings).toMatchObject({
    period: 30,
    isStatic: false,
    backup: 0,
    dates: { from: 15000, to: 30000 },
    units: { PRS: "mBar", FLW: "L/min", TEMP: "°C", EC: "mS/cm" },
    custom: { pH: false },
  });
  const store = createSettings();
  store.initialize();
  expect(get("INIT_DATES")).toEqual({ from: null, to: null });
  expect(get("INIT_PERIOD")).toBe(30);
  expect(get("INIT_IS_STATIC")).toBe(false);
  expect(get("BACKUP_PER")).toBe(0);
  expect(get("INIT_SC_RANGES")).toMatchObject({ PRS: { Bar: { min: "-0.4", max: "5" } } });
  const write = vi.spyOn(Storage.prototype, "setItem");
  store.initialize();
  expect(write).not.toHaveBeenCalled();
});
it.each(periods)("restores %i seconds", (period) => {
  put("INIT_PERIOD", period);
  expect(readSettings().period).toBe(period);
});
it("restores legacy numbers, booleans, aliases and partial nested objects including epoch zero", () => {
  put("INIT_PERIOD", "1200");
  put("INIT_UNITS", { TMP: "°F", PRS: "Bar", FLW: "bogus" });
  put("INIT_IS_CUST_SC", { PRS: true, EC: false, TEMP: "true" });
  put("INIT_SC_RANGES", {
    PRS: { Bar: { min: 0, max: "12.5" }, PSI: { max: "NaN" } },
    TMP: { "°C": { max: 33 } },
  });
  put("INIT_IS_STATIC", true);
  put("INIT_DATES", { from: 0, to: 999 });
  put("BACKUP_PER", 86400000);
  expect(readSettings()).toMatchObject({
    units: { TEMP: "°F", PRS: "Bar", FLW: "L/min" },
    custom: { PRS: true, EC: false, TEMP: false },
    period: 1200,
    backup: 86400000,
    isStatic: true,
    dates: { from: 0, to: 999 },
    ranges: {
      PRS: { Bar: { min: 0, max: "12.5" }, PSI: { max: 5000 * 0.0145038 } },
      TEMP: { "°C": { min: "0", max: 33 } },
    },
  });
});
it("rejects malformed and unsupported values without rewriting them on launch", () => {
  localStorage.setItem("INIT_UNITS", "{");
  put("INIT_IS_STATIC", "false");
  put("INIT_IS_CUST_SC", []);
  put("INIT_PERIOD", 0);
  put("INIT_SC_RANGES", { PRS: { Bar: { min: false, max: " " } } });
  put("INIT_DATES", { from: 100, to: 50 });
  put("BACKUP_PER", -1);
  createSettings().initialize();
  expect(readSettings(20000)).toMatchObject({
    period: 30,
    isStatic: false,
    backup: 0,
    dates: { from: 5000, to: 20000 },
    units: { PRS: "mBar" },
    custom: { PRS: false },
    ranges: { PRS: { Bar: { min: "-0.4", max: "5" } } },
  });
  expect(localStorage.getItem("INIT_UNITS")).toBe("{");
});
it("preserves foreign and unknown fields while restricting the current build", () => {
  const abs = config.capabilities.variant === "abs";
  const foreign = abs ? "turb90" : "ABS";
  const active = abs ? "ABS" : "turb90";
  expect(menuScales.map((m) => m.id)).toEqual([
    "PRS",
    "FLW",
    "TEMP",
    "EC",
    "pH",
    ...(abs ? [] : ["turb90", "turbD", "turb180"]),
  ]);
  put("INIT_IS_CUST_SC", { [foreign]: true, [active]: true, TDS: true });
  put("INIT_UNITS", { other: "unchanged", [foreign]: "future" });
  put("INIT_SC_RANGES", { [foreign]: { custom: { min: 0 } }, PRS: { Bar: { extra: 4 } } });
  put("other", { x: 1 });
  put(storageKey, { version: 1, properties: { TEMP: { mode: "raw" } } });
  const store = createSettings();
  store.initialize();
  expect(store.getCurrent().custom[foreign]).toBeUndefined();
  expect(store.getCurrent().custom[active]).toBe(true);
  expect(store.saveTab(foreign)).toBe(false);
  expect(store.save({ ...store.getDefaults(), period: 60 })).toBe(true);
  expect(get("INIT_SC_RANGES")).toMatchObject({
    [foreign]: { custom: { min: 0 } },
    PRS: { Bar: { extra: 4 } },
  });
  expect(get("INIT_UNITS")).toMatchObject({ other: "unchanged", [foreign]: "future" });
  expect(get("INIT_IS_CUST_SC")).toMatchObject({ [foreign]: true, TDS: true });
  expect(get("other")).toEqual({ x: 1 });
  expect(get(storageKey)).toEqual({ version: 1, properties: { TEMP: { mode: "raw" } } });
});
it("keeps settings usable in memory when browser reads and writes fail", () => {
  const denied = () => {
    throw new DOMException("Unavailable", "SecurityError");
  };
  const read = vi.spyOn(Storage.prototype, "getItem").mockImplementation(denied);
  const store = createSettings();
  store.initialize();
  expect(store.getCurrent().period).toBe(30);
  read.mockRestore();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(denied);
  expect(store.save({ ...store.getDefaults(), period: 600 })).toBe(false);
  expect(store.getCurrent().period).toBe(600);
  expect(store.getDefaults().period).toBe(600);
});
it("converts edited bounds with reference truncation, overflow and blank behavior", () => {
  const defaults = readSettings();
  const bar = changeBound(changeUnit(defaults, "PRS", "Bar"), "PRS", "min", "-1.234");
  expect(bar.ranges.PRS).toMatchObject({
    Bar: { min: -1.23 },
    mBar: { min: -1234 },
    PSI: { min: -17.89 },
  });
  expect(changeBound(defaults, "TEMP", "max", "100").ranges.TEMP?.["°F"]?.max).toBe(212);
  expect(changeBound(defaults, "FLW", "max", "1.9999").ranges.FLW?.["mL/min"]?.max).toBe(1999);
  expect(changeBound(defaults, "EC", "max", "0.99").ranges.EC?.["µS/cm"]?.max).toBe(990);
  expect(changeBound(defaults, "pH", "min", "").ranges.pH?.pH?.min).toBeNull();
  expect(defaults.ranges.PRS?.Bar?.min).toBe("-0.4");
});
it("keeps runtime edits across unrelated saves, and saves a tab without persisting runtime dates or mode", () => {
  const store = createSettings();
  store.initialize();
  store.selectUnit("TEMP", "°F");
  store.update({ isStatic: true, period: 300, dates: { from: 1, to: 2 } });
  store.save({ ...store.getDefaults(), custom: { ...store.getDefaults().custom, EC: true } });
  expect(store.getCurrent()).toMatchObject({
    custom: { TEMP: true, EC: true },
    units: { TEMP: "°F" },
    isStatic: true,
    period: 300,
  });
  store.saveTab("TEMP");
  expect(readSettings()).toMatchObject({
    custom: { TEMP: true, EC: true },
    units: { TEMP: "°F" },
    isStatic: false,
    period: 300,
  });
  expect(store.getCurrent().dates).toEqual({ from: 1, to: 2 });
});
it("applies static defaults and retains mode over board changes, with no storage traffic on live replay", async () => {
  put("INIT_UNITS", { TEMP: "°F" });
  put("INIT_PERIOD", 300);
  put("INIT_IS_STATIC", true);
  put(storageKey, { version: 1, properties: { TEMP: { mode: "raw" } } });
  const store = createSettings();
  const { live } = mockSockets();
  const session = createSocketSession("fixture", onPrem);
  const disconnect = connectSettings(store, session);
  try {
    await waitFor(() => expect(live).toHaveLength(1));
    const socket = live[0]!;
    socket.open();
    session.selectBoard("001");
    session.selectBoard("002");
    expect(session.getTelemetry()).toMatchObject({
      mode: "static",
      periodMs: 300000,
      units: { TEMP: "°F" },
    });
    const data = { BOARD_ID: "002", propNames: ["TEMP"], TEMP: 10, ts: 9000 };
    const board = { boardId: "002" };
    socket.receive({ ...data, UT64: 1 });
    expect(session.read(board, "TEMP").pending).toBe(0);
    const generation = session.getTelemetry().generation;
    store.update({ dates: { from: 1, to: 2 } });
    expect(session.getTelemetry().generation).toBeGreaterThan(generation);
    store.update({ isStatic: false });
    const read = vi.spyOn(Storage.prototype, "getItem");
    const write = vi.spyOn(Storage.prototype, "setItem");
    const base = Date.now() - 6000;
    for (let UT64 = 0; UT64 < 2000; UT64++) socket.receive({ ...data, UT64: base + UT64 });
    session.dispatch({ type: "tick" });
    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    const display = () => session.read(board, "TEMP").display;
    expect(display().length).toBeGreaterThan(1500);
    expect(display()[0]?.point.values.TEMP).toBe(50);
    store.save({ ...changeUnit(store.getDefaults(), "TEMP", "°C"), period: 60 });
    expect(session.getTelemetry()).toMatchObject({ mode: "live", periodMs: 60000 });
    expect(display()[0]?.point.values.TEMP).toBe(10);
  } finally {
    disconnect();
    session.dispose();
  }
});
it("keeps unit consumers isolated from period changes", () => {
  const store = createSettings();
  const renders = vi.fn();
  function Probe() {
    renders(useSetting("units"));
    return null;
  }
  render(
    <SettingsContext.Provider value={store}>
      <Probe />
    </SettingsContext.Provider>,
  );
  act(() => store.update({ period: 60 }));
  expect(renders).toHaveBeenCalledTimes(1);
  act(() => store.selectUnit("PRS", "PSI"));
  expect(renders).toHaveBeenCalledTimes(2);
});
it("reports partial persistence and allows saving again when storage recovers", async () => {
  const store = createSettings();
  const close = vi.fn();
  render(
    <SettingsContext.Provider value={store}>
      <DefSettingsMenu close={close} />
    </SettingsContext.Provider>,
  );
  const write = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("Quota exceeded");
  });
  const submit = screen.getByRole("button", { name: "Set as default" });
  fireEvent.click(submit);
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(close).not.toHaveBeenCalled();
  expect(write.mock.calls.length).toBeGreaterThan(1);
  fireEvent.click(submit);
  expect(close).toHaveBeenCalledOnce();
});
it("discards a draft on close including a mocked directory selection", async () => {
  const store = createSettings();
  const close = vi.fn();
  vi.stubGlobal(
    "showDirectoryPicker",
    vi.fn(async () => ({ name: "fixture", kind: "directory" })),
  );
  render(
    <SettingsContext.Provider value={store}>
      <DefSettingsMenu close={close} />
    </SettingsContext.Provider>,
  );
  fireEvent.click(screen.getByText("Browse..."));
  await screen.findByDisplayValue(".../fixture");
  fireEvent.click(screen.getByRole("switch", { name: "Flow" }));
  expect(screen.getByRole("spinbutton", { name: "Flow Y min" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(close).toHaveBeenCalledOnce();
  expect(store.getDefaults().custom.FLW).toBe(false);
  expect(localStorage.length).toBe(0);
});
