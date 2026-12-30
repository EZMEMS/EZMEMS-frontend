/* global performance, Response, setTimeout */
import { registerHooks } from "node:module";
import console from "node:console";
import fs from "node:fs";
import { URL, fileURLToPath } from "node:url";
import { relative } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import ts from "typescript";
import process from "node:process";
import { boardId, frame, history, stats, epoch, row } from "./fixture.mjs";
const memory = process.argv[2] === "memory";
const baseline = process.argv[2] === "compare" ? process.argv[3] : undefined;
if (baseline && !["51192d2", "fbbedbe", "5e5147a"].includes(baseline))
  throw Error("Unknown baseline");
const log = (...args) => console.log(...args);
const counters = (globalThis.probes = { visits: 0, compactions: 0, slots: 0, depth: 0, span: 0 });
function inject(code, match, addition) {
  if (!code.includes(match)) throw Error("Probe anchor changed: " + match);
  return code.replace(match, match + addition);
}
// Test-process-only loader. Expose private storage for census, preserve actual algorithms.
registerHooks({
  resolve(id, ctx, next) {
    if (ctx.parentURL?.endsWith(".ts")) {
      if (id === "../config") id += "/index";
      if (id === "@selected-brand") return next("data:text/javascript,export default {}", ctx);
      if (id === "@selected-variant") id = "./variants/ntu";
      if (id.startsWith(".") && !id.endsWith(".json")) id += ".ts";
    }
    return next(id, ctx);
  },
  load(url, ctx, next) {
    if (url.endsWith("/averaging-defaults.json"))
      return {
        format: "module",
        source: "export default " + fs.readFileSync(new URL(url), "utf8"),
        shortCircuit: true,
      };
    if (!url.endsWith(".ts")) return next(url, ctx);
    const path = relative(process.cwd(), fileURLToPath(url)).replaceAll("\\", "/");
    let code = baseline
      ? execFileSync("git", ["--no-optional-locks", "show", baseline + ":" + path], {
          encoding: "utf8",
        })
      : fs.readFileSync(new URL(url), "utf8");
    if (url.endsWith("/telemetryState.ts")) {
      code = inject(
        code,
        "const streams = new Map<Property, Stream>();",
        "globalThis.streams=streams;",
      );
      if (memory) code = inject(code, "for (const s of streams.values()) {", "probes.visits++;");
    }
    if (memory && url.endsWith("/liveWindow.ts"))
      code = inject(
        code,
        "this.data = this.data.slice(this.first - this.offset);",
        "probes.compactions++;probes.slots+=this.data.length;",
      );
    if (memory && url.endsWith("/liveStream.ts")) {
      code = inject(
        code,
        "if (this.pending) {",
        "probes.depth=Math.max(probes.depth,this.pending);probes.span=Math.max(probes.span,time-q.at(this.released).deviceTime);",
      );
      code = inject(code, "this.replay = false;", "probes.work=(probes.work??0)+1;");
    }
    return {
      format: "module",
      shortCircuit: true,
      source: ts.transpileModule(code, {
        compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
      }).outputText,
    };
  },
});
globalThis.__ROOT_PLACE_NAME__ = "Root";
globalThis.__TELEMETRY__ = {
  alertHighlightMs: 15000,
  liveTimeline: { mode: "continuous", delayMs: 3000 },
  opticalPersistenceMs: 180000,
};
globalThis.__CONNECTION__ = { origin: "http://127.0.0.1" };
const { createTelemetryStore } = await import("../src/utils/telemetryState.ts");
const { defaults, means } = await import("../src/utils/averaging.ts");
const { liveSamples, historyStreams } = await import("../src/utils/telemetryRows.ts");
const { formatHistory, convertMeasure } = await import("../src/utils/formatTelemetry.ts");
const selection = { boardId };
let store, prefs, pc, lastTick;
function init(seconds) {
  pc = epoch;
  lastTick = pc;
  prefs = { rules: { ...defaults } };
  store = createTelemetryStore({
    periodMs: seconds * 1000,
    preferences: prefs,
    now: () => pc,
  });
  store.dispatch({ type: "select", selection });
}
const send = (wire) => {
  pc = wire.UT64;
  store.dispatch({ type: "live", generation: store.state.generation, wire });
  if (pc - lastTick >= 100) {
    lastTick += 100;
    store.dispatch({ type: "tick" });
  }
  return store.state;
};
const now = () => performance.now();
function measure(fn, n = 30, batch = 1) {
  const times = [];
  for (let i = -3; i < n; i++) {
    const t = now();
    for (let j = 0; j < batch; j++) fn(i, j);
    if (i >= 0) times.push((now() - t) / batch);
  }
  return stats(times);
}
function census() {
  const wires = new Set(),
    raw = new Set();
  let projected = 0;
  let display = 0,
    slots = 0,
    pending = 0,
    refs = 0,
    outside = 0,
    vector = 0;
  for (const s of globalThis.streams.values()) {
    const live = s.live;
    slots += live.raw.data.length + live.display.data.length;
    vector += s.points?.length ?? 0;
    pending += live.pending;
    for (const r of live.raw.slice()) {
      raw.add(r);
      wires.add(r.wire);
    }
    const groups = live.display.slice();
    if (live.tail) groups.push(live.tail);
    for (const group of groups) {
      display++;
      if (group.point) {
        projected++;
        wires.add(group.point.sample.wire);
      }
      for (const r of group.contributors ?? []) {
        refs++;
        if (!raw.has(r)) outside++;
      }
      if (group.first < live.raw.first || group.end > live.raw.end)
        throw Error("Expired contributor range");
    }
  }
  return [raw.size, display, wires.size, pending, refs, outside, slots, vector, projected];
}
function replay(start, n, hz, metric) {
  let changed = 0,
    rebuilt = 0,
    points = 0;
  const times = [],
    admission = [],
    publication = [];
  const cpu = process.cpuUsage(),
    t0 = now();
  for (let i = start; i < start + n; i++) {
    const msg = frame(i, hz),
      prev = store.state,
      t = now();
    pc = msg.UT64;
    store.dispatch({ type: "live", generation: store.state.generation, wire: msg });
    const admitted = now();
    if (pc - lastTick >= 100) {
      lastTick += 100;
      store.dispatch({ type: "tick" });
      publication.push((now() - admitted) * 1000);
    }
    times.push(now() - t);
    admission.push((admitted - t) * 1000);
    const next = store.state;
    if (next !== prev) {
      changed++;
      for (const s of globalThis.streams.values()) {
        if ((!metric || s.property === metric) && !s.points) {
          rebuilt++;
          points += store.readPoints(boardId, s.property).length;
        }
      }
    }
  }
  const elapsed = now() - t0,
    used = process.cpuUsage(cpu);
  log("admission / scheduled tick us", stats(admission), stats(publication));
  log(
    "replay",
    n,
    hz,
    Math.round(elapsed),
    Math.round((used.user + used.system) / 1000),
    stats(times.map((v) => v * 1000)),
    changed,
    rebuilt,
    points,
    census(),
  );
}
if (process.argv[2] === "compare") {
  init(1800);
  for (let i = 0; i < 57600; i++) send(frame(i, 32));
  const keys = [...globalThis.streams.keys()];
  const totals = [],
    update = [],
    read = [],
    perMetric = {};
  let output;
  for (let i = -5; i < 25; i++) {
    const start = now();
    store.dispatch({ type: "replay" });
    const rebuilt = now();
    output = keys.map((p) => {
      const t = now();
      const series = store.readPoints(boardId, p);
      if (i >= 0) (perMetric[p] ??= []).push(now() - t);
      return series.map(({ timestamp, values }) => [timestamp, values]);
    });
    const end = now();
    if (i >= 0) {
      totals.push(end - start);
      update.push(rebuilt - start);
      read.push(end - rebuilt);
    }
  }
  log(
    "source",
    baseline ?? "current",
    "points",
    output.flat().length,
    "values",
    createHash("sha256").update(JSON.stringify(output)).digest("hex").slice(0, 16),
  );
  log(
    "dispatch",
    stats(update),
    "materialize & enumerate",
    stats(read),
    "total",
    stats(totals),
    "read p50",
    Object.fromEntries(Object.entries(perMetric).map(([p, x]) => [p, stats(x)[0]])),
  );
} else if (memory) {
  init(1800);
  for (let i = 0; i < 4; i++) {
    replay(i * 115200, 115200, 64);
    globalThis.gc();
    log("cycle", i + 1, process.memoryUsage().heapUsed, counters);
  }
  store.dispatch({ type: "select", selection: null });
  globalThis.gc();
  log("reset", process.memoryUsage().heapUsed, census());
  const { createChartHistory } = await import("../src/svc/chartHistory.ts");
  const names = ["TEMP", "EC", "PH"];
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return Response.json({ results: history(names, 1000) });
  };
  const cache = createChartHistory({ getAccessTokenSilently: async () => "" });
  const read = async (tsFrom) => {
    const lease = cache.acquire({ boardId, propNames: names, limit: 1000, tsFrom, tsUntil: epoch });
    await lease.promise;
    lease.release();
  };
  for (let i = 0; i < 9; i++) await read(epoch - 1800000 - i);
  await read(epoch - 1800008);
  log("sequential requests", calls);
  cache.clear();
} else if (process.argv[2] === "ranges") {
  const { visible } = await import("../src/utils/chartPresentation.ts");
  const names = [
    "TEMP",
    "PRS",
    "FLW",
    "EC",
    "PH",
    "T90IR",
    "T90VS",
    "TDIR",
    "TDVS",
    "TDUV",
    "TDBK",
  ];
  const streams = historyStreams(history(names, 4000, 0, 4000), selection);
  const vectors = [...streams.values()].map((rows) => formatHistory(rows, {}));
  if (vectors.length !== names.length) throw Error("missing series");
  for (const width of [4000, 2000, 100]) {
    const times = measure(
      (_, j) => {
        const from = (j * 79) % (4001 - width),
          to = from + width - 1;
        for (const points of vectors) {
          const result = visible(points, { from, to });
          if (result.length !== width || result[0] !== points[from] || result.at(-1) !== points[to])
            throw Error("clipping");
        }
      },
      50,
      100,
    );
    log("11 x 4000 inclusive clip", width, "ms", times);
  }
} else if (process.argv[2] === "history") {
  const { createChartHistory } = await import("../src/svc/chartHistory.ts");
  const auth = { getAccessTokenSilently: async () => "" };
  const names = ["TEMP", "EC", "PH"];
  const query = { boardId, propNames: names, limit: 1000, tsFrom: epoch - 1800000, tsUntil: epoch };
  for (const n of [1, 1000, 2501]) {
    const body = JSON.stringify({ results: history(names, n, undefined, undefined, true) });
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return new Response(body);
    };
    const cache = createChartHistory(auth);
    const cold = [],
      warm = [];
    for (let i = -3; i < 30; i++) {
      cache.clear();
      const start = now();
      const a = cache.acquire({ ...query, propNames: ["TEMP"] }),
        b = cache.acquire(query);
      const [, streams] = await Promise.all([a.promise, b.promise]);
      a.release();
      b.release();
      for (const [p, rows] of streams)
        if (formatHistory(rows, {}, defaults[p]).length !== n) throw Error("lost rows");
      if (i >= 0) cold.push(now() - start);
      const hit = now();
      const lease = cache.acquire({ ...query, propNames: ["EC"] });
      if ((await lease.promise).get("EC")?.length !== streams.get("EC")?.length)
        throw Error("miss");
      lease.release();
      if (i >= 0) warm.push(now() - hit);
    }
    log(
      "history",
      n,
      "cold ms",
      stats(cold),
      "subset ms",
      stats(warm),
      "calls",
      calls,
      "of 99 reads",
    );
    cache.clear();
  }
} else {
  const wire = frame(16, 64),
    json = JSON.stringify(wire);
  const rows = Array.from({ length: 16 }, (_, i) => ({ wire: frame(16 + i * 8, 64) }));
  let sink;
  for (const [key, fn] of Object.entries({
    parse: () => JSON.parse(json),
    extract: () => Array.from(liveSamples(wire)),
    mean16: () => means(rows, defaults.TEMP),
    convert: (_, i) => convertMeasure(i, "°F"),
  })) {
    log(
      key,
      measure(
        (i, j) => {
          sink = fn(i, j);
        },
        100,
        1000,
      ),
    );
  }
  if (sink === undefined) throw Error("invalid timing");
  for (const seconds of [30, 60, 300, 600, 900, 1200, 1800]) {
    init(seconds);
    replay(0, seconds * 32, 32);
    log(
      "units",
      seconds,
      measure((i) => {
        store.dispatch({ type: "units", units: { TEMP: i % 2 ? "°F" : "°C" } });
        for (const s of store.activeStreams()) store.readPoints(boardId, s.property);
      }),
    );
  }
  log(
    "replay 1800 ms",
    measure(() => {
      store.dispatch({ type: "replay" });
      for (const s of store.activeStreams()) store.readPoints(boardId, s.property);
    }, 10),
  );
  const before = store.readPoints(boardId, "TEMP");
  prefs.rules.TEMP = { ...defaults.TEMP, mode: "raw" };
  store.dispatch({ type: "replay" });
  log("rule", before.length, store.readPoints(boardId, "TEMP") === before);
  init(1800);
  log("TEMP only, 1800 s");
  replay(0, 1800 * 32, 32, "TEMP");
  init(30);
  for (let i = 0; i < 64 * 540; i++) send(frame(i, 64));
  log("before reads", census());
  store.readPoints(boardId, "TEMP");
  log("TEMP demand", census());
  for (const p of ["ACC", "ABS", "T90", "UV"]) {
    const points = store.readPoints(boardId, p);
    log(
      p,
      points.length,
      points.at(-1)?.timestamp - points[0]?.timestamp,
      points
        .at(-1)
        ?.spectrum?.filter((c) => c.value !== null)
        .map((c) => c.channel),
    );
  }
  const silent = [];
  for (let step = 0; step < 340; step++) {
    pc += 100;
    const begin = now();
    store.dispatch({ type: "tick" });
    const elapsed = (now() - begin) * 1000;
    if (step >= 30 && step < 330) silent.push(elapsed);
  }
  log("expiry-only ticks us", stats(silent), census());
  init(30);
  send(row("TEMP", 1, epoch));
  await new Promise((resolve) => setTimeout(resolve, 500));
  pc += 500;
  store.dispatch({ type: "tick" });
  log("quiet 500ms", census());
  pc += 2500;
  store.dispatch({ type: "tick" });
  log("quiet 3000ms", census());
  for (const n of [0, 1000, 2000]) {
    const results = history(["TEMP", "EC", "PH"], n, undefined, undefined, true);
    const streams = historyStreams(results, selection);
    log(
      "history",
      n,
      measure(() => historyStreams(results, selection)),
      measure(() => {
        for (const [p, list] of streams) formatHistory(list, {}, defaults[p]);
      }),
      measure(() => {
        init(1800);
        store.dispatch({ type: "history", generation: store.state.generation, results });
        for (const s of store.activeStreams()) store.readPoints(boardId, s.property);
      }),
    );
  }
}
