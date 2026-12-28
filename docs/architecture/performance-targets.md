# Performance targets for owner review

## Measured starting point

[Phase 7.7 runtime](../performance/runtime-baseline.md) and [retention](../performance/memory-baseline.md) cover NTU/default on an i7-12700H with roughly 32 GB, synthetic traffic and short production Chrome blocks. No target i5, shared container stress, long soak or complete M17–M20 plots were measured. These are baseline observations only.

| Observation | Design implication |
|---|---|
| 1800 s Node unit rebuild 10.30 ms median, 16.04 p95. Three 2000-row history streams merged in 6.92 ms median, 17.80 p95. | Time full-window operations separately from ingestion. Isolate changed units and split blocking work. |
| 384-frame Chrome burst grid/compact/TEMP script 288/59/73 ms. Grid had 120 SVG path mutations, 55 ms long task and 33.2 ms p95 RAF spacing. | Profile visible geometry and layout. Script totals include other work. Neither RAF spacing nor DOM mutations measure paint directly. |
| Fourth accelerated 1800 s turnover at 64/s retained 121487 raw, 8431 displayed, 115230 distinct wires and 121516 contributor references. Post-GC Node heap 77.95 MB, 35.78 MB after deselection. | Shared references must be counted once. Stable logical counts over three windows cannot prove indefinite stability. |
| Same cycle, 101160 stream visits and 14.32 million cumulative vector entries for 8430 changed dispatches. | Count touched streams, periodic sweeps and transient allocations independently. Cost attribution still requires measurement. |

## Planning arithmetic, not predictions of achieved speed

See [complexity by option](alternatives.md). At 64/s, 30/300/900/1800 seconds represent 1920/19200/57600/115200 messages. At f = 2 the maximum interval contains 230400 metric entries. At f = 15 it contains 1728000 entries. Real fan-out, field width and channel sparsity matter. Ten connected Boards increase snapshot processing, not the selected telemetry rate tenfold. Allow for offline Boards too.

For sizing only, assume **256 bytes per shared message, 64 per metric index entry, 320 per returned row and 64 per plotted point**. These are illustrative accounting weights, not observed JS object sizes or upper bounds. Assume ten one-trace charts × 1000 points and one result spanning ten metrics × 2000 rows. Decimal MB. No engine overhead, extra cache entries, heap slack, DOM, renderer strings or superseded revisions included.

| Option | Working set at 64/s and f = 2 | Approximate subtotal |
|---|---|---|
| A | 115200 × (256 + 2 × 64) + 6.4 MB history + 0.64 MB display | 51.28 MB |
| B | Illustrative 30 s tail, 1920 × 384 + 6.4 MB history + 0.64 MB display | 7.78 MB plus unknown server cost |
| C | Same replay and history as A, two display snapshots for producer and consumer | 51.92 MB plus runtime and queued transfers |

A retains the selected window. The following worst case applies to a 30 minute selection. At f = 15 its live portion alone would be about 140 MB at these weights. Wider payloads can increase it further. Eight full illustrative history results would consume 51.2 MB before overhead. A byte ceiling matters in addition to an entry count. For B, replacing ten 2000-row streams every 30 s would add 40000 returned rows/minute, without evidence of equivalent resolution or backend headroom.

At 10 publications/s, full copies for ten 1000-point traces can touch 100000 point slots/s. C could move 6.4 MB/s of snapshot data at the assumed size before protocol overhead. One dirty trace instead of ten changes that estimate tenfold. Optical channels multiply fields per Sample and latest-state slots, independently of the rate of whole spectra. Time and memory must stay bounded with uptime.

## Candidate pass criteria

These numerical budgets are **proposals** for a foreground production build on the target i5 under representative container load. Measure both builds and record idle and loaded results. No acceptance claim yet.

| Gate | Candidate test and threshold |
|---|---|
| Ingestion | Sustain 64/s mixed and 16-message bursts every 250 ms, including multi-metric packets. Zero unexplained loss, double counts or backlog growth. Account for admitted, rejected and missing separately. p95 synchronous admission ≤2 ms/message. |
| Freshness | At proposed 100 ms publication cadence, receive callback to visible commit p95 ≤200 ms and max ≤500 ms including a final isolated valid Sample. Use a monotonic client clock. Measure restored visibility separately. |
| Responsiveness | Foreground RAF spacing p95 ≤33.4 ms at 60 Hz. Interaction to feedback p95 ≤100 ms. No recurring telemetry-attributable tasks ≥50 ms during steady acquisition. Record worst input, task, layout and paint separately. |
| Rebuilds | Cached 3 × 2000-row history projection and one-unit switch p95 ≤100 ms to coherent display. Full 30 min local averaging replay p95 ≤500 ms with main-thread slices ≤8 ms. Report HTTP wait separately. |
| Demand | Zero projections or notifications for metrics with no consumers. No all-stream prune per individual update. At most one simultaneous identical GET. No refetch solely for units. No more than one scheduled plot publication per 100 ms outside interaction. |
| Fidelity | Dense single-trace case aims for ≤1000 plotted points, with documented exceptions for discontinuities and extrema. Zero synthetic measurements. Preserve time position within one CSS pixel, approved precision and numerical parity with full input. |
| Lifetime | Four accelerated turnovers plus proposed six-hour paced soak. Count bounds by input rate, window and configured cache bytes. For the Phase 7.7 fixture, trial ≤128 MB incremental retained JS heap after forced collection relative to idle. Compare equal post-warmup cycles, investigate growth above 5% or persistent upward trend even below budget. |
| Cleanup | Expired unpinned cache entries gone within 1 s of TTL in foreground or on resume. No old subscriptions, leaked poll timers, pending commands or stale publications after 250 simulated reconnects and repeated source changes. |

Use [workloads A–H](../performance/workload-definition.md) with fixed inputs and matching production builds before and after each scoped change. Keep accelerated Node and wall-clock Chrome separate. Run at least five independent repetitions after warmup, alternate baseline/candidate order, collect ≥30 interaction samples and ≥60 s per steady rate. Report medians, p95, maxima, counts and variance across runs. Record CPU, heap, foreground status, viewport, Chrome, GC method, real container load and trace overhead. Compare with instrumentation disabled where possible. Extend test-only probes for selectors, client receipt, paint, queues and loss. Adapt the current private-field probes to new storage and verify equivalent census definitions. Existing commands alone cannot certify these gates.

## Complexity decisions

- **Incremental aggregation** is a candidate for changed, stable buckets after equivalence tests. Start with a simple replay oracle. Require measured advantage over rebuilding only demanded data. Avoid incremental shortcuts for unapproved nonlinear or moving-boundary rules.
- **Ring buffers and typed arrays** are deferred. Ordinary bounded blocks keep mixed-width metadata and missingness inspectable. Consider rings if compaction dominates. Consider typed columns if allocation or locality dominates, with explicit validity and timestamp precision tests.
- **Web Workers** are deferred to option C if cooperative scheduling still misses interaction budgets because of computation. Measure end-to-end transfer and recovery.
- **Specialized renderers** are deferred. Compare SVG, Canvas or other engines only if geometry, layout or paint dominates with bounded point counts. Require equivalent labels, negative values, hit testing, keyboard interaction and visual regression.
