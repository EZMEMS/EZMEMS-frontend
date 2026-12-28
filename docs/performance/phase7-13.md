# Phase 7.13 • Rendering and merge review

[Presentation rules](../architecture/presentation.md) and [A6 comparison](a6-comparison.md). NTU/default production builds, Node 24.11.0 driver and Chrome 159.0.8154.113 on the same Windows host. Use node bench/browser.mjs profile for the short grid blocks and node bench/browser.mjs isolate for fixed history. Intercepted synthetic traffic only. No React profiling alias. Compare A6 d220935 and Phase 7.13 with the same input and changed TEMP presentation.

| Metric | A6 recorded | A6 rerun | 7.13 final |
|---|---:|---:|---:|
| 32/s grid script, ms | 148 | 708 | 268 |
| 384-frame burst task / script / layout, ms | 637 / 161 / 161 | 2223 / 655 / 537 | 1237 / 379 / 294 |
| Burst frame spacing p95, ms | 17.1 | 199.9 | 66.9 |
| Burst commits / TEMP bars | 61 / 993 | 61 / 993 | 61 / 30 |
| Burst long tasks | 0 | 4 | 0 |
| 1000-row static TEMP bars | 1000 | 1000 | 30 |
| Two 32-frame static Paint totals, ms | 52, 47 | 84, 105 | 17, 11 |
| Same control layout totals, ms | 14, 16 | 22, 28 | 9, 3 |

Every fixed-history pass perturbed bar heights without React commits. Hiding TEMP paint took 4 ms on the A6 rerun and 6 ms on the final build. Removing TEMP gave zero Paint in both. Chrome trace Paint measures CPU activity. The dedicated comparison supports a reduction in bar rendering work. Whole-grid timings include other metrics and host variation. An earlier 7.13 run recorded 487 ms burst scripting, 398 ms layout, 99.8 ms frame spacing p95, two long tasks and two 12 ms Paint passes. The final run improved on the local A6 rerun but missed the earlier A6 grid timings. No fixed speedup or target latency guarantee follows.

## Technical review

- Grid geometry groups only requested TEMP data. It retains no per-observation bucket arrays and creates at most 30 rectangles. Stable slot keys allow React to reuse bars. Domain motion can change membership at each tick. The chart still scans visible inputs for extrema. Removing tileBuckets and its subscriber avoids a redundant settings dependency.
- A4 demand boundaries remain. Hidden streams keep acquisition and optical holds, with no new hidden projections. Backfill examines newly eligible optical rows newest first and stops at expiry. Live and history uses remain separate. The chart reads precomputed channel values and static mode examines only recent rows. No new runtime dependency or worker.
- Review local ignored review/phase7-13 captures for NTU and ABS. Dense live mode uses 1000 backfill rows across 30 s. Six historical observations occupy only part of a 60 s interval. Both themes use Chrome tile crops from a 1920×1080 viewport. The benchmark also records the full static grid.

## Branch readiness

Reviewed the destination delta from main 4347c7f through M15–M16, A0–A6 and this follow-up. Main was an ancestor at review. No dependency or lockfile change. Build flags, profile validation, station and hierarchy services, independent polling and subscription recovery, sensor invalidation, reachability guards, telemetry clocks, queue lifetime, cache cancellation, selective readers, tile rendering and test coverage were considered together. A6 supplies the exhaustive variant and brand matrix. This phase rechecks changed behavior on both variants with the default brand. No new merge blocker found.

Recommend merging as a development checkpoint after reviewing the screenshots and accepting the documented weighting fallback. Keep production qualification separate. Confirm TEMP population metadata and aggregate overlap, historical endpoint inclusion, and provisional gap limits. Track cumulative vector copies, remaining synchronous replay work, entry-limited cache bytes, recovery heap and variable frame pacing. Extended soak and target-host qualification remain outstanding. The branch contains the existing grid and compact views. Interactive charts, auxiliary trace rules, spectrum UI and other later milestones remain unfinished. No merge or deployment was performed.
