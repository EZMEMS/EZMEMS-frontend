# A3 historical reconciliation

> Historical record. [Phase 11](../architecture.md) supersedes earlier cache, zoom, manual scaling, spectrum spacing and command assumptions.

[D43–D45](../decisions.md) supersede the historical assumptions in A2. A telemetry layout owns one cache per authorization and socket session. Cleanup aborts jobs and clears the expiry timer, including during StrictMode remount. Each consumer leases the jobs it needs. Same-turn requests coalesce before transport. Later readers share in-flight metrics and request only missing ones. The final release aborts unneeded work. Recheck the signal after asynchronous stages and guard commits by effect lifetime, selection generation, mode and period.

The exact serialized query excluding metric names defines a reduction. This includes the exact Board string, UT64 bounds, requested per-metric limit and optional props. The cache holds up to eight recently used responses, with 30 s freshness from completion and a timer for the earliest expiry. Unit preferences do not participate. Active displays may keep using a result after cache expiry. Entry count bounds reuse, not the byte size of an arbitrarily large response.

Each requested metric becomes returned, explicitly empty, incomplete or unknown. Empty arrays are reusable. Omitted metrics remain unknown. Invalid rows, wrong-board rows and duplicate coordinates preclude reuse of that metric. Valid peers remain usable. Invalid envelopes and failures do not become negative cache entries. A valid sparse response satisfies that exact request without proving continuity, resolution or original sampling rate. Never loop on sparse or empty responses.

Live requests use A2's selected window across the six periods. Request the entire reduction on a changed interval, including shrink, because a prefix plus a different prior reduction is not equivalent. Initial selection, period change, returning to live and restoration of a sent live subscription can trigger reads. On recovery include the delayed tail through PC time and gate visibility at the display edge. Tab and unit changes retain live work. No claim of recovering every lost packet or the unpublished tail before first subscription. Track requested bounds and returned extents independently of raw queue endpoints. Do not infer continuous coverage from either pair.

Use one reduction per metric, replacing it on a new response, preserving independent live originals. Within a historical stream the first valid timed row at an identical coordinate retains precedence. Different metrics are independent. Keep all Sensors on the Board. At overlapping metric coordinates prefer valid published live values, including contributors to a displayed live mean. Invalid live readings allow a historical fallback. Never include reduced rows in live means. Support intervals, endpoint inclusion, within-row mixed channel conflicts and unique population counts across distinct aggregate coordinates remain unknown. Do not compute combined statistics by treating reductions as original samples.

Static tiles use selected timestamps for their domain. Preserve backend TEMP coordinates even in live backfill. Only live TEMP display points use epoch buckets. Existing gap metadata, original measurements, independent receipt times and unit conversion remain separate. M17–M20 are still deferred.

## Synthetic processing measurement

Run `node bench/processing.mjs history` with Node 24.11.0. Three metrics TEMP, EC and PH over one sixth of the interval, including missing values. Mock JSON response, validation, extraction and formatting for cold reads. Subset timing covers acquiring and releasing an unchanged EC array. Thirty timed runs after three warmups. No rendering or network time.

| Rows per metric | Cold median / p95 ms | Cached subset median / p95 ms |
|---|---:|---:|
| 1 | 0.120 / 0.349 | 0.017 / 0.061 |
| 1000 | 3.237 / 7.075 | 0.046 / 0.095 |
| 2501 | 8.666 / 15.736 | 0.074 / 0.122 |

Each size made 33 requests for 99 reads including warmup. An idle cache with a 25 ms TTL had zero entries at 60 ms. Fixtures are synthetic and do not resolve backend inclusion or aggregate support.
