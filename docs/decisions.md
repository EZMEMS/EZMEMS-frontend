# Decision record

## Phase 19 client recovery safeguards

Implementation choices pending field evidence. D23, D33, D41 and D63 still apply. Startup attempts time out after 15 seconds. Explicit retry requests only the failed resources. A socket denial stays terminal. A polling gap of at least two intervals and one offline window in either direction triggers reconnection of open transports with the existing UUID. A connectivity receipt at least one offline window ahead of the PC is unsafe for command eligibility. Check synchronized site clocks before diagnosing disconnection. Keep both original timestamps. No automatic session renewal or write replay.

An explicit envelope error overrides its payload. Alarm saves need true, success true or ok true without a failure flag. Otherwise verify against the server before retrying. Empty object responses remain supported for metadata writes followed by refresh and Place writes followed by verification. Confirm actual acknowledgements under B07–B09 and Q31.

## Phase 14 • Owner decisions • 2026-12-30

- D72 M29. Both variants receive backend-triggered events for all Boards. Board thresholds survive Sensor changes. Match by prop and valueType. Preserve the legacy save field in the adapter only. Keep editor, copying, snooze and notifications. Grid alone highlights for a configurable 15 seconds by default.

## Phase 13 • Permanent owner decisions • 2026-12-29

These supersede conflicting earlier assumptions.

- D68 Device Manager may move and unassign offline Stations. Never permanently delete a Station or its data. Retain offline history and M22 physical command protections. Show unassigned Stations separately at the bottom.
- D69 One real root, displayed as Root by default and configurable at build time. Preserve its identity and prevent deletion or reparenting. Prefer parentPlaceId for Places. Deleting a Place removes its descendants and unassigns all affected Stations while retaining telemetry, recordings, markers and other Station data.
- D70 Q07. Exclude maps, location, user/account and legacy administration, standalone diagnostics, MODBUS configuration, unfinished monitor, schema administration, SoftParams and the monitor wizard. Retain regular Station information, connectivity diagnostics, supported commands, session UUID and future authentication integration.
- D71 Q06. Default brandless and Renolit builds share canonical unbranded hash routes at /. Root and logo open Telemetry.

## Phase 12 • Owner decisions

- D65 Q09. Export originals from the backend for all measurements with download=true and configurable default limit 500000. Keep opaque file bytes, prefer response names and use the reference UI fallback when headers give no guidance. Stop aborts client transfer only. Retain separate recording ZIP POST. Preserve backup settings only.
- D66 Q08. Edit existing sublabels in place via updateLabel with label_id (child ID) and name, confirmed by owner. Never delete recordings with a label or offer a cascade action.
- D67 Recordings are server metadata for existing telemetry, with device-specific start and end times and labels. A Marker associates a time and label with a device chart. No extra telemetry capture, storage or subscriptions.


## M22

- D63 Keep D23, require the selected live subscription to have been sent, and revoke pending commands on target, membership, insertion or transport loss. Keep legacy property-based offset encoding and use the verified metric on NTU panel clicks. Close and Abort stop scheduled actions. A request may already have reached hardware. Never retry on failure or ambiguous acknowledgement.
- D64 NTU includes six scalar optical offsets. Its timed optical step omits TDBK as in the active reference. ABS includes just the shared insertion and pressure/flow steps. Q04 remains deferred.

## M21

- D62 Owner approved direct reuse. Keep reference GLB, ModelImage acceleration axes, Three.js camera, lighting and event-driven rendering. No orbit controls in active source. Follow GeneralView low four bits for the fluidic dictionary only, keeping Q05 open. Reuse existing hierarchy sensorTTL and indicators.

## Phase 11 • Owner decisions

- D58 Prioritize working features and preserved behavior. Keep D38. Reuse sound components directly where appropriate. Run strict TypeScript, relevant lint, focused calculations, transitions and command tests, affected variants and relevant builds. Capture representative screenshots where useful. Keep decisions and checkpoints concise. Avoid repeated full suites, brand matrices, profiling and technical reviews during routine implementation. Profile significant regressions or architecture changes. Never relax UX, business behavior, measurement or clock integrity, hardware safeguards, resource cleanup, build isolation, repository boundaries or incremental Git checkpoints. Maintain [deferred validation](deferred-validation.md) through stabilization and release.
- D59 Supersede D27 retention. Backend combines ingestion cache and database and owns historical reduction, averaging and normalization. Frontend converts and formats. Share pending requests only and reuse the loaded dataset. Disable HTTP history caching. Refine a completed sparse brush once, default below 100 actual observations.
- D60 Q28 uses statistics from the displayed sample, visible traces by default, last valid manual bounds during invalid edits and automatic fallback until valid. Preserve TEMP contributor times and separate actual latest readings.
- D61 Q01 and Q30 supersede D57 spacing. Build selects UX, hardware schema supplies available fields, APIs and channel mappings stay unchanged. Keep scalar List, categorical equal spacing including UV, separate original cyclic times, explicit configurable 180 s persistence and no baseline UI until reference data exists. No T90 UV invention or mixed UX. Q04 remains deferred.

## Phase 10

- D56 Use the build-selected optical view and shared SVG for [M19](architecture/m19.md). Preserve per-wavelength panels with one explicit historical selection. The assignment adds brush interaction to the active reference behavior.
- D57 [M20 spectrum](architecture/m20.md) uses measured numeric wavelength distances and explicit UV intervals. Retain the reference wire requests, display only verified sources, and apply D50 per wavelength at the live edge or historical ruler. Preserve evidence of original times and missing data. No synthetic baseline or T90 UV mapping. Q01 outside M17 and Q30 remain review items.

## Phase 9 • M17

- D55 Owner decision, 2026-12-29. Extended soaks are non-blocking. Preserve running processes, logs and active output. Isolate builds and avoid port and browser conflicts during concurrency. Record possible interference. Both [overnight workloads](performance/m17.md) completed before validation. The grid investigation is separate.

- D52 Reuse M18 SVG and A4 per-property vectors in [List](architecture/m17.md). Keep every stream's timestamps, clocks and missing values independent. Only the historical brush needs a union of times. Each tab owns its scale even when another tab uses the same unit.
- D53 **Q29 approved in full by the owner on 2026-12-29.** In M17, automatically save legend changes independently for NTU and ABS. Render TEMP as a line in List. At hover, show each metric's latest actual observation at or before the selected time and display its original UT64 timestamp. Limit both hover and latest readings to the visible interval. Never fill a gap with an inferred measurement. Clear zoom when the legend changes and calculate each axis group's bounds from finite visible values. D49 still governs Grid and SingleView. M18 Q28 remains separate.
- D54 **Q01 approved for M17 by the owner on 2026-12-29.** Keep ABS, T90 and UV in both composite requests. Limit List traces and legend entries to scalar metrics available in the build. Preserve spectrum arrays without flattening them or choosing a wavelength. This approval leaves spectrum and T90 UV mapping outside M17 open. See [the List contract](architecture/m17.md#approved-list-behavior).

## Phase 8 • M18

- D51 Continue A5 SVG for the five SingleView tabs. Keep A2–A4 acquisition, projection and publication. Use a static observation brush with local selection and explicit historical reload. See the [renderer assessment and reference contract](architecture/m18.md). This decision is scoped to M18.

## Phase 7.13 • Approved presentation decisions

- D49 Apply [domain-aligned TEMP presentation](architecture/presentation.md) to live and history for both variants. Use 30 grid slots and 90 full-chart slots with configurable average, latest, minimum or maximum. Average by default. Preserve every source observation, both clocks and the latest reading. This supersedes D47 and the legacy 32-slot preference.
- D50 Q19 uses continuous short gaps, dotted medium gaps and blank long gaps. Tune thresholds per mode, duration and metric. Q20 ages each wavelength against the displayed timeline and removes it at the configurable limit of 180 seconds. Q21 approves immediate expansion, a 2 s contraction delay, 5% hysteresis and a 200 ms transition. Valid manual bounds take precedence.

## Phase 7.12 • Reconstruction validation

- D48 Use direct queue ranges for averaging and cooperative preparation for large visible recalculations. The default slice budget is 4 ms checked after blocks of 128 closed groups. Keep acquisition running, publish coherent metric vectors and invalidate obsolete work. No additional runtime dependencies. See [A6 evidence and limitations](performance/a6-comparison.md).

## Phase 7.12 • Presentation

- D47 [A5](architecture/a5-presentation.md) applies Q19–Q21 to the existing grid and compact consumers. Keep configurable visual connectors separate from measurements. Preserve all backend TEMP rows and the live bucket rule. PC-clock expiration, scale timing and gap thresholds remain provisional.

## Phase 7.11 • A4 implementation

- D46 Keep acquisition, retention, optical holds and group boundaries independent of presentation demand. Use [per-metric subscriptions and lazy projections](architecture/a4-demand.md), one combined variant tab backfill and incremental closed groups. Keep the A2 display delay and cadence. Preserve every valid historical observation. Authorized through A4 only.

## Phase 7.11 • Owner decisions H1–H5

- D43 H1 and H2. GET /api/telemetry/get filters UT64 device measurement time using Unix millisecond tsFrom and tsUntil. Keep receipt ts independent. Endpoint inclusion is unverified. Limit applies per metric. Request about 1000, expect variable results often up to about 2000 and display every valid observation even beyond that.
- D44 H3 and H4. The backend owns historical averaging, reduction, normalization and applicable filling regardless of size. Preserve sparse results, gaps, zeros, original times and the selected domain. Board history includes prior Sensors even during backfill. Keep live source checks. No replacement markers here.
- D45 H5. Combined reads are equivalent to individual metrics for identical query semantics. Share identical work within an authorized session. Do not equate independently reduced intervals or infer coverage from first and last times. See [A3](architecture/a3-history.md).

## Phase 7.10 • A2

- D41 Q27 resolved. Build-wide continuous mode defaults to the PC Unix epoch in ms minus 3000 ms, including silence. Subtract the selected period for the left edge. Buffer newer observations. Freeze mode follows the latest valid device measurement and stops during silence. Keep original UT64 (deviceTime) and ts (receivedAt) independently. No latency correction or device synchronization. PC and hardware are assumed synchronized. Handle regression as anomalous without erasing evidence. Q13 historical range semantics remain open.
- D42 Retain the selected window and delayed inputs. Preserve independent last valid wavelength values with configurable 180 s persistence. Acquisition release and chart visibility are distinct. Replay live originals only. A3–A6 and M17–M20 remain outside this assignment.

## Phase 7.9 • 2026-12-27

- D39 The owner approved Alternative A under D38, with [selected-window retention](architecture/requirements.md#decision-register-for-review). This replaces P04's maximum-window proposal and clarifies D34. Recalculate all retained live observations in the displayed interval on averaging changes. Historical downsampling, averaging and normalization belong to the backend. Only the frontend converts units and formats results.
- D40 Adopt [Q18–Q27](architecture/requirements.md#decision-register-for-review) including the deferrals. D33 polling begins immediately on open. Only A1 production work is authorized. Resource budgets, clock anchoring and detailed policies still require evidence or review.

## Phase 7.8 • 2026-12-27

- D38 Adopt [independent reconstruction](../AGENTS.md#independent-reconstruction). This supersedes any presumption in D01, D05 or P01 that either implementation determines the architecture. Derive the design from confirmed requirements, UX, domain knowledge and external contracts. Verify behavior against the reference. Preserve recognizable functional organization where practical. Significant architectural decisions require owner review before implementation.
- P04 [Bounded local replay](architecture/recommended-design.md), the [performance budgets](architecture/performance-targets.md) and the [reconstruction sequence](architecture/reconstruction-plan.md) are proposals only. No alternative, policy default or implementation checkpoint has been approved by D38.

## Fixed by assignment

- D01 Preserve the UX, behavior, naming, architecture and services. Hash routing stays. Brand selection moves out of paths. Default and Renolit are independent of NTU/ABS, controllers and deployment.
- D02 Strict TypeScript, React, Router, Vite, npm, Windows 11/Chrome, Vitest, RTL, Playwright and root-hosted Docker/Nginx. Verify compatible stable versions during implementation.
- D03 Single-user on-premises. Replaceable allow-all auth and authorization with existing session and placeholder semantics. No login.
- D04 Reference always read-only. Initial assignment offline and documentation only. Later side effects and hardware follow [AGENTS](../AGENTS.md).
- D05 Current implementation is the parity baseline. Preserve uncertain paths. Record suspected defects before changing behavior.

## Additional requirements confirmed 2026-12-23

- D06 Preserve intended behavior and simplify internals with evidence of equivalence. Track uncertain patches and measure suspected overhead. See [debt register](source-inventory.md#technical-debt-register).
- D07 Select variant-only features at build time wherever practical. One shared application retains dynamic hardware, data and user decisions. Brand and controller remain independent.
- D08 Actual property identifiers govern interpretation, buffering, grouping, calculations and requests. Retire schema selectors. Keep confirmed or pending compatibility fields confined to the exact transport operation. Equal measurement types do not identify a physical sensor.
- D09 Preserve both clocks with explicit semantic names, wire fidelity and operation-specific use. Verify units, precision and representation before conversion. Never synthesize a missing clock from the other. [Domain knowledge](domain-knowledge.md) records authority and limits.

## Follow-up decisions • 2026-12-23

- D10 Ignore legacy tests. Build fresh coverage from confirmed behavior, starting with the authorized Phase 1 tests.
- D11 Use [property defaults](averaging-defaults.json) and sparse browser preferences. Parameterize hardcoded timing, retention and display rules. [Storage design](architecture.md#parameter-specific-averaging) records inferred choices.
- D12 Fix incomplete WebSocket handling, including reconnection, cleanup and subscription restoration.
- D13 Exclude NTU-only commands from ABS, including priming callbacks. Defer spectrum offsets until the reference work is ready. Review via Sync reference before porting.
- D14 Unreachable devices retain historical access without device controls. This concerns connectivity independently of dormant screens.

## Phase 1 implementation

- D15 Use Vite aliases to select one brand and one capability module. Validate public profile values in cfg/profile.ts and expose only the typed connection object. Keep the full property vocabulary independent of optical display capabilities.
- D16 Preserve the on-prem header, root logo link and hash paths. No landing redirect or URL branding. Unmigrated routes render the shell only. Information and Settings are disabled until their behavior is ported. Use local Lato/Roboto fonts and CSS theme variables for the shell.
- D17 Keep the session and sensor lookup independent with their original bootstrap authorization arguments. Keep the public bypass value in the replaceable adapter. Live sockets and telemetry operations remain future work.

## Proposed for implementation

- P01 Retain reducer/context, service modules, existing styling and chart approach. Use a typed build profile and explicit import map. See [architecture](architecture.md).
- P02 Characterize raw telemetry, ordering, conversions and transport envelopes before UI work. Track independent parity for each build, using simulated hardware states.
- P03 Keep direct-only routes in scope assessment. Resolve [questions](pending-questions.md) before excluding or exposing functionality. No decision yet on old links, numeric corrections or dormant controls.

## Phase 2 implementation boundaries

Owner clarification and captures, 2026-12-23, supersede earlier audit assumptions.

- D18 One inserted sensor at a time per string BOARD_ID. Use board and metric as stream identity. Live propNames only. History dictionary keys alone determine membership. Retain raw fields including diagnostics. Neither PSID nor SCHEMA participates in processing.
- D19 UT64 and ts are Unix milliseconds. Use UT64 for chart coordinates and ts for connectivity freshness. Preserve absence and precision. Never derive guaranteed latency from their difference. Require finite numeric device times within safe magnitude for ordering.
- D20 Both variant modules select FLW_MEAN. Active formatTelemetry.js maps that field into FLW. GridView, CompactView, useListViewGraphData, SingleViewGraph and PrsAndFlwPrimingStep consume the formatted parameter. The FLW_COMP alternative is commented out. No fallback for missing mean. FLW_ORIGINAL and FLW_COMP remain distinct, as do max, min, unfiltered and frequency series.
- D21 Implementation choices pending further evidence. Live rows already pending when history reaches their time are retained unaveraged and take priority on overlap. Start subsequent averages above the merged high-water mark. Keep reference board-wide retention available and isolate per-property retention as an explicit option. Scalar empty strings and booleans count as missing to avoid false zeroes. Invalid scalars use NaN and spectra use null. Preference integers are bounded at 2147483647.

## Phase 4 implementation choices

- D22 Use exact string IDs for selection, history and live subscriptions, including unassigned rows. Do not strip sn, uppercase or change punctuation. Only search ignores case. D33 supersedes ID polling. Directory suppression is current behavior pending Q15.
- D23 Provisional command policy pending Q15. Require authenticated permission, membership, current selection, both transports open, fresh receipt, explicit insertion and a positive integer sensor ID other than 0xffffffff. Neither live subscription acknowledgment nor a specific interpretation of BOARD_STATUS is assumed. History stays independent.

## Phase 5 implementation choices

- D24 Restore the saved TelemetryTab mode into the session, including when UserContext formerly started false. Keep the inactive global date and mode controls hidden. Use a valid TEMP preference for both temperature consumers, falling back to TMP. See Q16.
- D25 Save backup preferences and handle only. Do not enumerate files or delete handles on load. Defer execution and permission validation to M23 and Q09. Preserve other builds’ unknown fields without enabling their features.
- D26 Owner confirmed TEMP as the only temperature identifier in processing, chart points, gaps, graphs and new preferences. Read legacy TMP preferences with TEMP precedence. Supersedes D24 on temperature only.
- D27 Keep the rolling live backfill and explicit static range independent. Use the original browser epoch bounds unchanged. Preserve dictionary keys and both clocks. Q13 remains open. Match the reference's covered-property reuse with bounded session-local storage and short revalidation on subsequent requests.

## Phase 7 tile presentation

See D30–D37 below for subsequent owner requirements. These records describe the M15–M16 implementation.

- D28 Match AllParamsView and GridView precision. Truncate except pH half-expand, display NTU at one decimal, preserve converted FRQ with Hz pending Q17. Reuse formatted stream points and keep last UT64 per epoch-aligned TEMP period/32 bucket by default. No fabricated values behind locks. Grid retains disconnected History action to list, connected static ranges use M14. Match UserContext board/property alert renewal with explicit expiry notification after 15 seconds. Use local SVG for tile plots, with original icons and source theme values.

- D29 CompactView follows the active colSpanMap and COMPACT_VIEW_GRAPHS. Pressure, TEMP, EC, flow and pH precede the build-selected optics. NTU uses fixed viewport-relative rows and ABS uses equal rows with two double-height spectrum slots. Only available scalar tab icons navigate, including a present stream with an invalid latest sample. SpectrumTile ignores the compact callback in the reference. Keep compact free of grid alert borders. Use the same history property selection for both layouts, including incomplete datasets.

## Phase 7.6 owner requirements • 2026-12-24

These supersede conflicting earlier assumptions. Implementation remains separate.

- D30 Adopt the [domain vocabulary](design/domain-glossary.md) including Metric, deviceTime and receivedAt. Keep external contracts, UX and project organization. [Naming candidates](design/naming-review.md) remain proposals.
- D31 Device Manager persists Places. Read assetHierarchy pending [B01](backend-todos.md), prefer parentPlaceId including null, preserve parentId compatibility. Use the actual root and place unassigned stations last. Obtain station membership from getMyBoards.
- D32 [API disposition](design/api-review.md) keeps getNewSessionUUID, getSensorTypes, getRecordings, getSensorGroupHierarchyById, getMyBoards and getAlertTypes. Match alerts by prop and preserve IDs, valueType, units and values. Remove getAllAccounts from active on-premises operation in a later phase. Defer labels, markers and board alert reads to feature review.
- D33 Connectivity sends [] every 10000 ms for complete snapshots including offline boards. Status ts expires at 120000 ms. Make both timings build-configurable. Keep insertion independent, offline history usable and selected-board live subscription separate.
- D34 Backend owns raw storage and historical reduction, averaging and normalization. Frontend owns live presentation, conversion, precision and charts. Recalculate the entire displayed history on preference changes. Browser access to every raw live sample is optional. Skip unnecessary hidden display work subject to active dependencies and profiling.
- D35 Use selected UT64 time domains. Never convert missing to zero. Independently configure live and history gaps. [Connectors](design/gap-handling.md) must never supply numerical data. Keep cyclic readings visibly distinct with their original timestamps.
- D36 [Autoscaling](design/autoscaling.md) must use valid visible observations, release expired extrema, limit instability and respect manual bounds. Preserve valid scaling rules and support build configuration.
- D37 Adopt the [operating envelope](design/system-configuration.md). Keep history duration unrestricted until a configurable limit is approved. Preserve [unit semantics](design/units.md). Prefer configurable [SoftParams](design/soft-parameters.md) where validated. No hardware throttling.
