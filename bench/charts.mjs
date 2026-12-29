/* global document,requestAnimationFrame,performance,PointerEvent,KeyboardEvent */
import console from "node:console";
import { stats } from "./fixture.mjs";

export async function measureInteractions(page, sample, selector, validSelection) {
  // Measure dispatch through the next animation callback after one rendering opportunity.
  for (const kind of ["hover", "brush"]) {
    const elapsed = await page.evaluate(
      async ({ kind, selector }) => {
        const hit = document.querySelector(selector);
        const brush = document.querySelector('[aria-label="Selection end"]');
        const box = hit.getBoundingClientRect();
        const times = [];
        for (let i = 0; i < 35; i++) {
          const start = performance.now();
          if (kind === "hover")
            hit.dispatchEvent(
              new PointerEvent("pointermove", {
                bubbles: true,
                clientX: box.x + (box.width * (i + 1)) / 216,
                clientY: box.y + 100,
              }),
            );
          else
            brush.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowLeft" }));
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          if (i >= 5) times.push(performance.now() - start);
        }
        return times;
      },
      { kind, selector },
    );
    const b = await sample();
    console.log(
      kind,
      "two RAF ms",
      stats(elapsed),
      "commits",
      b.commits,
      "paths",
      b.paths,
      "long",
      b.long,
    );
    if (kind === "hover" && b.paths) throw Error("Hover rewrote geometry");
    if (kind === "brush" && !validSelection(b.points)) throw Error("Brush lost observations");
  }
  await page.getByRole("slider", { name: "Selection end" }).press("Escape");
}

export async function measureCharts({ page, cdp, metrics, button, sample }) {
  const path = page.locator('.single-geometry [data-field="PRS"] path').first();
  await path.waitFor();
  const width = await path.evaluate((p) => p.getBBox().width);
  const before = await sample();
  console.log("dense history", width, before.points);
  if (
    Math.abs(width - 100 / 6) > 0.01 ||
    before.points.length !== 4 ||
    before.points.some((n) => n !== 4000)
  )
    throw Error("Expected all four traces on a partial timeline");

  await measureInteractions(
    page,
    sample,
    ".single-hit",
    (points) => points.length === 4 && points.every((n) => n === 3965),
  );
  for (let i = 0; i < 4; i++) {
    await button("Temperature");
    await page.locator(".single-geometry rect").first().waitFor();
    const bars = await page.locator(".single-geometry rect").count();
    if (bars !== 15) throw Error("Expected 15 occupied TEMP slots");
    await button("Flow");
    await page.locator('[data-field="FLW"]').waitFor();
    await button("Pressure");
    await path.waitFor();
    await page.getByRole("slider", { name: "Selection start" }).press("ArrowRight");
    await page.getByRole("slider", { name: "Selection start" }).press("Escape");
    await cdp.send("HeapProfiler.collectGarbage");
    const m = await metrics();
    console.log("round trip", i + 1, m.JSHeapUsedSize, m.Nodes, m.JSEventListeners);
  }
}
