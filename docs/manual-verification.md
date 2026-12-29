# Owner and hardware verification

Record build SHA, variant, Chrome version, host, controller/firmware, date, expected and observed behavior, and sanitized evidence for each case. All checks here are pending. Never attach sessions, tokens, identifying data, unredacted URLs or raw network archives.

## Read-only backend review

- [ ] Compare a supplied hierarchy with the source of truth. Check assetHierarchy vs places, real root, empty branches, null vs missing parents and offline Board membership. See [B01–B09](backend-todos.md).
- [ ] Match two independent socket streams to the selected Board and session. Confirm empty-array polling every 10 s, receipt ts expiry at 120 s, live propNames, offline selection and history. Obtain restart and denial behavior from server logs.
- [ ] Compare the same interval in charts and an original export across a Sensor replacement. Check UT64 bounds, ts separately, missing vs zero, reduced rows, units, precision, TEMP population, overlaps, optical channel times and local time changes. Verify headers, byte format, limits, cancellation and recording ZIP independently.
- [ ] Check event delivery for unselected Boards, signal identity, duplicate handling, timestamp, EC and flow scales, snooze and expiry. Confirm whether any separate history service exists.

## Example payloads to request

Provide matched, redacted request and response examples retaining wire names, types, nulls and relative times.

| Group | Minimum evidence |
|---|---|
| Directory | getSensorGroupHierarchyById and getMyBoards before/after assignment and deletion, refusal on a newly occupied Place |
| Session and telemetry | Startup shapes with UUID removed, connectivity snapshots per controller, close codes, multi-property live frame, matching history results, same-time conflict and reset examples |
| Devices | Identify, setZero and clearZero requests and positive, negative, delayed and ambiguous replies in each supported unit |
| Alerts | getAlertTypes, getBoardAlerts, saveBoardAlerts, disabled threshold and matching event with prop, valueType, units, when and IDs |
| Records | Child edit, mixed stop times, sub_label_id and deletion scope, detached label, marker move, sanitized file response headers |

## Owner-only mutations on disposable isolated data

Inventory IDs, relationships, telemetry counts and restore procedure before starting. Stop on uncertain results. Reload authoritative state before any retry. Restore the baseline and compare it after each exercise.

- [ ] Create nested Places, assign and unassign an offline Station, interrupt a move, then remove the test subtree. Verify root protection, no Station deletion and preservation of history, markers and recordings. Verify occupied-leaf rejection with the server owner.
- [ ] Start a two-Board recording, stop one then both, check each interval and ZIP. Edit a child label and assignment, delete only the label and confirm all recording IDs survive. Check historical add, edit, single vs bundle deletion on disposable records and marker placement/movement at known times.
- [ ] Save, disable and copy alarms to test Boards. Include one failed target. Verify partial results and unchanged unrelated thresholds on reload. Confirm disabled delivery and snooze semantics.

## Controller and hardware department only

- [ ] For each deployed controller and firmware, compare ID mask, status bits, insertion/removal, TTL, fluidics, reset units, diagnostics, 3D orientation and supported commands. Include stale discovery, disconnected and replaced Sensors. Resolve BOARD_STATUS veto and supported alternate units.
- [ ] Use an approved isolated test rig and hardware team's operating and restoration procedures. Confirm Identify targets the intended serial. Verify Apply and initial-offset reset against device readback. Record initial values and restore before changing fixtures.
- [ ] Confirm pressure/flow timing through 30 s, ABS completion and NTU-only timed optical sequence through 60 s, including final writes and the reference TDBK omission. Verify duplicate clicks, Abort, modal close, Board switch, disconnection and ambiguous replies stop future writes. Check already dispatched actions on hardware before proceeding. No automatic retry.
