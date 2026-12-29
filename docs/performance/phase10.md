# Phase 10 production measurements

Chrome 159.0.8154.113, Windows, 1920×1080, local default brand production bundles, intercepted requests, ten reported boards, one selected. Existing mixed fixture in bursts of 16 at 64 messages/s. Times in ms. Short host comparisons subject to JIT, scheduling, GC and cache variability. No extended runs.

## M19

Run node bench/browser.mjs ntu after an NTU build. Direct, 1800 s, six-second sample. Initial 183 path edits across 61 commits included stationary vectors. Applying the M17 plot translation reduced this to 39 edits with identical 1000/996/996 populations. CDP task/script/layout changed from 458/174/34 to 281/85/21. Both p95 RAF intervals were 16.8. Two-second bursts for the other five periods measured 16.8–16.9 p95 and 18–63 edits per 21 commits. No long tasks during measured Direct bursts or reported errors. Grid warmup max interval 583.1 on repeat. Partial historical response retained 2000 coordinates per trace, zero hover edits and 1999 per trace after one brush step. See [M18](m18.md) for the same host's individual workload.
