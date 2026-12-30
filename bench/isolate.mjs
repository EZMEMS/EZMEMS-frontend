/* global document,requestAnimationFrame,performance,window */
import console from "node:console";
import { setTimeout as wait } from "node:timers/promises";

// Replay identical movement on a frozen grid. Exclusions are diagnostic controls
// only, never used by the application or the normal browser workload.
export async function isolate(page, cdp, metrics) {
  await page.clock.setFixedTime(await page.evaluate(() => Date.now()));
  await page.waitForSelector('[data-param="TEMP"] .tile-plot rect');
  await wait(400);
  const bars = await page.locator('[data-param="TEMP"] .tile-plot rect').count();
  const events = [];
  cdp.on("Tracing.dataCollected", ({ value }) => events.push(...value));
  for (const mode of ["full", "flat", "hidden", "33 bars", "no TEMP", "no SVG", "full"]) {
    if (mode === "33 bars" && bars <= 33) continue;
    const css =
      mode === "flat"
        ? ".grid-view * {filter:none!important;box-shadow:none!important;background-image:none!important} .tile-plot [fill^='url']{fill:#ddd!important}"
        : mode === "hidden"
          ? '[data-param="TEMP"] .tile-plot svg{visibility:hidden}'
          : mode === "33 bars"
            ? '[data-param="TEMP"] rect:nth-of-type(n+34){display:none}'
            : mode === "no TEMP"
              ? '[data-param="TEMP"] .tile-plot svg{display:none}'
              : mode === "no SVG"
                ? ".tile-plot svg{display:none}"
                : "";
    const node = await page.addStyleTag({ content: css || "/* full */" });
    await wait(150);
    events.length = 0;
    await cdp.send("Tracing.start", { categories: "devtools.timeline" });
    const start = await metrics();
    const result = await page.evaluate(async () => {
      const plots = [...document.querySelectorAll(".tile-plot svg")];
      const bars = [...document.querySelectorAll('[data-param="TEMP"] rect')];
      const heights = bars.map((b) => Number(b.getAttribute("height")));
      const before = window.b.commits;
      const t = performance.now();
      for (let i = 0; i < 32; i++) {
        await new Promise(requestAnimationFrame);
        for (let j = 0; j < bars.length; j++)
          bars[j].setAttribute("height", String(heights[j] + (i % 2 === 0 ? 0.01 : 0)));
        for (const svg of plots) svg.style.transform = "translate3d(" + i / 80 + "%,0,0)";
      }
      await new Promise(requestAnimationFrame);
      return {
        bars: document.querySelectorAll(".tile-plot rect").length,
        commits: window.b.commits - before,
        ms: Math.round(performance.now() - t),
      };
    });
    const end = await metrics();
    const done = new Promise((resolve) => cdp.once("Tracing.tracingComplete", resolve));
    await cdp.send("Tracing.end");
    await done;
    const paint =
      events.filter((e) => e.name === "Paint" && e.ph === "X").reduce((a, e) => a + e.dur, 0) /
      1000;
    console.log(
      mode,
      JSON.stringify({
        ...result,
        paintMs: Math.round(paint),
        cpuMs: ["TaskDuration", "ScriptDuration", "LayoutDuration", "RecalcStyleDuration"].map(
          (k) => Math.round(1000 * (end[k] - start[k])),
        ),
      }),
    );
    await node.evaluate((n) => n.remove());
  }
}
