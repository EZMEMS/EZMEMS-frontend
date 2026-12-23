# Decision record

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

- D18 One sensor per string BOARD_ID. Use board and property as stream identity. Live propNames only. History dictionary keys alone determine membership. Retain raw fields including diagnostics. Neither PSID nor SCHEMA participates in processing.
- D19 UT64 and ts are Unix milliseconds. Use UT64 for chart coordinates and ts for connectivity freshness. Preserve absence and precision. Never derive guaranteed latency from their difference. Require finite numeric device times within safe magnitude for ordering.
- D20 Both variant modules select FLW_MEAN. Active formatTelemetry.js maps that field into FLW. GridView, CompactView, useListViewGraphData, SingleViewGraph and PrsAndFlwPrimingStep consume the formatted parameter. The FLW_COMP alternative is commented out. No fallback for missing mean. FLW_ORIGINAL and FLW_COMP remain distinct, as do max, min, unfiltered and frequency series.
- D21 Implementation choices pending further evidence. Live rows already pending when history reaches their time are retained unaveraged and take priority on overlap. Start subsequent averages above the merged high-water mark. Keep reference board-wide retention available and isolate per-property retention as an explicit option. Scalar empty strings and booleans count as missing to avoid false zeroes. Invalid scalars use NaN and spectra use null. Preference integers are bounded at 2147483647.

## Phase 4 implementation choices

- D22 Following D14 and D18, use exact string IDs for selection, history, polling and live subscriptions, including unassigned rows. The reference displays null-parent stations but excludes them from its combined polling list. Do not strip sn, uppercase or change punctuation. Only the search comparison ignores case. Never restore a removed directory board from a cached report.
- D23 Provisional command policy pending Q15. Require authenticated permission, membership, current selection, both transports open, fresh receipt, explicit insertion and a positive integer sensor ID other than 0xffffffff. Neither live subscription acknowledgment nor a specific interpretation of BOARD_STATUS is assumed. History stays independent.

## Phase 5 implementation choices

- D24 Restore the saved TelemetryTab mode into the session, including when UserContext formerly started false. Keep the inactive global date and mode controls hidden. Use a valid TEMP preference for both temperature consumers, falling back to TMP. See Q16.
- D25 Save backup preferences and handle only. Do not enumerate files or delete handles on load. Defer execution and permission validation to M23 and Q09. Preserve other builds’ unknown fields without enabling their features.
- D26 Owner confirmed TEMP as the only temperature identifier in processing, chart points, gaps, graphs and new preferences. Read legacy TMP preferences with TEMP precedence. Supersedes D24 on temperature only.
- D27 Keep the rolling live backfill and explicit static range independent. Use the original browser epoch bounds unchanged. Preserve dictionary keys and both clocks. Q13 remains open. Match the reference's covered-property reuse with bounded session-local storage and short revalidation on subsequent requests.

## Phase 7 tile presentation

- D28 Match AllParamsView and GridView precision. Truncate except pH half-expand, display NTU at one decimal, preserve converted FRQ with Hz pending Q17. Reuse formatted stream points and keep last UT64 per epoch-aligned TEMP period/32 bucket by default. No fabricated values behind locks. Grid retains disconnected History action to list, connected static ranges use M14. Match UserContext board/property alert renewal with explicit expiry notification after 15 seconds. Use local SVG for tile plots, with original icons and source theme values.

- D29 CompactView follows the active colSpanMap and COMPACT_VIEW_GRAPHS. Pressure, TEMP, EC, flow and pH precede the build-selected optics. NTU uses fixed viewport-relative rows and ABS uses equal rows with two double-height spectrum slots. Only available scalar tab icons navigate, including a present stream with an invalid latest sample. SpectrumTile ignores the compact callback in the reference. Keep compact free of grid alert borders. Use the same history property selection for both layouts, including incomplete datasets.
