# Pending decisions

## Phase 9 • M17 approvals

The owner approved Q29 in full and Q01 for M17 on 2026-12-29. See [D53 and D54](decisions.md#phase-9--m17) and the [List contract](architecture/m17.md#approved-list-behavior). Q28 remains open for M18.

## Phase 7.13 presentation decisions

[D49–D50](decisions.md) settle TEMP presentation and Q19–Q21. See the [current configuration and limitations](architecture/presentation.md). Only numerical gap thresholds remain provisional within the approved policies.

[A0 decisions](architecture/requirements.md#decision-register-for-review) settle Q18–Q27 as qualified below. Q26 is resolved at about 1000 displayed points per metric. D41 resolves Q27 using PC epoch minus the system delay in continuous mode.

See [owner decision options and short replies](design/owner-decisions.md) for every outstanding ID. Q02, Q03 and Q12 are resolved. Q04 remains deferred. Q13 clock units and roles, Q15 polling scope and Q16 temperature identity are settled. D30–D37 close terminology, root choice, hierarchy read authority, API keep/obsolete decisions, connectivity protocol, processing ownership and missing-value semantics. Remaining questions concern evidence and choices within those constraints.

| ID | Question | Affected tasks |
|---|---|---|
| Q01 | Resolved for M17 under D54. The reference requests UV with T90 and decodes only ABS. Recommend keeping request membership unchanged and displaying UV only for ABS until a verified T90 field and unit contract exists. [M20 evidence](architecture/m20.md). | M08, M20 |
| Q30 | Confirm physical nm spacing and explicit UV ranges, separate raw timestamps for incomplete cyclic groups, and a visibly unavailable baseline until a source is specified. Recommend retaining [D57](architecture/m20.md) and the selected-period trace with independent holds. Confirm whether to clarify the legacy short-period “3 min” label. | M20, M28 |
| Q02 | Resolved by D11. Use property defaults and recorded assumptions. | M09, M10 |
| Q03 | Resolved by D12. Repair incomplete WebSocket handling. | M11 |
| Q04 | Deferred until spectrum offset work is ready upstream. ABS excludes NTU-only commands under D13. | M20, M22 |
| Q05 | Which controller models and firmware are deployed? Request sanitized example messages per model, expected ID masks, insertion flags and controller-specific diagnostics. | M12, M21, M22, M30 |
| Q06 | Which hash should open at root or logo click? Should existing branded bookmarks redirect to unbranded hashes while ignoring URL brand? | M04, M27 |
| Q07 | Which direct-only geo, user, diagnostics and draft routes remain supported? Is the monitor/soft station wizard intentionally hidden? Which legacy build profiles still ship? | M26, M27, M31 |
| Q08 | Are existing sublabel edits and recording cascade deletion intended? Which calls require auth arguments? | M24, M25 |
| Q09 | Which export formats and cancellation behavior are expected? Is automated backup intended to store real data or remain a test feature? | M06, M23 |
| Q10 | Which Chrome viewport sizes, scaling and approved reference captures should be used for visual comparison? | M28, M32 |
| Q11 | Does saveBoardAlerts require top-level psid 2 or nested definition fields? Do diagnostic reads, admin cache keys, MODBUS text and schema forms remain supported? Should the broken NTU offset click open the existing property-based modal? | M06, M19, M22, M27, M29 |
| Q12 | Resolved by owner captures and D18–D20. One sensor at a time per string board ID. Live propNames, history results keys and variant-selected FLW_MEAN. | M08, M09, M11, M12 |
| Q13 | Resolved for Unix milliseconds, chart UT64 and connectivity ts. D43 confirms UT64 historical filtering. Which columns appear in each export? Confirm range endpoints, reset signals, same-time conflict resolution and asynchronous channel alignment. D44 preserves all Sensors on the Board for backfill. How do aggregate support intervals overlap live originals? | M06, M09, M10, M17, M20, M23 |
| Q14 | Which WebSocket close codes are terminal authorization denials, and does a backend restart invalidate the existing session UUID? Confirm with sanitized server evidence before adding session renewal. | M11, M32 |
| Q15 | Polling resolved by D33. Confirm D23 command checks, BOARD_STATUS veto and how to handle old discoveries and directory removals while preserving offline history. | M11, M12, M22, M26 |
| Q16 | Temperature resolved by D26. Confirm saved static mode over the former live-only UserContext initializer. Should intentionally blank scale bounds stay blank on reload? | M13, M14, M17 |

## Further feature and design questions

| ID | Question | Affected tasks |
|---|---|---|
| Q17 | Confirm FRQ scaling despite Hz label, grid-only highlights and compact spectrum navigation. | M15, M16, M20, M29 |
| Q18 | Confirm board membership aliases and root write encoding. | M12, M26 |
| Q19 | Resolved by D50. Revisit provisional times only if field evidence warrants tuning. | M14–M20 |
| Q20 | Resolved by D50. At the persistence limit remove the wavelength. | M10, M15, M16, M20 |
| Q21 | D50 settles timing, hysteresis and manual precedence. Verify future auxiliary trace membership and metric span exceptions with those views. | M17–M20 |
| Q22 | Confirm EC and flow definition, save and event units against telemetry. | M08, M29 |
| Q23 | Defer getLabels, getMarkers and getBoardAlerts dispositions and load timing to their features. | M24, M25, M29 |
| Q24 | Which SoftParams, dependency timing and customer definitions need support? | M26, M27 |
| Q28 | M18 review. Confirm same-observation statistics on zoom, inclusion of all three PRS/FLW auxiliary traces in auto bounds, automatic fallback during invalid manual edits and the TEMP aggregate hover with contributor times. [Reference differences](architecture/m18.md). | M18, M28 |
| Q25 | Verify resolution, boundaries and coverage, including the actual TEMP population field, count semantics and overlap between reduced rows. TEMP_COUNT support is unconfirmed. | M09, M10, M14 |

See [issues](known-issues.md) and the [telemetry audit](telemetry-audit.md) for evidence. Record resolutions in [decisions](decisions.md) with task and verification changes.
