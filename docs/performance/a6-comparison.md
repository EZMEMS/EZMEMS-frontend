# Phase 7.12 reconstruction comparison

> Historical checkpoint. [Phase 7.13](../architecture/presentation.md) supersedes the earlier TEMP rendering, gap styles, optical age clock and pending Q19–Q21 decisions.

See [7.7](runtime-baseline.md), [A2](a2-comparison.md), [A4](a4-comparison.md) and [A5 geometry and tuning](../architecture/a5-presentation.md). Local Windows host, Node 24.11.0 benchmarks and Chrome 159.0.8154.113 with intercepted traffic. Results are single short runs. Host scheduling, JIT, GC and instrumentation vary. No extended soak or target qualification.

## Comparable workloads

| Measurement | Phase 7.7 | A2 | A4 final | A5 | A6 |
|---|---:|---:|---:|---:|---:|
| Grid 32/s script ms | 213 | 404 | 351 | 194 | 148 |
| Grid 64/s burst task / script ms | 680 / 288 | 1274 / 631 | 1349 / 299 | 821 / 191 | 637 / 161 |
| Burst layout ms | — | 238¹ | 382 | 210 | 161 |
| Burst RAF spacing p95 ms | 33.2 | 33.6 | 83.2 | 33.2 | 17.1 |
| Recovered grid RAF p95 ms | 17.1 | 17.1 | 150.3 | 17.1 | 17.1 |
| Burst SVG path changes | 120 | 504 | 538 | 556 | 554 |
| Compact / single TEMP burst script ms | 59 / 73 | 61 / 38 | 77 / 35 | 41 / 22 | 39 / 21 |
| 1800 s, 32/s unit switch p95 ms | 16.04 | 3.73 | 0.94 | — | 0.32 |
| Direct all-stream replay p95 ms | — | 21.82 | 61.22 | — | 18.09 |
| Cycle four Node heap MB | 77.95 | 71.98 | 72.34 | — | 72.56 |
| Recovery sample three browser heap MB | — | 17.73 | 34.81 | 34.86 | 34.64 |

¹ Layout is from the A2 rerun recorded with A4. That run had 50.1 ms burst RAF spacing. Earlier implementations had different displayed populations. A2 applied epoch buckets to historical TEMP, carried previous reductions across period changes and stretched partial EC. A4–A6 each preserved 2000 EC measurements in 16.6583% of the interval. A4 final had 994 burst bars, A5 and A6 993. The six-second grid burst sent 384 frames. A6 had 61 commits, no reported long tasks and a warmup RAF maximum of 433.5 ms. RAF is callback spacing. CDP task, script, layout and rendering timings overlap.

**Adjacent A4 control.** The same driver on fbbedbe loaded 11/11 differing tracked source modules through a Vite pre-load hook. It used the same 993 TEMP bars, 384 frames and 61 commits in the burst. A4 rerun versus A6 task / script / layout was 728 / 173 / 187 versus 637 / 161 / 161 ms. Both had 17.1 ms burst RAF p95. Recovery was 17.0 versus 17.1 ms. At 32/s A4 used 145 ms script versus 148 and the single TEMP burst used 18 versus 21 ms. The prior severe frame delays did not reproduce on either revision. Host and run variability matter. The data do not establish a single cause or a guaranteed frame rate. The A6 default build was restored.

## What the controls show

- **Calculation and demand.** Run `node bench/processing.mjs compare` with an optional 51192d2, fbbedbe or 5e5147a argument. Load committed source via read-only destination Git. For 57600 frames at 32/s, each implementation produced 7422 points with the same serialized timestamp and value fingerprint a449d3b878120a4c. Five warmups and 25 timed rounds include reading and enumerating every output. Total p95 was 25.51, 19.60, 17.99 and 12.72 ms for A2, A4, A5 and final. A4's 61–86 ms did not consistently reproduce. A2 spent 19.01 ms median in dispatch and 0.97 in materialization and enumeration. A4 moved that work to readers at 1.72 and 12.71 ms. PRS and FLW together cost about 4.11 ms median on demand. A6 used 1.93 and 8.33 ms, including 2.64 for PRS and FLW. Another A5 run reached 42.42 ms p95. Avoid attributing the full cross-run difference to code.
- **Recalculation.** A6 reads retained ranges directly, accumulates only fields present on the representative, stops invalid sums early and preserves newest-first addition order. No temporary contributor slices per mean. On settings changes and explicit replay the session prepares requested groups in blocks of 128 and checks a 4 ms soft deadline. A timer continues work while the prior complete vectors remain available. Source changes cancel obsolete work. Direct store benchmarks measure full synchronous work. Repartitioning, unusually large groups, late repairs, history formatting and final vector copies can still exceed a frame budget.
- **Snapshot volume.** All-demand 1800 s at 32/s copied 23444442 point references in 60208 vector builds. TEMP alone copied 2450973 in 6289 builds while retaining the same 60300 inputs. The 64/s fourth cycle still copied 125683770 references in 142200 builds, unchanged from A2/A4 and above 7.7's 14320230. Delayed publication, provisional tails and clipping cause revisions. Do not extrapolate all-demand allocation volume to a single subscriber.
- **React and SVG.** A separate pre-cleanup A6 Vite build aliasing react-dom/client to react-dom/profiling, driven with `node bench/browser.mjs profile`, measured 115.6 ms total React root render duration over 61 burst commits, p95 9.4 and max 16.7 ms. Script was 400 ms and layout 224 ms. The profiling build adds overhead. Render duration includes component geometry calculations and excludes browser paint. The production driver measures CDP and counts commits and path changes without that alias. Changes include short join paths, so more mutations can coexist with less script time.
- **Paint.** `node bench/browser.mjs isolate` freezes static output and varies geometry over 32 frames with zero React commits. The two full 1000-bar passes recorded 52 and 47 ms Paint and 14 and 16 ms layout. Hiding TEMP paint retained 17 ms layout with 4 ms Paint. Displaying 33 bars recorded 9 ms Paint and 2 ms layout. Removing TEMP recorded zero for both. The selector adds style overhead. This synthetic control isolates bar work, not the total cost of a live view. Normal output keeps every historical coordinate.
- **Lifetime.** Four 115200-frame turnovers with forced GC retained 71.30, 72.60, 72.52 and 72.56 MB. Cycles 2–4 retained 121710 raw, 8439 displayed, 115398 wire objects and 3 pending. Deselect released counted entries and left 37.00 MB. Browser recovery samples reached 25.33, 29.17 and 34.64 MB with 1879 nodes and 232 listeners. A6 keeps exact reductions for 30 s and makes a fresh GET after each interrupted subscription. In `node bench/browser.mjs expiry` holding a static view unchanged across 31 seconds reduced forced-GC heap from 22.24 to 5.57 MB with 569 nodes, 221 listeners and 14 cumulative requests both times. This is consistent with cache release. It does not rule out long-term growth or isolate retained bytes per response.

## Review and readiness

The complete suites and intercepted builds support branch review. Review [A5 provisional choices](../architecture/a5-presentation.md) and ignored review/a5 screenshots before merging. Keep production qualification open for measured target latency, dense paint, aggregate overlap and cache bytes. The shared time, gap and bounds functions are available to M18 after authorization. Manual interaction, zoom, rulers, tooltip behavior and trace membership still require M18 implementation and verification. Spectrum charts and offsets are outside this checkpoint.

For a separately authorized four-hour synthetic soak, run from the repository with NTU/default selected in PowerShell. This command was prepared only.

```powershell
$env:SOAK_HOURS = '4'
npm.cmd run bench:soak
```
