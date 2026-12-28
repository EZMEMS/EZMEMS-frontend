# Phase 7.8 • Requirements for reconstruction

**Updated for A0, 2026-12-27.** Start with [owner decisions](../decisions.md), the [glossary](../design/domain-glossary.md), [contracts](../design/api-review.md) and [operating envelope](../design/system-configuration.md). This document states the problem. The [alternatives](alternatives.md), [recommendation](recommended-design.md), [ownership](data-ownership.md), [interfaces](module-structure.md), [performance gates](performance-targets.md) and [sequence](reconstruction-plan.md) use approved Alternative A with implementation details subject to review. The [earlier architecture record](../architecture.md) remains implementation evidence.

## What the product must do

| ID | User or system need | Information and minimum work implied |
|---|---|---|
| R1 | Browse Stations by Place, even offline | Assemble the actual root and descendants from flat assetHierarchy, parentPlaceId with legacy fallback only on absence. Join getMyBoards separately. Keep unassigned last. Combine with complete connectivity snapshots. Freshness, physical Sensor insertion and permission are independent. |
| R2 | Monitor one selected Board | Authenticate the session, restore two independent sockets, interpret each Message once, route actual metric names, retain original measurements, diagnostics and both clocks. Board and Sensor can have different lifetimes. No schema inference. |
| R3 | Show a live interval and change views | Retain enough input for the selected time span, recent optical channels and subsequent recalculation. A quiet final Sample must reach its active consumer without another arrival. Loss of transport must leave historical access intact. |
| R4 | Explore history, change averaging and return live | Request existing server results by board, range, metric and limit. Track what each result represents. Recalculate retained live data across the complete displayed interval when preferences change. Never present mixed rules as one result. Independent backfill and socket arrivals can overlap. |
| R5 | Read values, statistics and charts accurately | Use UT64 coordinates throughout a selected time domain. Apply defined metric formulas, units and precision. Preserve missingness and real zeros. Separate real observations from visual bridges, including in scales, exports, alerts and derived measurements. |
| R6 | Preserve optical and controller behavior | Support cyclic acquisition without losing quiet channels. Retained values must carry original time and distinguishable age. Keep controller decisions at runtime, variant-capable code at build time. Preserve NTU/ABS differences. |
| R7 | Sustain interactive operation | One user, Chrome on Windows 11, low-power i5, at least 16 GB shared with ClickHouse and other containers. Typically 1–2 connected Boards, design for 10 plus offline records. Avoid state growth with session age. No hardware throttling. |
| R8 | Preserve supporting workflows | Keep hash navigation, visible labels, controls, themes, branding, recordings, markers, alerts and management contracts. Commands must be guarded and canceled on loss of eligibility. No dependence on browser chart resolution for downloads. |

The live envelope is 64 **messages** per second with potentially several metrics per message, roughly 100 ms fast readings and multi-second slow readings. Default 30 s, maximum 1800 s. Around 1000 displayed points per metric is a quality target. Historical duration is unrestricted and responses may reach roughly 2000 points. Count points per trace and per chart separately.

## Derivation before technology choice

1. **At ingress** distinguish telemetry, connectivity, alert events and query results. Validate identity, time and presence before arithmetic. One Message can supply several Samples. An alert needs its own payload even if its chart is absent. Original server and device times cannot be reconstructed from averages.
2. **Before discarding** decide whether remaining consumers need numerical evidence or only a picture. A single latest value suffices for a readout. A visible interval needs ordered observations, valid bounds and the data underlying a changed averaging rule. A plot alone cannot reconstruct lost extrema, counts or timing.
3. **When demanded** evaluate the active measurements and their dependencies in the correct units and order. A mean needs a defined population and weights. A nonlinear formula normally cannot move across averaging. A conversion or locale change need not reread the server. A chart can use fewer points than a statistic.
4. **On interruption** preserve the user's selection, dates, relevant settings and attributable evidence where possible. Prevent stale callbacks from mutating a new source. The backend owns durable originals, historical downsampling, averaging and normalization. The browser owns live presentation and display. Continuous browser access to every raw sample is optional.
5. **When evidence runs out** expose incomplete coverage. A missing packet, a server-reduced interval and an explicit null are different facts. The confirmed GET contract conveys no guaranteed raw replay, bucket boundaries, counts or arbitrary averaging selector. Q13 and Q25 determine which changes are mathematically supportable after a gap.

## Decision register for review

**Approved A0 amendment to Alternative A.** Retain live observations for the current selected period (30, 60, 300, 600, 1200 or 1800 seconds). Release excess input on shrink. On expansion or metric activation request missing coverage through existing APIs. Bound independent spectrum state, active calculation inputs and operational state separately. Avoid unused projections and unrelated hidden metric work. See [remaining questions](../pending-questions.md).

| ID | Owner decision | Remaining detail |
|---|---|---|
| Q18 | Keep the last valid hierarchy on invalid refresh. Put unassigned stations last. Block ambiguous writes. | Membership aliases and root write encoding. |
| Q19 | Configure live and history separately by period, with metric overrides as needed. Support solid, dashed or empty gaps, detection time and maximum bridge duration. Missing never becomes zero. | Thresholds and bridge geometry. |
| Q20 | Hold each wavelength independently for a configurable 180 s initially. Keep original observation times and blank expired values. | Age clock and stale indication. |
| Q21 | Expand automatic bounds immediately, delay contraction, reset on period or source change and preserve manual scaling. | Delay, trace membership and minimum spans. |
| Q22 | Defer alert unit corrections. | Backend evidence for EC and flow. |
| Q23 | Defer labels, markers and Board alerts to their respective phases. | Loading and endpoint dispositions. |
| Q24 | Plan for SoftParams dependencies. Defer the formula engine. | Input definitions and alignment. |
| Q25 | Backend owns historical reduction, averaging and normalization. Frontend owns unit conversion, formatting and averaging retained live measurements throughout the displayed interval. Keep raw observations distinct from aggregates. Never reconstruct originals from opaque results. | Verify GET coverage, boundaries and resolution. Signal incomplete coverage where necessary. |
| Q26 | Target approximately 1000 displayed points per Metric. | Preserve extrema and gap boundaries. |
| Q27 | D41 resolves the live timeline. Continuous uses PC epoch minus the configured delay (default 3000 ms), even during silence. Freeze follows the latest valid device measurement. Retain newer readings until due. | D43 confirms UT64 historical filtering. Exact endpoint inclusion remains Q13. |

Q14 still governs session invalidation and Q05/Q15 govern sensor and command eligibility. Existing feature questions remain open.
