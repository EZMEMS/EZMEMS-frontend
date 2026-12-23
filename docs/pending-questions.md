# Pending decisions

Q02, Q03 and Q12 are resolved. Q13 is partially resolved. Q04 is deferred. Keep working on independent tasks. Preserve observed semantics and document conflicts while awaiting answers.

| ID | Question | Affected tasks |
|---|---|---|
| Q01 | Should the ABS/T90 spectra and UV stay in both composite parameter lists as coded? Which spectrum values should appear in list view and should T90 receive UV? | M08, M17, M20 |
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
| Q12 | Resolved 2026-12-23 by owner captures and D18–D20. One sensor per string board ID. Live propNames, history results keys and variant-selected FLW_MEAN. | M08, M09, M11, M12 |
| Q13 | Resolved for Unix milliseconds, chart UT64 and connectivity ts. Which clock filters history ranges and which columns appear in each export? How should device clock resets and asynchronous channel alignment be handled? | M06, M09, M10, M17, M20, M23 |
| Q14 | Which WebSocket close codes are terminal authorization denials, and does a backend restart invalidate the existing session UUID? Confirm with sanitized server evidence before adding session renewal. | M11, M32 |
| Q15 | Confirm the conservative command requirements in D23, including sensor identity and both socket channels. Can BOARD_STATUS independently veto commands? Confirm polling unassigned boards and suppressing removed directory IDs until relisted or a new session. | M12, M22, M26 |
| Q17 | Should FRQ remain scaled by the pressure or flow unit despite its Hz label? Should negative temperature bars remain clamped to zero height as in GridViewBarChart? Confirm grid-only alert styling and the inactive compact spectrum navigation. | M15, M16, M20, M29 |
| Q16 | Temperature resolved by D26. Confirm saved static mode over the former live-only UserContext initializer. Should intentionally blank scale bounds stay blank on reload? | M13, M14, M17 |

See [issues](known-issues.md) and the [telemetry audit](telemetry-audit.md) for evidence. Record resolutions in [decisions](decisions.md) with task and verification changes.
