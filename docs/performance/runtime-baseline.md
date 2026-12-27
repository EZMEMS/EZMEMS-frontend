# Phase 7.7 runtime baseline

[Environment, commands and workloads](workload-definition.md). Each timing triple is median / nearest-rank p95 / maximum. Source stage IDs refer to the [inventory](transformation-inventory.md). Short instrumented samples, no production changes.

## Node processing

[Runner](../../bench/processing.mjs) transpiles the existing TS modules in-process, replaces unused branding and supplies test connection settings. No browser rendering. Microbenchmarks use 100 batches of 1000 after three warmups. Times in µs per call are batch averages. The extraction case includes an Array.from copy. Harness and clock costs are included. Tiny results approach the measurement floor.

| Stage | Input | µs |
|---|---|---|
| D028 JSON parse | Two metric message | 3.76 / 6.06 / 13.68 |
| D059 liveSamples | Same parsed input | 0.57 / 1.77 / 2.47 |
| D024 means | 16 TEMP samples | 0.48 / 2.25 / 2.72 |
| D078–081 conversion | One Fahrenheit conversion | 0.06 / 0.21 / 0.80 |

Full accelerated fills at 32/s. Dispatch D059–075 includes admission, conditional flush, projection and pruning. Per-event timing excludes fixture generation and vector reads. Total elapsed and process CPU include those, counter bookkeeping and all-stream demand after changed state. CPU includes other runtime threads. Publications are state identity changes, a proxy for potential session notifications. D074 unit dispatch switches °C/°F and reprojects **all** metrics, 30 timed runs after three warmups.

| Seconds filled | Messages | Elapsed / CPU ms | Dispatch µs | Publications | Raw / display | Unit rebuild ms |
|---|---|---|---|---|---|---|
| 30 | 960 | 88 / 219 | 21 / 145.1 / 2148.7 | 491 | 1000 / 1000 | 2.03 / 6.07 / 6.48 |
| 300 | 9600 | 346 / 704 | 5.8 / 44.6 / 12178.8 | 3400 | 10050 / 3450 | 7.51 / 14.11 / 14.95 |
| 900 | 28800 | 1083 / 1000 | 3.2 / 37.2 / 10315.5 | 6365 | 30150 / 6490 | 10.03 / 13.79 / 14.39 |
| 1800 | 57600 | 966 / 984 | 1.2 / 17.6 / 7197.2 | 7371 | 60298 / 7430 | 10.30 / 16.04 / 18.67 |

Fixed ascending order, different averaging rates, JIT warmup and host load confound cross-window speed comparisons. An earlier pass took 614 ms for the 1800 s fill and 11.59 ms median for its unit rebuild. The 1800 s run made 7441 point vectors containing 2,761,665 references cumulatively (D076). TEMP ended at 780 points. Aggregates are per stream, not a 1000-point global cap.

History ms, 30 iterations after three warmups. Separate calls, overlapping work. The last column starts a fresh live store and dispatches backfill. Static views use the first two stages through the hook and cache. No HTTP time.

| Rows per metric × 3 | D060–061 wrap/sort | D078–084 format with gaps | D069–071 fresh merge |
|---|---|---|---|
| Empty | .003 / .037 / .093 | .001 / .006 / .069 | .007 / .049 / .086 |
| 1000 | .78 / 1.13 / 1.44 | 1.22 / 1.73 / 6.82 | 3.03 / 5.05 / 16.53 |
| 2000 | 1.01 / 2.09 / 12.43 | 2.52 / 2.82 / 2.85 | 6.92 / 17.80 / 22.91 |

At both nonempty sizes the full merge had the largest median, followed by formatting with gaps, then wrapping/sorting. These are not additive. Rebuilding a long window and merging history can individually exceed 16.7 ms. No evidence that a single conversion dominates.

## Production Chrome

[Runner](../../bench/browser.mjs) final run. D093–114. 350 ms settling before samples and about 100 ms drain included at end. CDP main-thread task / script / layout / style durations in ms are overlapping counters. RAF measures animation callback spacing in ms. Commits counted at the React root via the DevTools hook. Paths count SVG d attribute mutations across fill and line, not direct invocation counts.

| View | Sent / elapsed ms | Task / script / layout / style | RAF ms | Commits / paths | Long tasks ms |
|---|---|---|---|---|---|
| A grid 16/s | 64 / 4113 | 338 / 79 / 63 / 10 | 16.7 / 33.3 / 49.8 | 30 / 140 | none |
| B grid 32/s | 192 / 6110 | 585 / 213 / 61 / 5 | 16.6 / 33 / 117.2 | 18 / 84 | 59 |
| C grid 64/s bursts | 384 / 6112 | 680 / 288 / 67 / 5 | 16.6 / 33.2 / 116.8 | 30 / 120 | 55 |
| Compact same bursts | 384 / 6108 | 341 / 59 / 6 / 0 | 16.6 / 17.1 / 18.3 | 26 / 0 | none |
| TEMP tab same bursts | 384 / 6114 | 557 / 73 / 0 / 0 | 16.7 / 17.3 / 33.9 | 30 / 0 | none |
| TEMP history | 192 / 3106 | 125 / 12 / 0 / 0 | 16.6 / 17.1 / 33.2 | 0 / 0 | none |
| Recovered grid 32/s | 96 / 3110 | 324 / 121 / 25 / 2 | 16.7 / 17.1 / 216.8 | 9 / 32 | 65 |

Grid showed the largest script and layout totals among equal 384-message runs. Earlier grid/compact/TEMP script totals were 195/52/39 ms. This comparison does not isolate SVG CPU. The first run also had a 1483 ms typical RAF outlier without a matching long task. No cause established. Playwright transport, observers, hook and sampling have overhead. RAF does not measure paint completion. Paint, GPU work, per-component renders, exact selector calls, actual socket delivery latency and GC pause attribution remain unmeasured.

D085–098 HTTP observations. First live selection requested all 15 keys, changing period requested 15 again. No additional request for unit or live view changes. TEMP history requested one, returning live requested 15. Six board changes brought total to ten. Three live socket replacements added no backfills. Final grid history requested 14 keys. No unexpected requests or page errors. See [retention](memory-baseline.md) and [deviations](requirements-gaps.md).
