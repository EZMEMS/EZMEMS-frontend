# Operating envelope and configuration

## Owner baseline

Single-user on-premises, Windows 11 Pro or IoT, Chrome, low-power Intel i5 NUC or panel PC with at least 16 GB RAM shared with resource-intensive containers including ClickHouse. Design for indefinite continuous uptime, typically 1–2 connected boards, up to 10 connected boards, one active telemetry board. A complete snapshot may also contain offline boards.

Metrics arrive at different rates, fast around every 100 ms and slow every few seconds. Upper design rate **64 incoming messages/s**, independent of metric count per message. Live window 30 s default, 30 min maximum, approximately 1000 displayed points per metric. History typically around 1000 points, possibly around 2000. Duration currently unrestricted. Preserve display quality and measurement reliability. The hardware team can separately adjust transmission frequency. No frontend throttling of hardware.

## Ownership and overlap

| Operation | Owner and evidence | Design consequence |
|---|---|---|
| Storage and historical retrieval | Backend stores originals for queries and downloads. [API parameters](api-review.md) include limit, range and metric selectors. No proof of raw resolution for every query. | Immediate arbitrary raw access in browser memory is unnecessary. Retain or retrieve sufficient inputs for every active consumer and recomputation. Check resolution and clock before replacing retained contributors with a requery. |
| Historical downsampling | Backend reduces point count. R TemperatureTile and D TilePlot additionally select last TEMP per epoch bucket even on historical tiles. R list joins and carries values. | Display selection can hide extrema. Distinguish from a second numerical mean. Compare occupied buckets with full visible series before using reduced data for statistics or bounds. |
| Historical averaging | Backend responsibility. R processEntireSensorData and D historyStreams/formatHistory sort, deduplicate or project results without an explicit requested averaging formula. PRS_MEAN and FLW_MEAN are supplied fields. | Do not average backend means again by default. Changing averaging preferences must recalculate **the entire displayed interval**, including backfill. Q25 covers source resolution and capability. |
| Historical normalization | Backend responsibility. Client validation, ordering, list alignment, normalizeLatest template filling and gap overlays are presentation or adaptation. No verified second physical normalization formula or API switch. | Confirm actual response semantics before simplifying. Never infer interpolation from a limit. |
| Live presentation | Frontend. R telemetryBuffer and averageTelemetryRows can average all numeric fields. D averaging.ts and telemetryState.ts latch per-metric rules, store contributors and project named means on release. | D still eagerly formats accepted hidden streams. Storage changes affect subsequent batches. Reformatting existing display values does not repartition contributors. Full-window recalculation and demand-based projection remain work. |
| Units, precision and charts | Frontend owns conversion, formatting and rendering. [Units](units.md), [gaps](gap-handling.md), [bounds](autoscaling.md) | Do not round intermediate values. Maintain original times and reliable extrema. Changing units should not require a history fetch when compatible data exists. |

Visibility means consumer demand. Account for primary and auxiliary traces, grid statistics, latest readings and indicators, list legend and tooltip values, UV alongside ABS, selected wavelength, zoom/ruler, TEMP buckets, ACC orientation, priming readings and future SoftParams inputs. Server alerts carry their own values. D grid highlights require event identity even without a plotted series. No evidence of client-side server threshold evaluation. Recording status, markers and server file exports have separate inputs. Preserve ingestion needed for a newly visible window without requiring display work for every hidden metric.

## Configuration inventory

Build-time system defaults only, validated in typed configuration. Values marked observed are evidence for comparison, pending authorization to change. Prefer a small set of related policies over per-literal switches.

| Scope | Current source and values | Direction |
|---|---|---|
| System, transport | D config/index.ts pollingMs 5000, utils/connectivity.ts freshnessMs 120000 | Owner requires configurable **10000 ms** connectivity poll and **120000 ms** offline threshold. Keep seven-day discovery filter separate pending Q15. |
| System, recovery | svc/socketChannel.ts retry 1 s doubling to 30 s, subtract up to 20% jitter, stable 30 s, deadline 15 s | Keep one retry policy per transport lifecycle. Q14 for denial/session protocol. |
| System, history | Query limit 1000, download limit 500000, no duration cap. D svc/chartHistory.ts 8 completed entries, 30000 ms reuse, pending sharing. | Separate server request size, view target and export limit. Optional future configurable duration limit disabled by default. Evaluate cache bounds by retained bytes, stale hits and cancellation before changing. |
| System, live | [Dictionary](../averaging-defaults.json) defaults buffer 100 ms, target 1000, mean if period/target exceeds buffer. Arrival-triggered flush, no quiet timer. TEMP 32 buckets. | Keep aggregation, publication and chart refresh independent. Evaluate bounded refresh cadence, background/wake behavior and late tails against profiling. No assumed frame rate. |
| System, retention | Board-wide advancing device time, ordinary floor 0, ABS/T90/UV 180000 ms minimum. | Separate replay inputs, visible interval and last-valid age. Q20/Q25. Bound long-session caches including board reports and previously listed IDs. |
| System, display | Observed history placeholders 90000 ms, spectrum bridges 180000 ms. Unit margins and steps vary. Alert highlight 15000 ms. | Independent live/history style, detection by metric and maximum bridge, scale padding, minimum span, expansion and contraction policy. Q19/Q21. |
| Build variant | APP_VARIANT omitted for NTU, Absorbance for ABS. Graphs, capabilities and primary flow field from selected modules. | Keep NTU-only commands and timers out of ABS. Controller remains runtime. Preserve [build profiles](../build-variants.md). |
| Customer | Build-selected branding, deployment addresses, any future reviewed formula definitions | Keep independent of product and hardware. No runtime configuration service. Q24. |
| User | INIT_PERIOD 30/60/300/600/1200/1800 s, dates and mode, units, manual ranges, legend, theme, backup and [sparse overrides](../architecture.md#browser-storage) | Persist preferences separately. Existing averaging key also accepts gap/retention overrides. Define precedence before adding system limits. No override of transport or hardware constraints. |
| Hardware and protocol | BOARD_ID, insertion/status fields, optical wavelengths, metric identifiers, timestamp units, cyclic acquisition and controller masks | Validate against contracts and actual reports. Keep immutable mappings distinct from user tuning. Q05. |

## Readiness for a later profiling assignment

Use [Phase 7.5 profiling requirements](../performance/profiling-requirements.md) and [memory ownership](../performance/memory-ownership.md) directly. At 64 messages/s, 30 s and 1800 s span 1920 and 115200 messages before fan-out. These counts are workload bounds at sustained rate, not points, bytes or a throughput result.

Ready to baseline the existing destination with sanitized replay once authorized. Include typical and maximum connected boards plus offline entries, mixed rates and sparse cycles, 1000/2000 history inputs, long idle/wake, reconnect and repeated window changes. Separate current 5 s ID requests from intended 10 s snapshots in results. Compare measurement counts, missingness, times, display fidelity and interaction latency alongside CPU, frame times and post-GC memory. M17–M20 consumers have no destination runtime baseline. Defer optimization choices pending measurements and Q13/Q19–Q22/Q25.
