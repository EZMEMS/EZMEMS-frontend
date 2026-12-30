import { test, type Page } from "@playwright/test";
import { basename } from "node:path";
import { appendFileSync } from "node:fs";
const run = process.env.VISUAL_RUN;
if (run && !/^[a-z0-9_-]+$/i.test(run)) throw Error("Invalid visual run");
const build =
  (process.env.APP_VARIANT === "Absorbance" ? "abs" : "ntu") +
  "-" +
  (process.env.APP_BRAND === "renolit" ? "renolit" : "default");

export async function captureScreen(page: Page, name: string) {
  if (!run) {
    await page.screenshot({ path: test.info().outputPath(name + ".png"), animations: "disabled" });
    return;
  }
  const original = page.viewportSize()!;
  const group = basename(test.info().file, ".spec.ts");
  const dir = "review/phase15/" + run;
  const theme = await page.locator("html").getAttribute("data-theme");
  const sizes =
    group === "hierarchy"
      ? [original]
      : [
          { width: 1920, height: 1080 },
          { width: 1366, height: 768 },
          { width: 1280, height: 720 },
        ];
  try {
    for (const size of sizes) {
      await page.setViewportSize(size);
      await page.waitForTimeout(100);
      const issues = await page.evaluate(() => {
        const warnings: string[] = [];
        const root = document.documentElement;
        if (root.scrollWidth > innerWidth + 1 || root.scrollHeight > innerHeight + 1)
          warnings.push("document overflow");
        for (const el of document.querySelectorAll<HTMLElement>(
          "dialog[open],.app-header a,.app-header button,.notifications article,.alert-row,.dm-item,.telemetry-header button,.node-title",
        )) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          const tag = el.tagName + "." + el.className;
          if (
            r.left < -1 ||
            r.right > innerWidth + 1 ||
            (el.tagName === "DIALOG" && (r.top < -1 || r.bottom > innerHeight + 1))
          )
            warnings.push(tag + " bounds");
          if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
            warnings.push(tag + " width");
        }
        for (const axis of document.querySelectorAll(".spectrum-axis")) {
          const value = axis.querySelector(".band-value")?.getBoundingClientRect();
          if (value?.width)
            for (const tick of axis.querySelectorAll(":scope > span")) {
              const r = tick.getBoundingClientRect();
              if (r.right > value.left && r.top < value.bottom && r.bottom > value.top)
                warnings.push("spectrum labels overlap");
            }
        }
        return [...new Set(warnings)];
      });
      const viewport = size.width + "x" + size.height;
      const path = [build, group, name, theme, viewport, Date.now()].join("-") + ".png";
      await page.screenshot({ path: dir + "/" + path, animations: "disabled" });
      appendFileSync(
        dir + "/screens.jsonl",
        JSON.stringify({ group, name, theme, viewport, build, path, issues }) + "\n",
      );
    }
  } finally {
    await page.setViewportSize(original);
  }
}
