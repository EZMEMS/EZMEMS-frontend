import fs from "node:fs";
import process from "node:process";
import console from "node:console";
const run = process.env.VISUAL_RUN;
if (!run || !/^[a-z0-9_-]+$/i.test(run)) throw Error("Set VISUAL_RUN to the review directory name");
const folder = "review/phase15/" + run + "/";
const files = new Map();
for (const line of fs
  .readFileSync(folder + "screens.jsonl", "utf8")
  .trim()
  .split(/\r?\n/)) {
  const shot = JSON.parse(line);
  if (!/^[\w-]+\.png$/.test(shot.path) || !fs.existsSync(folder + shot.path))
    throw Error("Invalid capture");
  files.set([shot.group, shot.name, shot.build, shot.theme, shot.viewport].join("/"), shot);
}
const shots = [...files.values()].sort(
  (a, b) =>
    a.group.localeCompare(b.group) ||
    a.name.localeCompare(b.name) ||
    b.viewport.localeCompare(a.viewport) ||
    a.build.localeCompare(b.build),
);
console.log(
  shots.length,
  "views,",
  shots.filter((s) => s.issues.length).length,
  "with review flags",
);
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>EZMEMS · desktop review</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f4f9;color:#17253a;font:16px/1.5 system-ui}header{padding:22px 3vw;background:#102440;color:white}h1{margin:0;font-size:25px}header p{max-width:110ch;margin:6px 0}nav{position:sticky;top:0;padding:12px 3vw;display:flex;align-items:center;flex-wrap:wrap;gap:10px;background:white;border-bottom:1px solid #c6d3df;z-index:1}select,button{font:inherit;background:white;border:1px solid #a3b3c6;border-radius:5px;padding:5px}main{padding:0 3vw 4vh;display:grid;grid-template-columns:1fr 1fr;gap:18px}body.large main{grid-template-columns:1fr}h2{grid-column:1/-1;margin:12px 0 0;font-size:20px}figure{margin:0;background:white;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px #10244012}figcaption{padding:10px 14px}img{display:block;width:100%}strong{color:#9c3200}summary,button{cursor:pointer}
</style>
<header><h1>EZMEMS · Desktop review</h1><p>Intercepted Chrome workflows with synthetic data. Select a screen and build to compare themes and viewport sizes. Open any image at full resolution.</p>
<details><summary>Comparison notes and owner checklist</summary>
<p>These are destination captures. Reference code and assets were available, original runtime images were unavailable. Compare with the same resolution, browser zoom, theme, controller and data.</p>
<p>Check Grid precision and optical labels, chart legends, gaps, markers, brush handles, 3D orientation, Settings, offset dialogs, copy selection and notification stacking. The root label and bottom unassigned section follow owner decisions. Native dialogs, inline management actions and the pending alert count may differ from the original.</p>
<p>Geometry flags cover document overflow and selected control bounds only. Some states are available in one theme or build only. Test times and measurement values are synthetic.</p></details></header>
<nav><button id="reset">Show all</button><button id="size">Toggle full width</button><output></output></nav><main></main>
<script>
const shots=${JSON.stringify(shots).replaceAll("<", "\\u003c")};
const names={phase12:"Labels, recordings, markers and exports",phase13:"Device Manager",single:"Individual measurements",general:"General and 3D",tiles:"Grid and Compact",shell:"Navigation"};
const nav=document.querySelector("nav"),main=document.querySelector("main"),filters={};
for(const key of ["group","build","theme","viewport"]){
 const el=document.createElement("select");filters[key]=el;
 el.add(new Option("All "+(key==="group"?"screens":key+"s"),""));
 for(const v of new Set(shots.map(x=>x[key])))el.add(new Option(names[v]||v,v));
 el.onchange=render;nav.insertBefore(el,document.querySelector("#reset"));
}
function render(){
 main.replaceChildren();let last="",count=0;
 for(const s of shots){
 if(Object.keys(filters).some(k=>filters[k].value&&filters[k].value!==s[k]))continue;
 if(s.group!==last){const h=document.createElement("h2");h.textContent=names[s.group]||s.group.toUpperCase();main.append(h);last=s.group}
 const f=document.createElement("figure"),c=document.createElement("figcaption"),a=document.createElement("a"),img=new Image();
 c.textContent=[s.name,s.build,s.theme,s.viewport].join(" · ");
 if(s.issues.length){const flag=document.createElement("strong");flag.textContent=" · Check "+s.issues.join(", ");c.append(flag)}
 img.alt=c.textContent;img.loading="lazy";img.src=a.href=s.path;img.style.aspectRatio=s.viewport.replace("x","/");a.target="_blank";a.append(img);f.append(c,a);main.append(f);count++;
 }
 document.querySelector("output").textContent=count+" images";window.scrollTo(0,0);
}
document.querySelector("#reset").onclick=()=>{Object.values(filters).forEach(el=>el.value="");render()};
document.querySelector("#size").onclick=()=>document.body.classList.toggle("large");
render();</script></html>`;
fs.writeFileSync(folder + "index.html", page, { flag: "wx" });
