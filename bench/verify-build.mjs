import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import process from "node:process";
import console from "node:console";

const [, , variant, brand] = process.argv;
assert.ok(["ntu", "abs"].includes(variant));
assert.ok(["default", "renolit"].includes(brand));
const html = readFileSync("dist/index.html", "utf8");
const files = readdirSync("dist/assets");
const assets = (pattern) => files.filter((f) => pattern.test(f));
const entry = assets(/^index-.*\.js$/);
const lazy = assets(/^MultisensorRenderer-.*\.js$/);
assert.equal(entry.length, 1);
assert.equal(lazy.length, 1);
assert.ok(html.includes("/assets/" + entry[0]) && !html.includes(lazy[0]));
assert.ok(!/(?:href|src)="(?:https?:)?\/\//.test(html));
assert.equal(assets(/\.map$/).length, 0);
assert.equal(assets(/^emLogoFor/).length, brand === "default" ? 2 : 0);
assert.equal(assets(/^logo\.renolit\./).length, brand === "renolit" ? 2 : 0);
const code = readFileSync("dist/assets/" + entry[0], "utf8");
assert.ok(code.includes(lazy[0]));
assert.equal(code.includes("Turbidity and Absorbance priming"), variant === "ntu");
assert.equal(code.includes("Absorbance Spectrum"), variant === "abs");
assert.ok(
  !/localhost:3000|web-api:3000|@vite\/client|react-dom-client\.development|192\.168\.203\.37/.test(
    code,
  ),
);
const model = "/models/WMS_Multisensor_Aligned_Colored_m-1.glb";
assert.ok(readFileSync("dist/assets/" + lazy[0], "utf8").includes(model));
assert.equal(readFileSync("dist" + model).toString("ascii", 0, 4), "glTF");
console.log(variant, brand, "production assets verified");
