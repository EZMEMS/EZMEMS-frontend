# Phase 10 production measurements

Chrome 159.0.8154.113, Windows, 1920×1080, local default brand production bundles, intercepted requests, ten reported boards, one selected. Existing mixed fixture in bursts of 16 at 64 messages/s. Times in ms. Short host comparisons subject to JIT, scheduling, GC and cache variability. No extended runs.

## M19

Run node bench/browser.mjs ntu after an NTU build. Direct, 1800 s, six-second sample. Initial 183 path edits across 61 commits included stationary vectors. Applying the M17 plot translation reduced this to 39 edits with identical 1000/996/996 populations. CDP task/script/layout changed from 458/174/34 to 281/85/21. Both p95 RAF intervals were 16.8. Two-second bursts for the other five periods measured 16.8–16.9 p95 and 18–63 edits per 21 commits. No long tasks during measured Direct bursts or reported errors. Grid warmup max interval 583.1 on repeat. Partial historical response retained 2000 coordinates per trace, zero hover edits and 1999 per trace after one brush step. See [M18](m18.md) for the same host's individual workload.

## M20

Run node bench/browser.mjs spectrum after an ABS build. Selected 415 nm. The fixture alternates wavelength sets on absolute time. Live populations vary with starting phase, and a short window can be empty. In the initial 1800 s burst, 61 commits, task/script/layout 379/92/45, p95 RAF 16.9. In the final run with reuse of immutable selected-channel projections, 61 commits, 237/56/28 and 16.8. Host noise and channel differences prevent attributing the timing delta to one change. The remaining periods measured 16.8–16.9 p95, 21–35 commits per two seconds with scale transitions. No reported errors or burst long tasks. Grid warmup maximum RAF interval 866.7.

The historical test supplies 2000 ABS rows and 2000 UV rows offset by 5 ms. The 415 nm plot retained 2000 observations. The ruler visited 35 positions across a union of 4000 frame times. After five warmups the median / p95 / max over 30 moves was 33.3 / 34.4 / 35.0 through two animation callbacks. No channel path rewrites or long tasks. The counter observes the time trace, excluding the changing spectral overview. Four visits through T90, Grid, Compact, List and ABS ended with 788 nodes and 232 listeners each. Heap after forced GC was 17.81, 17.97, 18.03 and 18.03 MB. Query count stayed at 10 after the first cycle.

These checks exercise the selected visualizations. They do not qualify the target host or explain the [overnight grid slowdown](m17.md). The short runs were separate from the completed soaks.
