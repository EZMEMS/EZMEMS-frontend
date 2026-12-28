# Reconstruction plan and review checkpoint

**A0 approved with amendments. Completed through A6 and [Phase 7.13](presentation.md).** This comparison follows the [requirements](requirements.md) and [choice of A](alternatives.md). Reference means 074105b, destination means 69d628f through M16. Evidence comes from [legacy](../performance/legacy-pipeline.md), [destination](../performance/current-pipeline.md), [API review](../design/api-review.md) and [runtime gaps](../performance/requirements-gaps.md). Preserve public behavior unless an owner decision supersedes it. See [A5 presentation](a5-presentation.md) and [A6 evidence](../performance/a6-comparison.md). Extended soak and target-host qualification remain separate.

## Compare and decide

| Area | Reference behavior | Existing rewrite | Proposed disposition |
|---|---|---|---|
| Shell, variants, services | Webpack profiles, route branding and cloud branches | Vite build selection, shared core, replaceable session | **Retain** hash routes, build isolation, styling, service contracts, bootstrap and test fixtures after parity checks. **Remove** obsolete active getAllAccounts flow if encountered in later ports. Keep uncertain diagnostics pending review. |
| Places and status | Artificial ROOT, parentId, ID polling and merged clocks | Synthetic root, 5 s ID polling, separate receipt expiry and guarded commands | **Replace** tree join and polling dependencies. **Retain** exact IDs, command cancellation and tested recovery behavior. |
| Live processing | Batch releases on arrival, every numeric key averaged, repeated dictionary filtering | Explicit fields, shared wires, contributor lists, raw/display windows, scan on flush | **Retain** validation and field definitions. **Replace** arrival-dependent publication, dual eager windows and repeated scans with bounded replay, demand and timed release. |
| History | Global and tab requests, reprocessing and divergent mode flags | Whole-board backfill, per-range sharing, lazy expiry and resets across modes | **Simplify** to one demand owner, distinct coverage and single reusable cache. Keep transport and cancellation. Narrow GETs only with coverage proof. |
| Numerical presentation | Unit reprocessing, carry, dotted placeholder series and expansion-only bounds | All-stream unit rebuild, cached vectors, indexed SVG, TEMP bucket tails | **Replace** index positioning and synthetic numerical carry. **Retain** approved precision, grouping and toolbar behavior. Restrict changes to dependent displays. |
| Optics | Latest metric tails and 180 s floors, asynchronous UV | Same floor and latest-point slots, no full plots | **Add** attributable per-channel hold state according to D50. Do not create M20 plots here. |
| React and charts | Context and mutable refs, chart-library behaviors | External store, memoized tiles, local SVG | **Keep** recognizable Telemetry, GridView, CompactView, settings and hierarchy features. **Simplify** subscriptions and isolate chart adapters. No engine replacement without measurement. |

## Independent implementation checkpoints

A0, A1, A2, [A3](a3-history.md), [A4](a4-demand.md), A5 and A6 are recorded in the [checkpoint](../migration-progress.md). Later milestones require separate authorization. Checkpoints can be committed, benchmarked and reverted individually. Keep the released path working at each boundary. Use comparison fixtures in tests, avoid permanent dual runtime paths. Where exact semantics remain blocked, complete the independent fixtures and defer the affected integration.

| ID | Scope and dependency | Evidence required to close |
|---|---|---|
| A0 | Owner selected amended A. Carry remaining clock, coverage, fixture and budget work into review before dependent changes. | Owner disposition below. Golden cases distinguish intended corrections from current observations. Record matching baseline and probe overhead. |
| A1 | M11/M12 corrected in [A1](../architecture.md#a1-connectivity-and-station-tree). | Empty startup and reconnect polls of [] every 10 s, expiry at 120 s, full offline discovery, renamed real root, null vs absent parents, assignment and selection. No controls or delayed commands on loss. |
| A2 | [Retention and replay](a2-retention.md) with observed bounds for later coverage work. See [results](../performance/a2-comparison.md). | Same multi-metric identity, independent clocks, contributor populations and missingness. Quiet tail reaches subscribers. Bounded inactive expiry and no per-update full scan. Memory turnovers pass. |
| A3 | After A2 reconcile historical coverage and cache lifetime. Gate exact recomputation on Q13/Q25. | Overlap, cancellation, A → B → A, partial coverage, unknown resolution, changed rules and expired entries pass. No double averaging. Confirm equivalent first-use data before narrowing reads. |
| A4 | After A2/A3 deliver demand-scoped computation and subscriptions. | Unchanged snapshot identity, no unused projections, hidden dependencies retained, independent units, coherent updates across replay. Compare Node and Chrome workloads with matching outputs. |
| A5 | After A4 integrate corrected time geometry, gap separation and optical holds into available consumers. | Existing M15/M16 layouts and approved visual changes, signed/constant/missing cases, viewport tests and bounded point counts. Exercise optical logic as pure fixtures only where views are pending. |
| A6 | Integrate approved checkpoints and review readiness. | Both variants and brands, reconnect evidence and owner review of differences. Defer full soak and target-host qualification per Phase 7.12. Reassess migration order before any M17–M20 assignment. |

Run npm run check and npm run test:e2e on foundation changes, plus relevant variant/brand, controller, mocked socket and API contract tests from the [strategy](../testing-strategy.md). Use [performance gates](performance-targets.md) and keep the [baseline commands](../performance/workload-definition.md) reproducible. Log failures, reruns, skips, build, scenarios and regressions at each checkpoint. Use intercepted services and simulated hardware only. Keep real hardware checks explicitly skipped.

## Required regression matrix

| Phase 7.7 issue | Observable test for the proposed design |
|---|---|
| Five-minute stretch | EC in minutes 10–15 of a 30-minute domain spans 33⅓%–50%. Repeat with blank edges, zoom, sparse TEMP bars and singleton. |
| Quiet pending input | Stop after one valid frame, advance only client time. Expect one attributable reading before deadline, no duplicate after next arrival. |
| Hidden metrics and all-key backfill | Switch grid → compact → one metric → history. Count active dependencies, projected fields, selectors, notifications and requested names. Verify hidden formula inputs remain available. |
| Full-stream pruning and vector rebuilding | Update one of twelve metrics. Inspect visits per update separately from scheduled expiry. Quiet streams still expire. Unchanged datasets retain identity. |
| Entire-history unit rebuild | Toggle TEMP, including pending and cached history. No refetch or change to other base series. Check converted extrema, manual bounds and digits. |
| Incomplete recalculation | Change averaging twice mid-stream. Compare the entire final interval against a fresh calculation including first and last partial buckets. Test unequal counts, opaque history and a response arriving after cancellation. |
| Cyclic loss | Alternate disjoint wavelengths across multiple 180–210 s cycles, then stop and swap Sensor. Check age, source time, separation from fresh readings and expiry. |
| Historical point count | Exercise 0/1000/2000 rows per metric including gaps and single-point spikes. Inspect actual drawn coordinates and numerical extrema independently. |
| Idle cache retention | Fill beyond capacity, release and advance beyond TTL without another read. Assert eviction and bounded bytes, then resume and refetch. |
| Incorrect polling | Capture actual outbound payloads at open and across 9999/10000 ms, membership changes, disconnect and recovery. Check separate live selection. |
| Visual corruption | Missing, zero, negative and constant traces with each bridge style. Assert identical statistics, exports, alerts and automatic domains across styles. Shorten range to release old extrema. |

## Owner review outcome

[A0 and Q18–Q27](requirements.md#decision-register-for-review) supersede the original recommendation on retention, historical processing and display budgets. D43–D45 and [A3](a3-history.md) govern historical semantics and coverage. Exact endpoint inclusion remains open. No new backend capabilities assumed.
