# A4 demand and publication

> Historical checkpoint. [Phase 7.13](../architecture/presentation.md) supersedes the earlier TEMP rendering, gap styles, optical age clock and pending Q19–Q21 decisions.

This describes the A4 checkpoint. See [A5](a5-presentation.md) for shared geometry, gaps, scales and optical holds and [A6](../performance/a6-comparison.md) for cooperative recalculation and measured limitations.

## Acquisition and calculation

The selected Board still has a single live subscription. A frame updates only the identified metric queues. Keep all accepted inputs, including ACC, alert events and optical channels even when their tiles are hidden. A2 still releases buffers, ages windows, tracks optical holds and identifies group boundaries on the 100 ms maintenance clock. This small amount of hidden work preserves the original cut of a clipped mean. A late insertion, period change or rule change can rebuild cuts from raw data. A history row never enters those calculations.

Compute a group's mean only when a reader requests its presentation. Reuse the mean across unit changes. Keep a contiguous array of projected closed points for live-only snapshots, append new groups and replace the clipped head when needed. Return a separate array with the current provisional tail. Never mutate an already published vector. An explicit diagnostic read also constitutes demand. The mixed history path uses an ordered merge with live tie precedence as in [A3](a3-history.md). Historical projections are built on first access and trimmed along with original rows. The cache for static projections is weakly keyed by response array and checks the metric's own unit and rule.

## Frontend subscriptions

The session tracks per-metric readers. A multi-metric consumer receives a single callback per changed publication. Equal vectors, unrelated alerts and clock-only changes do not trigger metric notifications. The first reader obtains current points synchronously. The last unsubscribe stops automatic projection. Raw queues and already computed groups age out under A2. A subsequent reader catches up without waiting for another packet. Preference storage changes preserve identical rules and trigger a refresh. Unit changes invalidate only corresponding metrics. All subscribers see the completed state before notification.

The hook selects visible tile properties from the build's graph registry, including UV for ABS. A single tab uses its property list including optical dependencies. Offline placeholders have no display demand. The live backfill combines the union of the build's tab lists to cover first use and tab switches. The wire list for static tiles remains shared between grid and compact, even when members of the response are missing. Changing tabs does not rotate the socket. Only a moving grid subscribes to the continuous display window. Readouts, plots and highlight state can change independently.

## Grid cost

The [comparison](../performance/a4-comparison.md) motivated isolating the moving time domain from memoized readings, retaining unchanged SVG geometry and translating dense plots at the SVG element. For a contiguous historical prefix of at least 64 points followed by live measurements, retain the prefix and redraw the join and tail. Each cubic uses the same neighboring points for control slopes as a single curve. Joined areas use one common vertical gradient domain. Missing-value series stay together. No points or elapsed time are dropped by this optimization. The threshold controls reuse only. The original 100 ms publication cadence remains in effect.

## Limits and next review

Immutable snapshots still incur copies. Worst-case all-metric rebuilds remain synchronous. Check target-host latency and memory under sustained load in A6. The exact support of backend aggregates and endpoint inclusion remain unknown. A5 can evaluate the existing consumers' gap styles, negative and constant inputs, optical holds and time geometry after authorization. Q20 still requires review. No new M17–M20 views or device operations are included.
