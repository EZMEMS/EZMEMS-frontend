import console from "node:console";
import { measureInteractions } from "./charts.mjs";

export async function measureList({ page, cdp, metrics, button, sample, expected }) {
  const paths = page.locator(".list-layer path");
  const widths = await paths.evaluateAll((nodes) => nodes.map((p) => p.getBBox().width));
  const before = await sample();
  console.log("List staggered partial history", widths, before.points);
  if (
    widths.length !== expected ||
    widths.some((x) => Math.abs(x - 100 / 6) > 0.01) ||
    before.points.some((n) => n !== 4000)
  )
    throw Error("Incorrect partial List coverage");
  // Every snap time is distinct. Each left arrow drops exactly one observation.
  await measureInteractions(
    page,
    sample,
    ".list-overlay",
    (points) =>
      points.length === expected && points.reduce((sum, n) => sum + n, 0) === 4000 * expected - 35,
  );
  for (let i = 1; i <= 4; i++) {
    await button("Pressure");
    await page.locator(".single-plot").waitFor();
    await button("List view");
    await page.locator(".list-overlay").waitFor();
    await button("View legend");
    const toggle = page
      .getByRole("dialog", { name: "Legend" })
      .getByRole("button", { name: "Pressure", exact: true });
    await toggle.click();
    if ((await paths.count()) !== expected - 1) throw Error("Hidden pressure still rendered");
    await toggle.click();
    await button("Close legend");
    if ((await paths.count()) !== expected) throw Error("List selection was lost");
    await cdp.send("HeapProfiler.collectGarbage");
    const m = await metrics();
    console.log("List round trip", i, m.JSHeapUsedSize, m.Nodes, m.JSEventListeners);
  }
}
