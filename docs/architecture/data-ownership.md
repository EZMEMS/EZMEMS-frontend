# Data ownership and lifetimes

Lifetimes for [approved option A](recommended-design.md) with detailed mechanisms proposed for review. A session owns transport and one selected live source. A view owns demand. The backend remains the durable record. No new browser database, cross-user cache or global telemetry context is required.

See [A2 implemented lifetimes](a2-retention.md) for queue indices, timing exceptions, operational safeguards and remaining differences. Byte budgets and cache policies below are still proposals.

## What coexists

| Information | Owner and representation | Lifetime and release |
|---|---|---|
| Build profile | Build-selected config, capabilities, brand, unit tables and approved policies | Immutable for build. Controller and insertion remain runtime inputs. |
| User choices | Settings store, validated sparse overrides, existing storage keys and alias reads | Persist approved preferences only. Keep session, device data and credentials out of preferences. |
| Place tree and membership | Directory owns flat Places and Station assignments. UI builds PlaceNodes. | Replace on successful authorized reload. Preserve last valid selection through transient failure. Q18 handles orphan and root policy. |
| Connectivity | Session owns current snapshot by exact Board ID, last relevant report and expiry | Independent of chart life. Replace valid snapshots, expire freshness on time and wake. Bound old discoveries separately from durable directory membership. Q15 governs removal. |
| Live evidence | Selected source owns one Message per received frame shared by its Samples. Metric indexes refer to the same evidence. Keep original times, presence and diagnostics. | Keep the selected period only. Prune on shrink and request missing ranges on growth or activation. Bound by time and size. Clear on source replacement, deselect or session disposal. No per-mean contributor arrays required. |
| Optical hold | Latest valid observation per source, Metric and channel, plus age and state | Keep independently of plot and missing newer channels. Expire independently after a configurable 180 seconds (Q20) or source change. A held value may predate the visible window. |
| Historical evidence | Session-scoped request cache stores ordered, unconverted result rows, query coverage and resolution | Active views pin their result while needed. Expire reusable entries independently. Release pins on view exit. Invalidate on session or relevant data changes. |
| Numerical results | One demand owner per equivalent calculation. Base-unit aggregates, support and representative time, optional visible statistics | Retain while subscribed. Release superseded revisions immediately after coherent replacement. Keep only needed edge evidence for incremental updates. |
| Chart display | View owns immutable Series, domain and separate overlay instructions. Adapter owns geometry | Rebuild affected displays on demand. Discard when hidden, replaced or unmounted. No graph references back to retained windows. |
| Alerts, commands and files | Independent alert events, command cancellation handles and server blobs | Expire highlights, preserve approved snooze semantics, cancel pending actions on eligibility loss. Release file handles and object URLs after use under Q09. |

### Bound the long-lived owners

Use per-metric chronological blocks with a head index or equivalent simple queues. Append and trim touched streams. Schedule one coarse cleanup pass for inactive streams and stale cache entries, with a wake check after suspension. Drop whole expired blocks and clear expired references at the boundary. Apply exact visible cutoff at read time regardless of cleanup lag. This avoids a full-stream scan on every individual update.

Derive time retention from the accepted device timeline with a separate elapsed-time safeguard for stalled clocks. A finite entry and byte budget also bounds malformed or unexpectedly wide traffic. Size the budget against [stress estimates](performance-targets.md). Do not silently discard required input on overflow. Evict unpinned derived data first, flag lost coverage if authoritative replay inputs must be shed, and require verified retrieval before exact recomputation. Never synthesize missing samples. Long history requests remain unrestricted in duration. Returned size and active memory require separate guards.

For history, key by authorization scope, exact Board, bounds, requested metric set, limit, props and result semantics. Include server rule/version only if a contract supplies one. Share identical in-flight reads, cancel on last release, and reject late completions by revision. Reuse subsets only under proven equivalent coverage. Distinguish confirmed empty from absent, malformed or canceled data. Start evaluation with eight reusable entries, 30 s freshness and a byte cap, all provisional. Expired entries must lose cache ownership without another request. An active snapshot can remain identified as stale. A unit change leaves unconverted cache entries reusable.

## Who needs processing

| Active consumer | Minimum inputs | Work that can wait |
|---|---|---|
| Station tree and controls | Membership, status, insertion, capabilities and permission | All chart projection. |
| Compact readings | Latest valid or explicitly missing reading, associated statistics and indicators | History vectors and SVG. Latest missing may not silently become a previous scalar. |
| Grid | Visible traces, latest values, TEMP buckets, indicators, event highlights | Unrelated fields, full detail tooltips and hidden trace paths. |
| Single, list or grouped chart | Enabled traces and required auxiliary fields, zoom range, overlay times | Unselected axes and full cross-metric joins. Resolve hover by source time. |
| Spectrum | Selected spectrum and approved UV inputs, per-channel age and history where requested | Other wavelength timelines. Q01 controls participation. |
| SoftParams, statistics, orientation and priming | Only explicitly required inputs, even when the corresponding chart is hidden | Formatting source charts. Keep active command checks outside the display schedule. |
| Alerts, recordings and exports | Event identity/values, metadata and server files | No plot replay for server notifications, duration badges or downloads. |

## Transitions and recovery

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Live: select Board
    Ready --> History: select offline range
    Live --> History: request range
    History --> Live: return and reconcile
    Live --> Interrupted: live socket lost
    Interrupted --> History: query available history
    Interrupted --> Live: restore selection and reconcile
    Live --> Ready: deselect
    History --> Ready: deselect
    Interrupted --> Ready: deselect
    Ready --> [*]: dispose
```

- The diagram describes the selected view. Status and live channel lifecycles are independent. Any state can be disposed. During history, propose continuing bounded capture for the same selected source if already subscribed, with no live chart work. This costs memory and admission CPU but preserves later replay. A history-only user needs no new subscription for the query.
- On socket loss keep committed evidence, pending tail, selected range and controls for historical access. Cancel unsafe commands and restore handlers, polls and only the current selection after retry. Reconcile missing coverage via GET where possible. Distinguish missing support from a proven empty interval. Reconnect never replays commands.
- Board change or confirmed Sensor replacement closes the old source generation. Invalidate its work, provisional tail, held channels and domains. Board-keyed historical records remain attributable only to the source evidence actually supplied. Reject old callbacks and responses even on A → B → A. Local generations cannot identify delayed same-ID frames on a shared socket. Verify the subscription boundary or replace the channel when required.
- Reload loses volatile evidence. Restore only approved saved preferences, initialize a new session and query again. No implied exact raw recovery. Dispose requests, subscriptions, worker if ever adopted, listeners, timers and cache ownership on session exit.
