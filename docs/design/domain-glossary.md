# Domain glossary and Place hierarchy

Owner vocabulary, 2026-12-24. Use internally in future work. Preserve existing UX labels, external identifiers, storage keys and contracts. [Naming review](naming-review.md) maps current symbols. [API review](api-review.md) covers operations.

| Name | Meaning and boundary |
|---|---|
| Station | Physical docking station. All current devices are stations. One Board inside, zero or one Sensor inserted at a time. |
| Board | Embedded computer and connectivity, command and telemetry endpoint. Use the exact string BOARD_ID, preserving case, punctuation and leading zeros. |
| Sensor | Replaceable physical multisensor. A different insertion can reuse a board. Neither Metric nor board identity establishes lifetime sensor identity. |
| Place / PlaceNode | User-defined logical location persisted via Device Manager / its node in a particular tree. Hierarchy Assets and Groups are Places. There is no separate sensor group entity. |
| Account | Historical cloud organization. Excluded from on-premises architecture. Keep session initialization and replaceable user authorization. |
| Metric | Measurement identity such as FLW, PRS or TEMP. Use actual API codes. Keep UI parameter, tab, channel, statistics field and physical source distinct. Never derive from PSID. |
| Message | Parsed WebSocket JSON object, locally `msg`. One message can supply several metrics. |
| Sample / Point / Series | One timestamped metric observation / chart-ready observation / collection of chart observations. Preserve source and time across projections. A visual bridge has no observation identity. |
| SoftParams | User-defined calculated parameters. See [formula evidence](soft-parameters.md). |
| live / history | Real-time and historical modes. A live window may include a historical backfill. |
| deviceTime / receivedAt | UT64 measurement time / ts server receipt time, both Unix epoch milliseconds. Charts use deviceTime, board freshness uses status receivedAt. Keep both independently, including absence. Marker dates, client timers and ruler coordinates have separate meanings. |

## Join contract for M12 and M26

Owner confirms `data.assetHierarchy` is the complete **flat** list from getSensorGroupHierarchyById. `data.places` is incomplete ([B01](../backend-todos.md)). Do not merge them. The envelope also has `data.sessionUUID`. Continue bootstrap via getNewSessionUUID. Both clients already unwrap data and read assetHierarchy. Neither hierarchy consumer reads parentPlaceId today.

| Source | Current client evidence | Required mapping |
|---|---|---|
| Place record | Reference `utils/usrMgmtHelpers/hierarchyBuilder.js` indexes id and reads parentId. Destination `svc/sensorGroupMgmt.ts` accepts string or safe integer id, string name and optional nullable parentId. `utils/hierarchy.ts` indexes String(id). | Keep raw id and name. Use parentPlaceId when present, **including explicit null**. Fall back to parentId only when absent. Validate canonical fields before joining, flag conflicts. Preserve lookup compatibility for numeric/string keys without losing zero or silently merging collisions. |
| getMyBoards | Both use `data.boards[].id` for board identity and `boards[].parentId` to reference a Place id. Destination `svc/deviceMgmt.ts` deduplicates by exact id, last value wins. | Join Board id to snapshot BOARD_ID. Project board parentId as station membership `placeId`. Null means unassigned. No evidence for a new membership field. Keep independent from Place ancestry. |
| Connectivity | Reference Telemetry.jsx normalizes IDs and fabricates ghost keys. Destination useHierarchy adds recent unknown IDs at TOP_LEVEL. | Discover from full snapshots, including offline boards. A report cannot assign or move a station. Preserve directory-only historical selection. See Q15 and Q18 for reconciliation. |
| Writes | NodeManagementForm, DeleteMachineConfirmation, DragAndDropConfirmation | Preserve addAsset/editAsset parentId and assetName, edit/delete assetId, assignBoardToAsset with board.id as boardId and assetId or null. Existing edit translates TOP_LEVEL to empty parent. Do not infer new write fields from reads. |

The reference manager also looks up `b.boardId` for missing createdAt (DvcMngrLeftSide), uses idKey for permissions and SvcDev assignment, and strips sn for some selections. These are operation-specific discrepancies. An unmatched createdAt lookup can reach an `in` check on undefined. No sanitized live membership evidence in this assignment. Verify aliases and root writes before changing adapters (Q18).

## Tree acceptance for later implementation

1. Resolve the unique real null-parent Place after compatibility mapping. Its current name EZMEMS is data. Remove the artificial ROOT and TOP_LEVEL presentation sentinel. Do not mutate input rows. Detect ambiguous roots, cycles, orphans and duplicate keys before recursion. Defer fallback UX to Q18.
2. Preserve sibling order, nested Places before stations, unassigned stations last at the bottom, distinct from actual root members. Reconcile selection before search and status filtering. Preserve expand state, branch counts and history access. Review root action restrictions, drag targets, unassign, edit and permission trees separately.
3. Replace synthetic-root expectations in `tests/unit/hierarchy.test.tsx` and `tests/e2e/hierarchy.spec.ts`. Exercise a renamed root with a conflicting legacy parent, id zero, missing vs null parents, mismatched key types, an offline unassigned station, socket-only discovery, a move and a removed membership. No automatic writes.
