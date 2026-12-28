# Phase 7.5 · Telemetry data flow

**320 identified transformation stages across 134 repository-relative source locations**. The reference accounts for 200 stages in 102 files and Phase 7 for 120 in 32. One stage describes one meaningful operation or closely coupled group of operations. The totals include setup, conditional, adapter and diagnostic work. They are neither runtime call counts nor a measure of savings. The two implementations have different feature coverage.

| Source snapshot | Independent map | Scope |
|---|---|---|
| EZMEMS-mgmt-FE-reference · rewrite-reference · `074105bd0a1c98f140e4fec5f3e2ef138e671e4c` | [Reference pipeline and diagram](legacy-pipeline.md) | On-premises paths including downstream charts, related controls, diagnostics and exports |
| EZMEMS-frontend · phase7 · `e98589406df83b6e3bea253124199413c5d7a709` | [Destination pipeline and diagram](current-pipeline.md) | Through M16, including data selection for unfinished views |

## How to use this audit

- Look up an L or D identifier in the [source inventory](transformation-inventory.md) for the path, inclusive lines, call site, data shape, trigger, consumer, memory effects, cost and primary classification. Ranges use the prefix of the first ID. Numbering follows the inventory, not execution order.
- Follow [seven worked traces](measurement-traces.md) for reduced examples of fan-out, clocks, missing fields and history overlap. [Ownership](memory-ownership.md) distinguishes persisted data, owner lifetimes and shared references.
- Follow [React and rendering](render-pipeline.md) from publication to SVG and the limits of the existing measurements. The [cost model](complexity-model.md) expresses frequency and allocation in terms of workload. [Debt evidence](technical-debt.md) separates compatibility and suspected duplication from known requirements. [Profiling requirements](profiling-requirements.md) lists what source alone cannot settle.

## What recurs

Every accepted live frame can yield several property observations. Device-time span, independent per stream, decides which pending batches release. The most frequent work at sustained input is parsing, routing, time validation and pending insertion. Frequency of projection, publication and drawing depends on batch completion, subscribers and user activity. Pointer interaction or separate timers can dominate during idle acquisition.

A single released property can touch every retained property. L043 filters all formatted points. D065 normally checks stream boundaries, with additional eviction, pending cleanup and occasional compaction. A later D076 read can copy all Point references for an invalidated stream. Grid plot reconstruction still scales with the affected series. In the reference, list joins, spectrum indexing and board reconciliation can multiply work independently of the number of visible lines.

A legacy flushed scalar has two main forms or three with a list join. A destination live scalar has three main forms, wire, Sample and Point. Including Display gives four and counting the mean dictionary gives five for a mean. Contributors share objects. Static and channel counts differ. These are logical representations under the [counting convention](memory-ownership.md#counting-representations-for-one-observation).

## Comparison after independent tracing

Removed means the operation is absent from a corresponding migrated path. Awaiting means the reference consumer is outside implemented scope. These labels do not adjudicate parity or justify deletion.

| Finding | Reference | Phase 7 |
|---|---|---|
| Retained | L029–033, L054–063 route by live names and history keys, order by UT64, batch on elapsed device time, prefer existing data at overlap | D059–071, D085–087 retain those basic choices. PSID has no role in routing. |
| Retained | L039, L046–052, L062–064 use spectrum retention floors, unit projection, separate original and mean fields, whole-history gap marking and reformatting | D065, D074, D078–084 preserve these operations, with differences in field and gap handling. |
| Retained | L079–089, L144–146, L166–168 reduce TEMP to bucket tails, format tile readings, track temporary alerts and request server files | D049, D106–109, D115–117 preserve these responsibilities independently of full charts. |
| Removed | L014–019 repeatedly normalize IDs, combine connectivity clocks and repeat directory scans per outer key | D042–058 use exact identities and receipt-based freshness. No matching repeated outer pass. |
| Removed | L030, L040, L043–045 spread the full envelope per name, average unrelated numeric fields and filter all formatted arrays on flush | D059, D024, D062–068 share the wire, restrict mean fields and trim chronological windows. |
| Changed | L034–045 retain the derived row and raw watermark, publish by property | D066–076 retain original contributors and a newest-timestamp display representation, publish at the frame boundary. |
| Changed | L054–077 split global and tab history, reprocess cached dictionaries, allow live work during local static display | D072–075, D088–098 reset streams on mode change, gate live admission and separate rolling merge from leased static reads. |
| Changed | L083–089 bind chart-library inputs and effect-driven TEMP state | D101–114 pass stable vectors or tails to memoized items, compute local SVG geometry for grid scalars. |
| New | L028 has partial recovery | D026–041 add channel generation checks, reconnect supervision, resubscription, eligibility and cancellation checks. |
| New | L031–040 use shared period policy | D020–024, D066–071 add compiled property preferences, latched rules, contributor ownership and explicit pending/history reconciliation. |
| New | L073–076 use one tab download object | D076, D088–096 add lazy point vectors, coverage checks, shared pending requests, expiry, eviction and weak identity projection. |
| Awaiting | L090–143 include single, list, grouped optics, interactive spectra and markers | D092–098 select and prepare data. D108 exposes channel counts. Full chart and interaction consumers are absent. |
| Awaiting or separate scope | L144–184, L193–199 include threshold management, recording workflows, scheduled backup, device models and diagnostics | D049, D115–117 provide partial event and file boundaries. Presence of an adapter does not establish a mounted workflow. |

## Evidence boundary

**Source facts** describe reachable code, conditional branches and identifiable call sites. Registry and wire semantics follow [domain knowledge](../domain-knowledge.md), [telemetry audit](../telemetry-audit.md) and [decisions](../decisions.md). **Estimates** include complexity, example arithmetic and conditional multiplicities. **Unknowns** include real traffic distributions, end-to-end latency, allocation bytes, server filtering and library-private work. Existing destination test evidence is identified separately. No new runtime experiment, installation, reference execution, live call or hardware interaction was performed.

The [open questions](../pending-questions.md) most relevant to interpretation are Q01 and Q04 for optical channels and offsets, Q05/Q15 for controller reports and eligibility, Q09/Q13 for exports, range clocks, resets and alignment, Q11 for compatibility fields, Q14 for recovery, and Q16/Q17 for saved mode, scale and tile behavior. The observed calculations alone cannot resolve intended behavior. This checkpoint proposes no architecture or implementation change.
