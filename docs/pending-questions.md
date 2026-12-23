# Pending decisions

Q02 and Q03 are resolved. Q04 is deferred. Other entries remain open. Keep working on independent tasks. Preserve observed semantics and document conflicts while awaiting answers.

| ID | Question | Affected tasks |
|---|---|---|
| Q01 | Should the ABS/T90 spectra and UV stay in both composite parameter lists as coded? Which spectrum values should appear in list view and should T90 receive UV? | M08, M17, M20 |
| Q02 | Resolved by D11. Use property defaults and recorded assumptions. | M09, M10 |
| Q03 | Resolved by D12. Repair incomplete WebSocket handling. | M11 |
| Q04 | Deferred until spectrum offset work is ready upstream. ABS excludes NTU-only commands under D13. | M20, M22 |
| Q05 | Which controller models and firmware are deployed? Request sanitized example messages per model, expected ID masks, insertion flags and clock semantics. | M12, M21, M22, M30 |
| Q06 | Which hash should open at root or logo click? Should existing branded bookmarks redirect to unbranded hashes while ignoring URL brand? | M04, M27 |
| Q07 | Which direct-only geo, user, diagnostics and draft routes remain supported? Is the monitor/soft station wizard intentionally hidden? Which legacy build profiles still ship? | M26, M27, M31 |
| Q08 | Are existing sublabel edits and recording cascade deletion intended? Which calls require auth arguments? | M24, M25 |
| Q09 | Which export formats and cancellation behavior are expected? Is automated backup intended to store real data or remain a test feature? | M06, M23 |
| Q10 | Which Chrome viewport sizes, scaling and approved reference captures should be used for visual comparison? | M28, M32 |
| Q11 | Does saveBoardAlerts require top-level psid 2 or nested definition fields? Do diagnostic reads, admin cache keys, MODBUS text and schema forms remain supported? Should the broken NTU offset click open the existing property-based modal? | M06, M19, M22, M27, M29 |
| Q12 | Which live envelope is deployed, propNames or propName? Is FLW_MEAN or FLW_COMP the displayed flow? How are distinct physical sensors identified across replacements or concurrent same-type channels? | M08, M09, M11, M12 |
| Q13 | What are the verified units, precision and representation per wire time field? Which clocks govern history ranges, export columns, connectivity freshness, resets and latency? How should unsynchronized channels align? | M06, M09, M10, M12, M17, M20, M23 |

See [issues](known-issues.md) and the [telemetry audit](telemetry-audit.md) for evidence. Record resolutions in [decisions](decisions.md) with task and verification changes.
