# Recommended design • bounded local replay

**Approved A with the [A0 amendment](requirements.md#decision-register-for-review).** Keep one bounded, time-ordered source of observed live Samples for the selected Board. Keep queried evidence separate. Compute numerical results only for active needs, then publish immutable snapshots at a bounded rate. [Alternatives](alternatives.md) explains the choice. [Ownership](data-ownership.md) covers lifetimes and failure paths.

```mermaid
flowchart LR
  Boot[Session and dictionaries] --> Status[Connectivity socket]
  Boot --> Live[Selected live socket]
  Status --> Boards[Complete Board reports]
  Places[Places and assignments] --> Tree[Station tree]
  Boards --> Tree
  Tree -->|select Board| Live
  Boards --> Guard[Command guard]
  Live -->|alert| Alerts[Alert state]
  Live -->|propNames| Samples[Observed Samples by Metric]
  Query[History GET] -->|results keys| History[Attributed server rows]
  Views[Active consumers] --> Demand[Required metrics and fields]
  Demand --> Query
  Demand --> Compute[Compute requested interval]
  Samples --> Compute
  History --> Compute
  Compute --> Numbers[Numerical Series and statistics]
  Numbers --> Scale[Visible extrema and bounds]
  Numbers --> Geometry[Timed paths and optional bridges]
  Numbers --> Text[Units and labels]
  Scale --> UI[React views]
  Geometry --> UI
  Text --> UI
  Alerts --> UI
  Files[Backend downloads] --> Save[Save opaque file]
```

### 1. Establish identity and independent channels

- Keep existing bootstrap authorization, getNewSessionUUID and getSensorTypes. Maintain the [required operations and feature deferrals](../design/api-review.md). Keep getRecordings, getAlertTypes and directory queries separate from socket readiness. Account has no active role. Preserve controller diagnostics, never infer sensor identity from a Metric.
- On connectivity open send one immediate `[]` and exactly one repeating poll (10000 ms by default), independent of directory or selection. Restore once on reconnect. Valid boardInfo snapshots replace current reports including offline Boards. Empty is meaningful. Reject stale generations and malformed replacements. Reconcile fragments without regressing valid receipt time. Expire at the configured status age (120000 ms by default) using ts only. Keep BOARD_STATUS and insertion separate. Q15 covers anomalous clocks, disappearance and permission. Discovery never grants command eligibility.
- Send only `{boardId}` on the separate live channel when selected or restored. Local send is no acknowledgment. Parse once, validate source and generation, route each distinct known propNames entry. Preserve alert delivery and existing telemetry-first handling for ambiguous envelopes pending evidence. Keep PSID out of interpretation. Do not transform exact Board IDs.
- Order by deviceTime within source and Metric. Reject missing or invalid UT64 for plotting without fabricating a time. Preserve ts independently when supplied. Ignore identical duplicates. Count conflicts and late arrivals separately. Keep current monotone admission until Q13 clarifies corrections, ties and reset evidence. A clock jump alone cannot authorize erasing the old stream or treating a new insertion as the same source.

### 2. Admit immediately, project by demand

Retain only the selected display window, pruning when it shrinks. On growth or activation request uncovered ranges through existing APIs. Append each required observation once with shared immutable Message provenance. Membership in the replay window is independent of projection. No unpublished batch owns the only copy of a reading. Update the last valid optical value for each finite channel on arrival, even if its plot is hidden. This is retention work required by cyclic acquisition.

Each mounted consumer declares the Board, mode, interval, metrics, fields and output it needs. Combine overlapping requests and expand verified dependencies transitively. Latest only, statistics and plotted Series have different costs. A hidden plot has no subscription. Keep an input active for another visible consumer, a formula, a status indicator or an authorized device workflow. See the [demand table](data-ownership.md).

Request only missing history coverage for those dependencies after verifying first-view and switching behavior. Preserve existing wire fields, ranges, limits and supported variant lists until Q01/Q13/Q25 permit narrowing. Cache reusable per-metric results only when equivalence across request sets is established. Deselecting a plot releases its work. Display demand never changes connectivity discovery or the single live source.

### 3. Keep observed and queried intervals distinct

The [GET contract](../design/api-review.md#history-and-files) supports selectors, range and limit. A result key routes its own rows even when rows contain multiple measurements. A limit does not specify resolution. Preserve the requested range, returned device times, known completeness and any verified aggregation semantics. Label unknown resolution explicitly.

1. Capture the Board, source generation, query range and request identity when starting backfill. Continue ingesting live data. Ignore canceled and superseded responses. Validate and order per metric once.
2. For proven raw-equivalent rows with a verified identity key, deduplicate exact repeats and prefer observed live input on an approved tie. Never collapse distinct sources, wavelengths or conflicting equal-time values by timestamp alone. Treat D21 precedence as provisional.
3. For reduced results, combine only disjoint, compatible support intervals. Never split an aggregate at the seam, merge two averages by timestamp, or infer support from point spacing. Where support is unknown, propose separate historical and live segments with a visible uncertain boundary, no connecting stroke or combined statistic. Prefer observed evidence for the overlapping display region. Leave missing support unresolved. Confirm presentation with the owner.
4. On preference change prepare the **whole interval** for one new revision, including the oldest visible portion and any required predecessor context. Recompute from eligible local originals. Obtain a verified equivalent server result for historical parts if possible. Otherwise keep the previous coherent result identified as such and report the unavailable recalculation. Never silently apply only to future points. This fallback needs approval and does not fulfill exact recomputation for opaque history.

### 4. Define the mathematics before optimizing

- Use the approved [metric dictionary](../averaging-defaults.json) for allowable fields. Separate raw mode, numerical averaging and display selection. Keep incoming PRS_MEAN and FLW_MEAN as supplied primary values, preserving originals, compensation and indicators. A mean of reported values has different semantics from the underlying raw measurement mean.
- For an approved arithmetic mean of equally weighted valid observations, compute sum/count over the defined bucket. Count zero gives missing. Honor field-specific incomplete-input policy. For example, means 10 and 20 from 1 and 9 valid inputs yield 19, not 15, only if populations are disjoint and compatible. A partially overlapping bucket cannot be corrected by counts alone. Time weighting requires durations and an approved sampling model. Do not combine opaque history means. Preserve original clocks and expose the representative observation and support separately.
- Propose stable device-time buckets for aggregatable metrics, with an explicit origin, width and edge policy. Preserve approved defaults until golden cases settle alignment, partial buckets and weighting. Use the newest contributing measurement time for a provisional tail if approved. Include that tail at the next publication deadline even during silence. Updating the same bucket replaces its provisional result. A UI timer never creates a measurement.
- Recompute changed buckets and the affected visible edges. Reuse only complete unchanged buckets. Expiry removes values from visible statistics before drawing. A period, averaging or formula change can require replay. Slice large work into cancellable tasks, capture an input watermark, apply intervening observations once and atomically switch revisions. Bound catch-up by the same replay window. Restart if required inputs expired.
- Keep [SoftParams](../design/soft-parameters.md) dormant until approved. Bind explicit source, unit, time alignment, age and missingness per input. Reject cycles, invalid domains and unbounded expressions. Apply formulas before or after averaging only as specified. No arbitrary execution, implicit cross-board subscription or customer math based on brand.
- Convert only demanded outputs. Reuse base-unit samples, buckets, time indexes and unrelated series on unit edits. Monotone affine conversions can transform extrema directly. Apply temperature offsets to absolute values only. Preserve manual bounds in their intended unit. Reformat labels and ticks at the last boundary using [view-specific precision](../design/units.md). Keep threshold values independent pending Q22.

### 5. Render faithful, bounded views

For a positive interval [a,b], x = width × (deviceTime − a)/(b − a). Clip by the requested window or zoom. Five minutes of a 30-minute range consume one sixth even when only one segment exists. Empty and singleton views keep the same domain. Guard invalid ranges. Q27 requires a moving live right edge with blank space through silence. Proposed anchor pending Q13 approval — at the first valid UT64 for a source record local monotonic arrival time. Advance that edge by monotonic elapsed time, reanchor on a newer measurement ahead of it and never rewind for late arrivals. Clear on source change. Verify skew, sleep and reset rules before adoption. Never silently advance UT64 using receipt time. Markers keep their own event times.

Build finite runs from explicit missing samples and approved metric-specific silence thresholds. Compute extrema, statistics and hit targets over valid in-domain numerical observations before visual thinning. Keep absolute zero. Use manual limits when enabled. Otherwise apply validated margins and minimum spans, expand immediately and contract within a bounded delay. Reset retained bounds on source, unit, interval, trace or policy changes. Q21 controls details.

Aim for about 1000 points per metric. Propose allocating each metric budget across its temporal bins, preserving first, last and ordered extrema within each run. Keep real timestamps. Allow exceptions for gaps and isolated extrema. Recompute detail on zoom from retained evidence. Never use this display subset for numerical results. Preserve TEMP bucket-tail behavior separately. Bridges are a separate overlay for approved short gaps, configurable independently for live and history. Neither carried values nor held optical values become observations. Show held values with their actual time and age, without changing a chart's domain.

### 6. Publish on a schedule independent of acquisition

Use one cancellable publication deadline per active session, initially trial 100 ms for changed visible telemetry. Mark only affected requests dirty. Use the next browser frame for drawing. Include expiry and age transitions without waiting for another packet. Immediate selection, command revocation, connection state and alerts bypass plot scheduling. Pause unused graphics when the document is hidden, retain bounded ingress and reconcile deadlines on visibility restoration. Browser suspension precludes wall-time guarantees.

React reads stable per-request snapshots through useSyncExternalStore. Notify only changed subscribers, share unchanged references and release on unmount. React owns interaction state. Chart adapters own paths, ticks, focus and accessibility. No renderer owns samples, gap policy, calculations or cache lifetime. Test keyed subscriptions and actual browser cost before considering a renderer change.
