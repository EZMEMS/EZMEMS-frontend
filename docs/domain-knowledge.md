# EZMEMS domain knowledge

## Historical telemetry • confirmed Phase 7.11

[D43–D45](decisions.md) settle H1–H5 and supersede earlier uncertainty about range clocks, size, sensor continuity and metric batching. Filter on UT64 in epoch milliseconds, preserve receipt ts separately and keep all valid backend-reduced points. A Board can have a sequence of physical Sensors in the same historical result. Live frames remain scoped to the current source.

Phase 7.10 owner decision D41 settles the [live timeline](architecture/a2-retention.md). Continuous uses synchronized PC epoch minus delay and advances in silence. Freeze uses the latest valid measurement. UT64 and ts remain independent. An observed clock regression alone cannot prove replacement or justify a reset.

Updated 2026-12-24. Use the [glossary and hierarchy mapping](design/domain-glossary.md), [source trace](telemetry-audit.md) and [open questions](pending-questions.md). The statements below separate domain facts from observations about one frontend revision.

## Phase 7.6 owner clarification

- Each Station contains one Board and accommodates one replaceable Sensor at a time. All current devices are docking stations. A Place is a user-defined logical location, a PlaceNode its representation in the tree. Historical hierarchy assets and groups represent Places. Exclude cloud Accounts.
- Use Metric for measurement identity, Message for parsed socket JSON, Sample for one timestamped metric, Point and Series for charts, SoftParams for user calculations, live and history for modes. Earlier property terminology refers to actual metric codes where used for identity. Preserve external names and UX.
- Device Manager maintains Places. Read complete assetHierarchy until places is fixed. Start at the actual null-parent Place using parentPlaceId, with legacy parentId fallback only when absent. Keep getMyBoards membership separate, unassigned stations last. Connectivity discovers all boards via empty-array polls every 10000 ms. Use status ts for the 120000 ms offline threshold. One separate selected live board.
- The backend stores originals and handles historical downsampling, averaging and normalization. The frontend handles live presentation, units, precision and rendering. Recalculate retained live observations throughout the selected interval on averaging changes. Use existing APIs for missing coverage without recreating raw samples from aggregates. See [operating envelope](design/system-configuration.md).
- Chart windows preserve device-time position. Missing observations never become zero. Keep visual bridges separate from real values. Autoscale visible observations and release obsolete extrema while honoring manual limits. Cyclic optical values can persist between acquisitions with their original timestamps and age.

## Confirmed by the user

- Three years of business changes and patches shaped the reference. Preserve intended workflows, UX and business results. Internal structure can be simplified when equivalence is established.
- APP_VARIANT alone selects the application build. Omission means NTU and Absorbance means ABS. A controller, a connected multisensor, a received measurement, a brand and a build are separate concepts. Keep hardware, data and interaction decisions dynamic.
- PSID describes legacy schema structure and context. The frontend lacks the underlying schema. Actual API property identifiers such as PRS, FLW and TEMP are canonical for telemetry. Eliminate reliance on PSID wherever properties are available. Never infer a schema or introduce a PSID mapping. Isolate any contract-required compatibility at the service boundary.
- A measurement type does not establish physical sensor identity. Preserve distinct property and source identities even where units, names or timestamps coincide.
- Use `deviceTime` for device UT64 and `receivedAt` for server receipt ts. These names supersede earlier deviceTimestamp and serverReceivedTimestamp guidance. Existing code still uses the earlier identifiers. Preserve both independently with original wire names.
- Verify each timestamp's representation, units and precision before conversion. No universal clock precedence, substitution or implicit fallbacks. Establish which time an operation means before using it. Treat a missing time as missing.

### Owner clarification and captures, 2026-12-23

- One board selects one sensor stream at a time. Keep BOARD_ID as the exact string, including leading zeros. Partition measurements by board and canonical metric. Sensor insertion details and type bits remain separate controller concerns.
- Live propNames is an array of strings. History results keys identify the requested observations, even when a shared row contains several measurements. Ignore PSID and SCHEMA in all telemetry decisions.
- UT64 and ts are Unix epoch milliseconds. Plot measurement time UT64. Connectivity freshness uses the last server receipt ts, independently of BOARD_STATUS and SENSOR_CONNECTED. Preserve both without rescaling or substitution. Clock skew prevents guaranteed latency estimates.
- Preserve flow display per reference. Both current products display FLW_MEAN in the primary formatted series. Retain FLW and FLW_COMP separately. See D20.

### Confirmed follow-up

- TEMP is canonical for temperature throughout. Read TMP solely for legacy preferences. TEMP takes precedence when both are valid.

- Numeric averaging is parameter-specific. [Dictionary defaults](averaging-defaults.json) derive from code where available. [Assumptions](architecture.md#parameter-specific-averaging) are provisional.
- Historical data remains accessible for unreachable devices. Hide device controls and prohibit commands while unreachable.
- ABS excludes NTU-only commands even if a shared workflow previously triggered them. Spectrum offsets are unfinished upstream and deferred.
- Correct incomplete WebSocket behavior during migration.

## Observed in the reference

| Term | Evidence and limits |
|---|---|
| Property, parameter, tab | telemetryProperties.js and tabList.js distinguish wire TEMP → UI TMP → tab TEMP, PH → PH → pH and T90IR/T90VS → TURB1/TURB2 → turb90. A shared tab is a display grouping. T90 is a separate spectrum property. |
| Stream | WSMgr and telemetryBuffer partition by normalized board and property. History is requested per board and grouped by property. Owner confirmed one sensor per board. |
| Board and sensor | BOARD_ID selects the docking station stream. SENSOR_ID, insertion status, type bits and firmware inform display. Mask width and controller-specific interpretation remain open under Q05. |
| Event time | Source docs/telemetry-property-contract.md describes live UT64 as finite Unix milliseconds. Legacy arithmetic is consistent with that scale. The owner confirmed numeric milliseconds for both clocks. History filtering remains a separate question. |
| Other time fields | Marker ts is handled as an ISO date, spectrum selection ts is a local chart coordinate, and boardInfo.ts is used for freshness. Connectivity receipt is confirmed. Keep marker and chart fields distinct. |

## Applying these rules

Use [the audit](telemetry-audit.md) for field provenance and [the regression matrix](testing-strategy.md) for parity checks. Keep original values and missingness through raw storage, aggregation and export. Derived chart coordinates, local refresh counters and statistics need explicit meanings. When behavior conflicts with a confirmed rule, preserve evidence, isolate the discrepancy and obtain a decision on user-visible effects. Record new confirmed rules with date and source.
