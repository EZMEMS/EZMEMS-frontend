# Three telemetry architectures

[Requirements](requirements.md) apply equally to all three. All keep authoritative storage on the backend, one selected live Board, independent status snapshots and a chart-independent numerical layer. The key decision is **who can reproduce a past interval when its rules change**.

## Candidates

**A. Bounded local replay on the main thread.** Retain a rolling copy of selected-source observations within the current selected window, in base units. Produce numerical results for subscribed consumers. Cache limited historical responses separately. Rebuild affected intervals locally where inputs are sufficient. Use the current GET for missing periods without assuming it can replace local evidence.

**B. Backend-assisted windows with a short local tail.** Keep recent live observations for immediate feedback. Request the older portion by range and cache the returned series. Refresh on coverage or preference changes and retire a tail segment only when equivalent data is available. A coarse version can use today's GET for ordinary history. Exact arbitrary recalculation, seamless retirement and reproducible aggregation require verified server resolution, interval semantics and an equivalent query or sufficient statistics. Those guarantees may require backend work. No such extension is assumed.

**C. Dedicated worker owns selected telemetry.** Keep the control plane and socket lifecycle in the page. Forward ordered live payloads to one worker for parse, routing, history integration, bounded retention and projection. Return alert events promptly and versioned immutable view snapshots to React. Transfer only required columns or small deltas when feasible. Bound pending work and discard superseded publications. All three options must preserve raw ingress or signal loss. This is an alternative to A when main-thread work interferes with interaction, with its own restart and synchronization costs.

## Same evaluation criteria

| Criterion | A • local replay | B • short tail | C • worker |
|---|---|---|---|
| Correctness | Exact for observed raw intervals. Unknown backfill stays separate. | Depends on server partition, weights and coverage beyond tail. | Same numerical scope as A plus message order and cancellation across threads. |
| UX fidelity | Local rule and view changes possible during disconnection. | Older range may need loading or stale status on each change. | Can preserve A with revision checks and bounded delivery delay. |
| Latency | Synchronous small operations, interruptible large rebuilds. | Tail fast, older interval costs request, server work and decode. | Queue, transfer and scheduling add latency to small updates. |
| Memory | One replay copy plus active projections and bounded cache. | Smaller local tail if server results are compact. Server cache and load unknown. | Replay plus concurrent snapshots, in-flight payloads and worker runtime. |
| Continuous operation | Expire by age, cap by size, cancel old work. | Must bound refresh backlog and avoid increasing server load during outages. | Also bound mailbox, retired worker and transferred buffer lifetimes. |
| Data ownership | Session owns observed Samples. Backend owns history. | Backend must reproduce almost all numerical inputs. | Worker owns observations. Page owns last published snapshot. |
| Implementation complexity | Moderate. One ordering domain and explicit interval provenance. | Apparently simple client, complex cross-system agreement. | Highest local complexity. Two lifecycles and message protocol. |
| Maintainability | Pure computations and small services can be tested directly. | Requires coordinated schema and semantic regression tests. | Additional protocol, deployment, error handling and worker tests. |
| Browser responsiveness | Risk from full-window computation and SVG commits. | Fewer local samples, decode and rendering still on page. | Can isolate computation, DOM/layout/paint remain on page. |
| Recovery | Keep observed interval across socket loss. Reload relies on GET. | Recovery depends on server availability and retention. | Socket loss like A. Worker failure can lose the only local copy. |
| Extensibility | Single-board derived metrics share the same source window. | Server may support cross-board or long queries only after confirmation. | Rich local calculations possible, inputs still limited to one Board. |
| Backend dependencies | No new endpoint for observed live data. Q13/Q25 remain for server portions. | Full equivalence gated by server evidence or new capabilities. | Same endpoints and limitations as A. |

## Quantitative comparison

Let R be messages/s, f mean distinct metrics/message, W live seconds, T tail seconds, M retained metrics, V demanded traces, P target points/trace, H rows returned across requested metrics and N = RfW samples. Let K be actual scalar/channel fields processed in a frame, D dirty traces, E expired samples and S observations needed for a rebuild. Estimates assume bounded payload width, monotone arrivals, incremental fixed partitions where approved and bounded dependency work. Unordered corrections or nonlinear formulas can require replay. Use actual H and P for gaps and multiple series.

| Work | A | B | C |
|---|---|---|---|
| Ordered admission per frame | O(message bytes + f + K), amortized eviction O(E) per cleanup plus O(M) scan | Same for tail | Same total plus transfer/queue cost |
| Changed dataset publication | O(DP) for bounded fresh arrays, plus any invalid partitions | O(DP) plus boundary reconciliation | A plus up to O(DP) serialization/copy per publication |
| Full changed rule | O(S + VP), S ≤ N for a single pass over live inputs | O(RfT + H + VP) plus server query/work, assuming ordered reply | A on worker plus output delivery |
| History ingestion | O(H log H) if sorting, O(H) for verified ordered data | Same per refresh | Same on worker |
| Steady retained entries, excluding maps and queues | O(N + H + VP) | O(RfT + H + VP) | O(N + H + VP) plus in-flight snapshots |

These are algorithm choices, not guaranteed costs. If rolling aggregation boundaries move with each frame, a naïve rebuild costs O(S) per publication. Demand for uncapped raw runs can exceed P. The [memory scenarios](performance-targets.md) give concrete estimates.

## Owner selection (A0)

The owner chose **A** with [selected-window retention](requirements.md#decision-register-for-review). The requirement to recalculate observed data has a direct local solution and no verified server replacement. [Phase 7.7](../performance/memory-baseline.md) observed stable counts across the final three accelerated windows on a stronger machine. The [timings](../performance/runtime-baseline.md) identify expensive full-window events and grid work, without demonstrating that ordered admission needs a worker. A keeps the simplest ownership boundary that supports replay under those conditions.

B becomes attractive if backend equivalence is demonstrated and local retention misses the agreed budget. C becomes attractive if targeted benchmarks attribute interaction stalls to calculation after demand and scheduling changes. Neither solves SVG layout cost by itself. **None** guarantees exact history recalculation under today's documented contract. Q25 limits frontend averaging to retained live data.
