/* global KeyboardEvent, localStorage, window, document, MutationObserver, PerformanceObserver, performance, requestAnimationFrame, URL */
import { chromium } from "@playwright/test";
import console from "node:console";
import process from "node:process";
import { setTimeout as wait } from "node:timers/promises";
import { boardId, frame, history, stats } from "./fixture.mjs";
const list = process.argv[2] === "list";
const spectrum = process.argv[2] === "spectrum";
const model = process.argv[2] === "model";
const profile = model || process.argv[2] === "profile";
const soak = process.argv[2] === "soak";
const charts = process.argv[2] === "charts" || (soak && process.argv[3] === "charts");
const steadyGrid = soak && !charts;
const hours = Number(process.env.SOAK_HOURS ?? 4);
if (!Number.isFinite(hours) || hours <= 0) throw Error("Invalid SOAK_HOURS");
const browser = await chromium.launch({ channel: "chrome" });
console.log(browser.version());
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(30000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const metrics = async () =>
    Object.fromEntries(
      (await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value]),
    );
  const ids = Array.from({ length: 10 }, (_, i) => String(Number(boardId) + i).padStart(8, "0"));
  let live,
    conn,
    polls = 0,
    opens = 0,
    queries = 0,
    partial = false,
    count = 2,
    sequence = 0,
    rate = 16,
    errors = 0;
  page.on("pageerror", () => errors++);
  await page.routeWebSocket("**/*", (s) => {
    if (s.url().includes("/connectivity/")) {
      conn = s;
      s.onMessage(() => {
        polls++;
        if (steadyGrid) connect();
      });
    } else if (s.url().includes("/live/")) {
      live = s;
      opens++;
    } else errors++;
  });
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url()),
      p = u.pathname;
    if (u.origin === "http://127.0.0.1:49202") {
      if (p === "/") return route.fulfill({ path: "dist/index.html" });
      if (model && p === "/models/WMS_Multisensor_Aligned_Colored_m-1.glb")
        return route.fulfill({ path: "dist" + p, contentType: "model/gltf-binary" });
      if (/^\/assets\/[\w.-]+$/.test(p) || p === "/emFavicon.png")
        return route.fulfill({ path: "dist" + p });
    }
    const reply = (data) => route.fulfill({ json: { data } });
    if (p.endsWith("/getNewSessionUUID")) return reply({ sessionUUID: "fixture" });
    if (p === "/api/markers/getMarkers" && route.request().method() === "POST") return reply([]);
    if (p.endsWith("/getSensorTypes")) return reply({});
    if (p.endsWith("/getSensorGroupHierarchyById"))
      return reply({ assetHierarchy: [{ id: 0, name: "Plant", parentPlaceId: null }] });
    if (p.endsWith("/getMyBoards"))
      return reply({ boards: ids.map((id) => ({ id, parentId: null })) });
    if (p === "/api/telemetry/get") {
      const names = u.searchParams.get("propNames").split(",");
      const span = Number(u.searchParams.get("tsUntil")) - Number(u.searchParams.get("tsFrom"));
      const end = Number(u.searchParams.get("tsUntil"));
      const n = partial ? (charts || list ? 4000 : 2000) : span === 30000 ? 60 : 1000;
      const results = history(names, n, end - span, partial ? end - span + span / 6 : end);
      for (const rows of Object.values(results))
        for (const r of rows) r.BOARD_ID = u.searchParams.get("boardId");
      // Stagger only the List historical fixture. Neither live bursts nor the
      // existing benchmark and soak scenarios change their timestamp distribution.
      if (spectrum && partial) {
        for (const r of results.UV ?? []) {
          r.UT64 += 5;
          r.ts += 5;
        }
        for (const [i, r] of (results.ABS ?? []).entries()) r[415] = Math.sin(i / 25);
      }
      if (list && partial) {
        for (const [offset, rows] of Object.values(results).entries())
          for (const r of rows) {
            r.UT64 += offset;
            r.ts += offset;
          }
      }
      if (charts)
        for (const p of ["PRS", "FLW"])
          for (const r of results[p] ?? []) {
            r[p + "_MAX"] = r[p] + 1;
            r[p + "_MIN"] = r[p] - 1;
            r[p + "_UNFILTERED"] = r[p] + 0.3;
          }
      console.log("query", ++queries, names.length, n);
      return route.fulfill({ json: { results } });
    }
    errors++;
    return route.abort();
  });
  const instrument = !profile || process.argv[3] !== "light";
  await page.addInitScript((instrument) => {
    localStorage.setItem(
      "INIT_DATES",
      JSON.stringify({ from: 1800000000000 - 1800000, to: 1800000000000 }),
    );
    const b = (window.b = { frames: [], paths: 0, commits: 0, long: [], react: [] });
    if (instrument) {
      window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
        supportsFiber: true,
        inject: () => 1,
        onCommitFiberRoot: (_, root) => {
          b.commits++;
          if (root.current.actualDuration > 0) b.react.push(root.current.actualDuration);
        },
        onCommitFiberUnmount: () => {},
      };
      new MutationObserver((records) => {
        for (const r of records)
          if (r.target.closest(".tile-plot,.single-geometry,.list-layer")) b.paths++;
      }).observe(document, { attributes: true, attributeFilter: ["d"], subtree: true });
    }
    new PerformanceObserver((list) =>
      b.long.push(...list.getEntries().map((e) => e.duration)),
    ).observe({ entryTypes: ["longtask"] });
    b.hidden = 0;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) b.hidden++;
    });
    function tick(t) {
      if (b.last !== undefined) b.frames.push(t - b.last);
      b.last = t;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, instrument);
  const connect = () =>
    conn.send(
      JSON.stringify({
        boardInfo: ids.slice(0, count).map((BOARD_ID) => ({
          BOARD_ID,
          SENSOR_CONNECTED: true,
          SENSOR_ID: 123,
          ts: Date.now(),
        })),
      }),
    );
  await page.goto("http://127.0.0.1:49202/#/telemetry");
  const select = (id) => page.locator(".board").getByText(id, { exact: true }).click();
  const button = (name) => page.getByRole("button", { name, exact: true }).click();
  const combo = (name, value) =>
    page.getByRole("combobox", { name, exact: true }).selectOption(value);
  const temp = page.locator('[data-param="TEMP"]');
  await page.locator(".board").first().waitFor();
  connect();
  await select(boardId);
  await temp.locator(".measure").waitFor();
  const sample = () =>
    page.evaluate(() => {
      const b = window.b;
      const paths = [
        ...document.querySelectorAll(".tile-plot path,.single-geometry path,.list-layer path"),
      ].map((p) => p.getAttribute("d"));
      const result = {
        frames: b.frames,
        hidden: document.hidden,
        hiddenTransitions: b.hidden,
        react: b.react,
        paths: b.paths,
        commits: b.commits,
        long: b.long,
        points: paths.map((d) => d.match(/[MCL]/g)?.length ?? 0),
        bars: document.querySelectorAll(".tile-plot rect,.single-geometry rect").length,
      };
      Object.assign(b, {
        last: undefined,
        hidden: 0,
        frames: [],
        paths: 0,
        commits: 0,
        long: [],
        react: [],
      });
      return result;
    });
  // Keep one acquisition clock across reporting blocks. Resetting the epoch
  // after CDP sampling introduced a synthetic gap every 30 seconds.
  let origin, wall;
  async function run(view, hz, seconds, burst = false) {
    sequence = Math.ceil((sequence * hz) / rate);
    rate = hz;
    if (!steadyGrid || origin === undefined) {
      connect();
      await wait(350);
      await sample();
    }
    const a = await metrics(),
      start = performance.now();
    origin ??= start;
    wall ??= Date.now();
    const offset = steadyGrid ? (1000 * sequence) / hz : 0;
    const blockStart = steadyGrid ? origin + offset : start;
    const pcStart = steadyGrid ? wall + offset : Date.now();
    let maxLagMs = 0;
    for (let i = 0; i < hz * seconds; i++) {
      const due = blockStart + ((burst ? Math.floor(i / 16) * 16 : i) * 1000) / hz;
      const remaining = due - performance.now();
      if (remaining > 0) await wait(remaining);
      maxLagMs = Math.max(maxLagMs, performance.now() - due);
      const message = frame(sequence++, hz);
      if (model && message.propNames.includes("ACC")) {
        message.ACC_Y = 1;
        message.ACC_Z = -0.5;
      }
      message.UT64 = pcStart - 100 + Math.floor((i * 1000) / hz);
      message.ts = message.UT64 + 8;
      live.send(JSON.stringify(message));
    }
    await wait(
      Math.max(0, blockStart + seconds * 1000 - performance.now()) + (steadyGrid ? 0 : 100),
    );
    const z = await metrics(),
      b = await sample();
    console.log(
      view,
      JSON.stringify({
        sent: seconds * hz,
        maxLagMs: Math.round(maxLagMs),
        ms: Math.round(performance.now() - start),
        cpuMs: ["TaskDuration", "ScriptDuration", "LayoutDuration", "RecalcStyleDuration"].map(
          (k) => Math.round(1000 * (z[k] - a[k])),
        ),
        raf: stats(b.frames),
        ...b,
        paths: instrument ? b.paths : null,
        commits: instrument ? b.commits : null,
        frames: b.frames.length,
        react: b.react.length
          ? { n: b.react.length, ms: stats(b.react), total: b.react.reduce((a, x) => a + x, 0) }
          : undefined,
        heap: z.JSHeapUsedSize,
        nodes: z.Nodes,
        polls,
        opens,
        queries,
        errors,
      }),
    );
    if (errors) throw Error("Unexpected traffic or app error");
  }
  if (!soak) await run("typical", 16, 4);
  if (model) await page.locator(".general canvas[data-rendered]").waitFor();
  count = 10;
  connect();
  await temp.locator("h3").click();
  await combo("Period", "1800");
  await combo("Units", "°F");
  await button("Grid view");
  await temp.locator(".measure").waitFor();
  if (process.argv[2] === "isolate") {
    await button("Temperature");
    await button("Realtime Static");
    await button("Grid view");
    await temp.locator(".measure").waitFor();
    const { isolate } = await import("./isolate.mjs");
    await page.screenshot({ path: "review/phase18/grid-" + Date.now() + "/benchmark.png" });
    await isolate(page, cdp, metrics);
  } else if (profile) {
    await run("full", 32, 6);
    await run("burst", 64, 6, true);
    if (errors) throw Error("Unexpected profile traffic or application error");
  } else if (process.argv[2] === "ntu") {
    await button("Turbidity Direct");
    const plot = page.locator(".turbidity .single-hit").first();
    for (const seconds of [1800, 30, 60, 300, 600, 1200]) {
      await combo("Period", String(seconds));
      await plot.hover();
      await run("Direct " + seconds, 64, seconds === 1800 ? 6 : 2, true);
    }
    partial = true;
    await button("Realtime Static");
    const end = page.getByRole("slider", { name: "Selection end" });
    await end.waitFor();
    const dense = await sample();
    if (dense.points.length !== 3 || dense.points.some((n) => n !== 2000))
      throw Error("Missing direct history");
    await plot.hover();
    const moved = await sample();
    if (moved.paths) throw Error("Hover rewrote paths");
    await end.press("ArrowLeft");
    const zoom = await sample();
    console.log("Direct history", dense.points, "hover edits", moved.paths, "zoom", zoom.points);
    if (zoom.points.some((n) => n !== 1999) || errors) throw Error("Direct selection or traffic");
  } else if (spectrum) {
    await button("Absorbance Spectrum");
    const plot = page.locator(".channel-plot");
    await button("415");
    for (const seconds of [1800, 30, 60, 300, 600, 1200]) {
      await combo("Period", String(seconds));
      await plot.hover();
      await run("ABS " + seconds, 64, seconds === 1800 ? 6 : 2, true);
    }
    partial = true;
    await button("Realtime Static");
    const ruler = page.getByRole("slider", { name: "Timestamp" });
    await ruler.waitFor();
    await button("415");
    const dense = await sample();
    if (dense.points[0] !== 2000 || (await ruler.getAttribute("aria-valuemax")) !== "3999")
      throw Error("Lost spectrum rows");
    const elapsed = await page.evaluate(async () => {
      const slider = document.querySelector(".timestamp-ruler");
      const timings = [];
      for (let i = 0; i < 35; i++) {
        const start = performance.now();
        slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (i >= 5) timings.push(performance.now() - start);
      }
      return timings;
    });
    const moved = await sample();
    console.log(
      "spectrum history",
      dense.points,
      "ruler",
      stats(elapsed),
      "paths",
      moved.paths,
      "long",
      moved.long,
    );
    if (moved.paths || (await ruler.getAttribute("aria-valuenow")) !== "3964")
      throw Error("Ruler movement changed geometry or lost selection");
    for (let i = 1; i <= 4; i++) {
      for (const view of [
        "Turbidity Spectrum",
        "Grid view",
        "Compact view",
        "List view",
        "Absorbance Spectrum",
      ])
        await button(view);
      await ruler.waitFor();
      await button("415");
      await cdp.send("HeapProfiler.collectGarbage");
      const m = await metrics();
      console.log("spectrum cycle", i, m.JSHeapUsedSize, m.Nodes, m.JSEventListeners, queries);
    }
    if (errors) throw Error("Unexpected spectrum traffic or app error");
  } else if (list) {
    await button("List view");
    const plot = page.locator(".list-overlay");
    await plot.hover();
    await run("List defaults", 64, 6, true);
    await button("View legend");
    const toggles = page.locator(".list-legend [aria-pressed]");
    const expected = await toggles.count();
    if (![5, 11].includes(expected)) throw Error("Unexpected List registry");
    for (const toggle of await toggles.all()) {
      if ((await toggle.getAttribute("aria-pressed")) === "false") await toggle.click();
    }
    await button("Close legend");
    await plot.hover();
    await run("List all", 64, 6, true);
    partial = true;
    await button("Realtime Static");
    await page.getByRole("slider", { name: "Selection end" }).waitFor();
    const { measureList } = await import("./list.mjs");
    await measureList({ page, cdp, metrics, button, sample, expected });
    if (errors) throw Error("Unexpected traffic or app error");
  } else if (charts) {
    const plot = page.locator(".single-plot");
    const inspect = async (name) => {
      await button(name);
      await plot.waitFor();
      await plot.hover({ position: { x: 240, y: 90 } });
      await page.getByRole("tooltip").waitFor();
    };
    if (soak) {
      const stop = Date.now() + hours * 3600000;
      const names = ["Pressure", "Temperature", "Flow", "EC", "pH"];
      for (let i = 0; Date.now() < stop; i++) {
        const name = names[i % names.length];
        await inspect(name);
        await run("soak " + name, 64, 30);
        if (i % names.length === 0) {
          await button("Realtime Static");
          const handle = page.getByRole("slider", { name: "Selection end" });
          await handle.press("ArrowLeft");
          await page.locator(".reload-selection").waitFor();
          await handle.press("Escape");
          await button("Realtime Static");
        }
      }
    } else {
      await inspect("Pressure");
      await run("pressure burst", 64, 6, true);
      await inspect("Temperature");
      await run("temperature burst", 64, 6, true);
      partial = true;
      await button("Pressure");
      await button("Realtime Static");
      await plot.waitFor();
      const { measureCharts } = await import("./charts.mjs");
      await measureCharts({ page, cdp, metrics, button, sample });
      if (errors) throw Error("Unexpected traffic or app error");
    }
  } else if (soak) {
    const stop = Date.now() + hours * 3600000;
    while (Date.now() < stop) {
      await run("soak", 64, 30);
      if (errors) throw Error("Unexpected Grid traffic or application error");
    }
  } else {
    await run("full", 32, 6);
    await run("burst", 64, 6, true);

    await button("Compact view");
    await run("compact", 64, 6, true);
    await temp.locator(".tab-btn").click();
    await run("single", 64, 6, true);
    await button("Realtime Static");
    await run("history", 64, 3, true);
    await button("Realtime Static");
    await button("Grid view");
    for (let i = 0; i < 3; i++) {
      await select(ids[1]);
      await wait(400);
      await select(boardId);
      await wait(400);
      const old = opens;
      await live.close({ code: 1011 });
      for (let j = 0; j < 100 && opens === old; j++) await wait(100);
      if (opens === old) throw Error("Reconnect timeout");
      await cdp.send("HeapProfiler.collectGarbage");
      const m = await metrics();
      console.log("recovered", opens, m.JSHeapUsedSize, m.Nodes, m.JSEventListeners, queries);
    }
    await run("recovered", 32, 3);
    if (process.argv[2] === "expiry") {
      await button("Temperature");
      await button("Realtime Static");
      await wait(1000);
      for (const delay of [0, 31000]) {
        await wait(delay);
        await cdp.send("HeapProfiler.collectGarbage");
        const m = await metrics();
        console.log("static idle", delay, m.JSHeapUsedSize, m.Nodes, m.JSEventListeners, queries);
      }
      await button("Realtime Static");
      await button("Grid view");
      await temp.locator(".measure").waitFor();
    }
    partial = true;
    await button("Temperature");
    await button("Realtime Static");
    await button("Grid view");
    const plot = page.locator('[data-param="EC"] .tile-plot path').first();
    await plot.waitFor();
    console.log(
      "partial EC",
      await plot.evaluate((p) => [p.getBBox().width, p.getAttribute("d").match(/[MC]/g).length]),
    );
    if (errors) throw Error("Unexpected traffic or app error");
  }
} finally {
  await browser.close();
}
