# Phase 7.8 • Requirements for reconstruction

**Review draft, 2026-12-27.** Start with [owner decisions](../decisions.md), the [glossary](../design/domain-glossary.md), [contracts](../design/api-review.md) and [operating envelope](../design/system-configuration.md). This document states the problem. The [alternatives](alternatives.md), [recommendation](recommended-design.md), [ownership](data-ownership.md), [interfaces](module-structure.md), [performance gates](performance-targets.md) and [sequence](reconstruction-plan.md) are proposals for owner review. The [earlier architecture record](../architecture.md) remains implementation evidence.

## What the product must do

| ID | User or system need | Information and minimum work implied |
|---|---|---|
| R1 | Browse Stations by Place, even offline | Assemble the actual root and descendants from flat assetHierarchy, parentPlaceId with legacy fallback only on absence. Join getMyBoards separately. Keep unassigned last. Combine with complete connectivity snapshots. Freshness, physical Sensor insertion and permission are independent. |
| R2 | Monitor one selected Board | Authenticate the session, restore two independent sockets, interpret each Message once, route actual metric names, retain original measurements, diagnostics and both clocks. Board and Sensor can have different lifetimes. No schema inference. |
| R3 | Show a live interval and change views | Retain enough input for the selected time span, recent optical channels and subsequent recalculation. A quiet final Sample must reach its active consumer without another arrival. Loss of transport must leave historical access intact. |
| R4 | Explore history, change averaging and return live | Request existing server results by board, range, metric and limit. Track what each result represents. Recalculate the complete displayed interval when preferences change. Never present mixed rules as one result. Independent backfill and socket arrivals can overlap. |
| R5 | Read values, statistics and charts accurately | Use UT64 coordinates throughout a selected time domain. Apply defined metric formulas, units and precision. Preserve missingness and real zeros. Separate real observations from visual bridges, including in scales, exports, alerts and derived measurements. |
| R6 | Preserve optical and controller behavior | Support cyclic acquisition without losing quiet channels. Retained values must carry original time and distinguishable age. Keep controller decisions at runtime, variant-capable code at build time. Preserve NTU/ABS differences. |
| R7 | Sustain interactive operation | One user, Chrome on Windows 11, low-power i5, at least 16 GB shared with ClickHouse and other containers. Typically 1–2 connected Boards, design for 10 plus offline records. Avoid state growth with session age. No hardware throttling. |
| R8 | Preserve supporting workflows | Keep hash navigation, visible labels, controls, themes, branding, recordings, markers, alerts and management contracts. Commands must be guarded and canceled on loss of eligibility. No dependence on browser chart resolution for downloads. |

The live envelope is 64 **messages** per second with potentially several metrics per message, roughly 100 ms fast readings and multi-second slow readings. Default 30 s, maximum 1800 s. Around 1000 displayed points per chart is a quality target. Historical duration is unrestricted and responses may reach roughly 2000 points. Count points per trace and per chart separately.

## Derivation before technology choice

1. **At ingress** distinguish telemetry, connectivity, alert events and query results. Validate identity, time and presence before arithmetic. One Message can supply several Samples. An alert needs its own payload even if its chart is absent. Original server and device times cannot be reconstructed from averages.
2. **Before discarding** decide whether remaining consumers need numerical evidence or only a picture. A single latest value suffices for a readout. A visible interval needs ordered observations, valid bounds and the data underlying a changed averaging rule. A plot alone cannot reconstruct lost extrema, counts or timing.
3. **When demanded** evaluate the active measurements and their dependencies in the correct units and order. A mean needs a defined population and weights. A nonlinear formula normally cannot move across averaging. A conversion or locale change need not reread the server. A chart can use fewer points than a statistic.
4. **On interruption** preserve the user's selection, dates, relevant settings and attributable evidence where possible. Prevent stale callbacks from mutating a new source. The backend owns durable originals, historical downsampling, averaging and normalization. The browser owns live presentation and display. Continuous browser access to every raw sample is optional.
5. **When evidence runs out** expose incomplete coverage. A missing packet, a server-reduced interval and an explicit null are different facts. The confirmed GET contract conveys no guaranteed raw replay, bucket boundaries, counts or arbitrary averaging selector. Q13 and Q25 determine which changes are mathematically supportable after a gap.

## Decision register for review

[Existing options and answer formats](../design/owner-decisions.md) remain open. D30–D37 settle the requirements above. Design choices in these seven documents are provisional.

| Questions | Material effect | Review needed |
|---|---|---|
| Q18 | Place and membership adapters | Validate aliases, root writes and malformed-tree handling. No change to discovery protocol. |
| Q19–Q21 | Rendering policy and lifecycle | Decide gap detection and styles by mode, hold granularity/expiry clock, stale presentation, scale participants and contraction. Preserve provenance regardless of policy. |
| Q22–Q23 | Threshold correctness and loading boundaries | Confirm event and save units for EC/flow, then decide timing and disposition for labels, markers and Board alerts in their phases. |
| Q24 | Calculation location and input availability | Confirm definitions, units, timing and persistence. Multi-board live SoftParams require an alternative source or a changed contract. |
| **Q25** | **Architecture feasibility** | Confirm raw vs reduced results, support for recalculation, overlap and acceptable behavior when inputs cannot be recovered. No local design can reconstruct missing originals from an opaque mean. |
| **Q26–Q27** | **Unknown** | Referenced by the assignment but absent from the checkpoint's [question register](../pending-questions.md) and decision options. Reserve these IDs and request the original wording and status. No assumed meaning or approval. |

Also resolve Q13 on clock resets, query bounds, live right edge and alignment, Q14 on session invalidation and Q05/Q15 on sensor and command eligibility before committing to recovery semantics. Q01, Q04, Q11, Q16 and Q17 constrain specific views and adapters. Preserve the other pending feature questions. Build settings can express approved policies but cannot supply missing contract evidence.
