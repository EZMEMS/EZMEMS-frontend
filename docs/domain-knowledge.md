# EZMEMS domain knowledge

Updated 2026-12-23. Use this with the [source trace](telemetry-audit.md) and [open questions](pending-questions.md). The statements below separate domain facts from observations about one frontend revision.

## Confirmed by the user

- Three years of business changes and patches shaped the reference. Preserve intended workflows, UX and business results. Internal structure can be simplified when equivalence is established.
- APP_VARIANT alone selects the application build. Omission means NTU and Absorbance means ABS. A controller, a connected multisensor, a received measurement, a brand and a build are separate concepts. Keep hardware, data and interaction decisions dynamic.
- PSID describes legacy schema structure and context. The frontend lacks the underlying schema. Actual API property identifiers such as PRS, FLW and TEMP are canonical for telemetry. Eliminate reliance on PSID wherever properties are available. Never infer a schema or introduce a PSID mapping. Isolate any contract-required compatibility at the service boundary.
- A measurement type does not establish physical sensor identity. Preserve distinct property and source identities even where units, names or timestamps coincide.
- UT64 originates at the device or sensor. Use `deviceTimestamp` internally. For received telemetry `ts` originates at the receiving server process. Use `serverReceivedTimestamp` for that field. The clocks can disagree. Preserve both when present, using original field names on the wire.
- Verify each timestamp's representation, units and precision before conversion. No universal clock precedence, substitution or implicit fallbacks. Establish which time an operation means before using it. Treat a missing time as missing.

### Confirmed follow-up

- Numeric averaging is parameter-specific. [Dictionary defaults](averaging-defaults.json) derive from code where available. [Assumptions](architecture.md#parameter-specific-averaging) are provisional.
- Historical data remains accessible for unreachable devices. Hide device controls and prohibit commands while unreachable.
- ABS excludes NTU-only commands even if a shared workflow previously triggered them. Spectrum offsets are unfinished upstream and deferred.
- Correct incomplete WebSocket behavior during migration.

## Observed in the reference

| Term | Evidence and limits |
|---|---|
| Property, parameter, tab | telemetryProperties.js and tabList.js distinguish wire TEMP → UI TMP → tab TEMP, PH → PH → pH and T90IR/T90VS → TURB1/TURB2 → turb90. A shared tab is a display grouping. T90 is a separate spectrum property. |
| Stream | WSMgr and telemetryBuffer partition by normalized board and property. History is requested per board and grouped by property. This partition does not prove that a board/property pair uniquely identifies a physical sensor across insertions. |
| Board and sensor | BOARD_ID selects the docking station stream. SENSOR_ID, insertion status, type bits and firmware inform display. Mask width and controller-specific interpretation remain open under Q05. |
| Event time | Source docs/telemetry-property-contract.md describes live UT64 as finite Unix milliseconds. Legacy arithmetic is consistent with that scale. Actual wire type, precision, epoch, history agreement and server ts scale require independent verification. |
| Other time fields | Marker ts is handled as an ISO date, spectrum selection ts is a local chart coordinate, and boardInfo.ts is used for freshness. Do not transfer telemetry receipt semantics to unrelated structures without evidence. |

## Applying these rules

Use [the audit](telemetry-audit.md) for field provenance and [the regression matrix](testing-strategy.md) for parity checks. Keep original values and missingness through raw storage, aggregation and export. Derived chart coordinates, local refresh counters and statistics need explicit meanings. When behavior conflicts with a confirmed rule, preserve evidence, isolate the discrepancy and obtain a decision on user-visible effects. Record new confirmed rules with date and source.
