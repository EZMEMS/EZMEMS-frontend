# Phase 7.11 A4 performance comparison

See [A3 processing](../architecture/a3-history.md), [A4 demand](../architecture/a4-demand.md), [Phase 7.7](runtime-baseline.md) and [A2](a2-comparison.md). Repository host, Node 24.11.0, production NTU default, intercepted traffic only. These short runs establish neither target i5 acceptance nor sustained stability.

## Chrome 159.0.8154.113

Same browser.mjs driver as A2. Scheduled 16/s, 32/s and bursts of 16 every 250 ms. The 6 s burst sends 384 frames. For earlier baseline differences see A2. Times are CDP task / script totals in milliseconds, which overlap. Runs are individual observations. A4 first measured the final SVG implementation before the live-only vector optimization and static tab identity fix. A4 final used the production build that passed all five Chrome tests. The adjacent A2 rerun loaded all 12 differing src modules from 51192d2 via a Vite pre-load hook, verified 12/12 loads, without switching branches. Restored the A4 production build afterward.

| Workload | 7.7 | A2 recorded | A4 first | A4 final | A2 rerun |
|---|---:|---:|---:|---:|---:|
| Grid 16/s | 338 / 79 | 467 / 79 | 220 / 59 | 685 / 195 | 570 / 150 |
| Grid 32/s | 585 / 213 | 930 / 404 | 699 / 152 | 1458 / 351 | 1151 / 472 |
| Grid burst | 680 / 288 | 1274 / 631 | 859 / 203 | 1349 / 299 | 1327 / 665 |
| Compact burst | 341 / 59 | 299 / 61 | 329 / 66 | 339 / 77 | 301 / 59 |
| Single TEMP burst | 557 / 73 | 226 / 38 | 252 / 45 | 220 / 35 | 234 / 39 |
| History | 125 / 12 | 68 / 7 | 86 / 7 | 92 / 9 | 91 / 9 |
| Recovered grid 32/s | 324 / 121 | 256 / 73 | 288 / 103 | 731 / 322 | 611 / 196 |

The A3 burst recorded 570 ms script and 504 path changes. Reusing command strings alone took 414 ms. Retaining historical SVG and updating the join separately took 265 ms, but RAF spacing p95 reached 100.1 ms. Translating dense SVG at the element improved that first run to 33.3 ms. A4 first and final retained 993 and 994 TEMP bars during the burst. A2 had frontend TEMP buckets. Both A4 runs rendered all 2000 partial EC observations across 16.6583% of the requested domain. Live backfill requested 14 registry metrics in NTU versus 15 previously. The live input stream is unchanged.

A4 burst script was below the recorded A2 value in both runs. Compared with 7.7, one script total was lower and one slightly higher. Task time remained higher than 7.7. Path mutations increased to 552 and 538 versus 504 for A2 and 120 for 7.7. Mutations now include short paths and the shared join, so path counts cannot measure serialized work alone. A4 first and final burst commits were 61 and 62. Final single TEMP had 43 commits versus 61 in A3.

RAF callback spacing is not a paint or interaction measurement. A4 final grid 32/s, burst and recovered p95 were 100.4, 83.2 and 150.3 ms. The adjacent A2 run measured 66.5, 50.1 and 83.6 ms respectively. Burst scripting fell about 55% against that run, but layout grew from 238 to 382 ms and frames were less regular. The final 32/s block had a 67 ms task and recovery had three tasks of 62–69 ms. The earlier A4 run had no reported long tasks. Final recovery heap samples after GC were 25.53, 32.76 and 34.81 MB with 1879 nodes and 232 listeners, compared with 13.94, 17.29 and 17.73 MB in A2. Active cache contents and complete historical bar rendering differ. A4 made 13 GETs through recovery versus A2's 10, one additional backfill for each interrupted subscription. The A2 burst plotted 33 TEMP bars and reused earlier reductions across a period change. A2 displayed the partial historical EC trace across 100% of the domain. No browser request errors observed. Further target-host testing is needed.

## Node processing and memory

Run npm run bench:processing and npm run bench:memory individually. The driver counts projected groups in addition to retained groups. To include deferred work, unit changes, explicit replay and historical integration now read the resulting vectors. Dispatch and tick probes alone omit deferred projection. Timings depend on host load, warmup and GC. Compare counts separately.

| 1800 s at 32/s | 7.7 | A2 | A4 all | A4 TEMP only |
|---|---:|---:|---:|---:|
| Raw rows | 60298 | 60300 | 60300 | 60300 |
| Projected groups at end | 7430 | 7422 | 7422 | 779 |
| Elapsed ms | 966 | 310 | 788 | 464 |
| Dispatch p95 µs | 17.6 | 8.0 | 13.6 | 11.0 |
| Unit change p95 ms | 16.04 | 3.73 | 0.94 | — |

All readers caused 60208 vector builds containing 23444442 point references cumulatively. TEMP alone required 6289 builds and 2450973 references while retaining all 7422 group boundaries. The TEMP-only run followed the all-reader run, so JIT ordering can affect timing. Explicit all-metric replay still ran synchronously, 48.10 / 61.22 ms median / p95 versus A2's 12.65 / 21.82 ms. Another final-code run reached 86.02 ms p95. The proposed 8 ms slice remains unmet. In the 30 s mixed case after 540 s, no demand produced zero projections across 2026 retained groups. A TEMP read projected 225. Silent expiry cleared all.

Four 1800 s turnovers at 64/s, all readers, forced GC. Heap MB including loader was 71.09, 72.42, 72.30, 72.34 and 36.77 after deselection. A2 cycle four was 71.98 and 7.7 was 77.95. A4 matched A2's 121710 raw, 8439 display, 115398 distinct wires, three pending and zero contributor arrays at steady state. The final cycle took 2264 ms versus 1360 for A2. Admission p95 was 6 µs, scheduled maintenance p95 57 µs. All-demand snapshot volume remains high at 142200 rebuilds and 125683770 cumulative point references per cycle. The new array of closed points reuses group projections, adding bounded references. A6 should profile full replay, dense TEMP paint and cache bytes on the target before accepting responsiveness or memory budgets.
