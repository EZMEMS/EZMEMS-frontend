# Backend follow-up register

Phase 7.6, 2026-12-24. Owner statements and static client evidence only. No backend access, deployment or contract changes. See [API audit](design/api-review.md) and [owner decisions](design/owner-decisions.md). Identifiers are local tracking references.

## Confirmed issue

| ID | Backend action | Acceptance evidence |
|---|---|---|
| B01 | Correct incomplete data.places in getSensorGroupHierarchyById. Owner confirms data.assetHierarchy is currently complete. | Matching Place ids, names and ancestry including the actual null-parent root, empty branches, moves and deletions across representative hierarchies. Compare with authoritative database state. |

## Contract cleanup after coordination

| ID | Backend action | Gate |
|---|---|---|
| B02 | Eventually retire assetHierarchy compatibility. | B01 verified, canonical parentPlaceId and client rollout agreed, consumers migrated and rollback accounted for. |
| B03 | Retire obsolete PSID response fields where no longer required. | Inventory deployed consumers. Verify prop, IDs, units, valueType and thresholds round-trip. Confirm saveBoardAlerts top-level and nested fields independently before any request change (Q11). |

## Verify with backend owners

These are open checks. Client inconsistencies alone cannot establish server defects.

| ID | Question and requested evidence |
|---|---|
| B04 | Q18. Verify board id, membership parentId, explicit null vs omission and assignment to actual root ID against sanitized samples. Reference sends boardId and assetId (null to unassign). Root edits are excluded. |
| B05 | Q22. Compare EC and flow units, value scale and units array shape across definitions, saved thresholds, events and telemetry. Include one matched pair for each. |
| B06 | Q13/Q25. D43–45 settle UT64 and per-metric limits. Confirm inclusive edges, normalization, averaging, actual missing values and available raw replay resolution from matched chart and file examples. Distinguish absent rows, explicit nulls and genuine zero. |
| B07 | Q14. Document session validity after restart and terminal vs retryable socket close codes. |
| B08 | M26. Verify empty-leaf deleteAsset preserves detached Station data and rejects newly occupied Places. Check read-after-write visibility, errors, interrupted writes and concurrent edits. Client checks cannot close the interval between read and delete. Confirm createdAt format and description round-trip. |
| B09 | M29. Match sanitized definition, Board settings, save acknowledgement and event payloads. Confirm disabled row behavior, event identity, when format, all-Board delivery, alertType vs valueType and B05 scales. Confirm any historical alert service separately. |

## Frontend dependencies

Continue reading assetHierarchy, preserving wire fields and using the independent session initializer. The frontend already polls with an empty array, shows the real root and excludes getAllAccounts. No server changes are implied by M27.
