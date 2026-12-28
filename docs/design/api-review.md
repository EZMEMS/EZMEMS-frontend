# API usage and disposition

Static review of R (rewrite-reference 074105b) and D (phase7 fd51e2a through M16). Service names are basenames under src/svc. Component names locate the corresponding source files. See [wire details](../api-contracts.md), [Phase 7.5 call chains](../performance/transformation-inventory.md) L001–028, L054–077, L139–184, D001–058, D085–098 and D115–117. Counts below are per trigger in source, excluding remounts, development replay and retries. No live validation or permission to remove calls.

## Reads and initialization

Paths relative to `/api/`. R general.jsx and D general.ts unwrap data for ordinary reads. R **hydrate** means Telemetry.jsx on access token, location or reloadHierarchy change. In table order from recordings through labels it awaits seven calls before publishing the combined tree. A failure can prevent unrelated initialization. D UserContext.tsx bootstraps independently, then useHierarchy loads its pair together per authenticated location. D entries are explicit. Everything else is R only. **Keep**, **obsolete** and **defer** below are owner decisions. Timing changes are proposals.

| Method and path | Service, caller and frequency | Result used and loss if omitted | Loading decision, overlap or alternative |
|---|---|---|---|
| GET admin/getNewSessionUUID | userMgmt, AuthRouteOnPrem on mount, CPHI alternative. D userMgmt, UserContext on auth bootstrap | sessionUUID owns both socket URLs | **Keep** eager. No replacement by hierarchy UUID. Q14 on restart. |
| GET admin/getSensorTypes | deviceMgmt, same bootstrap, legacy AuthRoute on auth, R hydrate, DeviceManager per token, SvcDev load. D deviceMgmt at bootstrap | Type dictionary including descriptions. GeneralView and manager look up name by type bits. D stores lookup for future details | **Keep**. Reuse a session copy if refresh semantics hold. Lazy only before details with loading parity. Board flags lack descriptions. |
| GET recordings/getRecordings | recordsMgmt, hydrate, after edits, label cascade and RecListItem download trigger | id, name, description, board association, startedAt/stoppedAt, nested label and color for active status, ranges, controls, files | **Keep**. Needed for first recording indicators. Isolate from tree. Download refresh potentially redundant. No equivalent socket evidence. |
| POST admin/getSensorGroupHierarchyById | sensorGroupMgmt.loadHierarchyById({}), hydrate, UserManager load, SvcDev tree reload. D useHierarchy | assetHierarchy id, name, parent and manager metadata including description. No complete tree without it | **Keep** eager for tree. Reuse until edits with refresh. places incomplete. See [mapping](domain-glossary.md). |
| GET admin/getMyBoards | deviceMgmt, hydrate, UserManager and SvcDev load, DvcMngrLeftSide on missing createdAt. D useHierarchy | boards id and parentId for assignment, manager metadata, idKey for permissions | **Keep** for membership. Share with details where complete. Snapshot discovers boards but lacks verified assignments. Q18. |
| GET admin/getAlertTypes | deviceMgmt, hydrate and SvcDev load | AlertsPage / AlertsSetsModal need id, name, prop, valueType, units and value to build, edit and copy thresholds | **Keep**. Candidate to share and fetch before first alert editor. Incoming alerts do not supply the full definition set. Ignore psid for matching. Q11/Q22. |
| GET admin/getAllAccounts | userHierarchyMgmt, hydrate, DeviceManager per token and SvcDev load. UserManager call commented | Accounts state, DMDetailsSensor joins AccountSensors.AccountId to id/name for Assigned to, SvcDev lists and matches user accountId | **Obsolete**, approved for later removal from active on-premises flow. Retire duplicate loads and dependent cloud state together. Review residual labels. No replacement lookup. D absent. |
| GET labels/getLabels | labelsMgmt.getAll, hydrate, LabelManagementSystem after changes | Label id/name/color and nested sublabels for editors, recording choices and associations | **Defer** M24 Q08/Q23. Consider first label/recording use. Existing recording labels cannot enumerate unused options. |
| POST markers/getMarkers | MarkerMgmt, HierarchyTree per selection, DvcMngrLeftSide and older DvcMgmtHierarchy selection, after writes | Per board list with id/name/ts/color/description for overlays and editing | **Defer** M25 Q23. Preload before annotated view or retain selection timing. No overlay substitute. |
| POST admin/getBoardAlerts | deviceMgmt, HierarchyTree after markers on selection, AlertsSetsModal per source, SvcDev board change | alerts matched by prop/valueType and value, enabled thresholds and copy source | **Defer** M29 Q11/Q23. Possible shared board read with invalidation. Events cannot recover settings. |

HierarchyTree awaits markers and alerts before selection dispatch. D selects independently. Deferring either changes latency and failure behavior. Repeated reads may provide freshness after edits. No periodic HTTP refresh found in these paths.

## History and files

| Method and path | Service, caller and frequency | Inputs, outputs and timing consequences |
|---|---|---|
| GET telemetry/get | R telemetryMgmt.geTelemetryTimeFrameFromDB via Telemetry on board, DB dates or period change, fetchTelemetryByDate via useChartData and useSpectrumData on uncovered static requests. D telemetryMgmt.history via chartHistory / useChartData for board-period live backfill or history range/tab | Board, epoch bounds and metrics → error or results keyed by metric, rows including UT64, optional ts, selected fields. Keep on demand. Live frames cannot recover earlier data. R global and tab reads may overlap, spectrum asks for primary plus UV. D shares identical pending queries and reuses covered ranges. Q13. |
| GET telemetry/get with download=true | Both telemetryMgmt and useTelemetryDownloader on TelemetryFilters export, R ListViewFilters too. R DownloadMenu alternative passes downloadFileName to a service expecting fileName | All metrics, limit 500000 in hook, blob and completion status. No startup read. Keep independent of chart cache for original data. Q09/Q13 for content and cancellation. |
| POST recordings/downloadRecording | R recordsMgmt.download per RecordingView action, parallel JSON wrapper defined. D telemetryMgmt.downloadRecording adapter only | recordingId → opaque blob, name.zip in R. No automatic download. JSON helper cannot substitute for file bytes. Q09. |

Chart query keys are `boardId, propNames, tsFrom, tsUntil, limit, download` and optional truthy `props` on reads. Comma-separated names, default limit 1000 and download false. Preserve exact IDs in D despite R sn-prefixed paths. No explicit averaging, normalization, interpolation or gap option found. Limit alone proves no server algorithm, range clock or hard returned count. See [processing ownership](system-configuration.md).

## Writes and follow-up reads

R only. All POST, lazy once per action unless stated. No startup dependency, alternate authoritative writer or verified interchangeable request. Suppressing one loses the named operation. Preserve contracts pending feature review. Success means the caller relies on completion or local state, with no required response field identified unless listed. Reload means the corresponding read above. Only mocks or separately authorized manual tests.

| Path and service | Trigger, caller, result and dependency |
|---|---|
| admin/addAsset, admin/editAsset, admin/deleteAsset • deviceMgmt | NodeManagementForm create/edit and DeleteMachineConfirmation delete → hierarchy reload. Calls can race refresh where not awaited. Q18. |
| admin/assignBoardToAsset • deviceMgmt | DragAndDropConfirmation move or unassign → local parent and reload. SvcDev uses idKey instead. Q18. |
| admin/saveBoardAlerts • deviceMgmt | AlertsPage save → local thresholds, unsnooze removed conditions. AlertsSetsModal one per checked target except source → close on completion. SvcDev diagnostic save. Preserve IDs, full definitions, enabled, numeric value or copy fallback and existing psid fields at boundary pending Q11. |
| telemetry/c2dMsg • telemetryMgmt | GeneralView identification click sends boardId and random msg. Logs completion, no response field used. No replay. |
| telemetry/setZero • telemetryMgmt | setZeroHandlers.changeOffsets via OffsetModal apply, SensorInsertionStep completion, PrsAndFlwPrimingStep every 5 s and TurbAndAbsPrimingStep every 10 s during priming. SvcDev manual. Wrapped result/error. These repeated writes affect hardware. Exclude NTU-only paths in ABS. |
| telemetry/clearZero • telemetryMgmt | OffsetModal reset, SpectrumOffsetModal reset path → wrapped result/error, dialog close. Spectrum apply unfinished. Q04/Q11/Q15. |
| markers/saveMarker, markers/editMarker, markers/deleteMarker • MarkerMgmt | MarkerModal create/edit, MarkerRepositioningModal drag confirmation, DeleteModal delete → reload markers. Edit also consumes returned record and ts for local placement. |
| recordings/addRecording, recordings/startRecording, recordings/stopRecording, recordings/editRecording • recordsMgmt | AddRecordingModal historical range, RecStartMenu start, RecStopMenu stop, RecEditModal edit → reload records for status and ranges. |
| recordings/deleteRecording • recordsMgmt | DeleteModal confirmation or LabelManagementSystem optional fan-out per associated recording → reload. Different boardIds presence, Q08. |
| labels/addLabel, labels/updateLabel, labels/deleteLabel • labelsMgmt | LabelManagementSystem create → id for children, update metadata, delete → optional recording cascade. Reload labels. Q08 on missing auth arguments. |
| labels/addSubLabel, labels/deleteSubLabel • labelsMgmt | Create issues one add per child using label_id. Edit diff adds/deletes commented. No active delete found. Q08. |

## Additional surface

R only. Under `/api/admin/` unless qualified. Each listed action runs once per trigger where reachable. Direct, alternative and legacy components have no verified need at on-premises startup. Keep scoped to those features pending Q07/Q11. Losing a call affects the listed function. No alternate source established except duplicate service paths below. **Wrapper** means no executable caller located, hence no observed frequency, consumed fields or proven removal impact. No removal proposed for uncertain routes.

| Method and operation | Service and dependency |
|---|---|
| GET getAllUsersUnderMe | userHierarchyMgmt.load on UserManager, SvcDev, UserHierarchyMgmt and DeviceHierarchyMgmt loads. User id/parentId/name, profile and permission flags drive trees. |
| POST getUserBrandsByAuth0id, GET getUserByToken | userMgmt, legacy AuthRoute auth initialization for brands and requestingUser/sessionUUID. UserManager and SvcDev request brands per user. D brand is build-selected, bootstrap independent. |
| POST getUser, updateUserHierarchy | userMgmt.loadUser for UserHierarchyMgmt edit uses first record. userHierarchyMgmt drop checks message OK for parent change. |
| POST createUser, updateUser, deleteUser | userMgmt and overlapping userHierarchyMgmt create/delete. CreateUserForm, UsrMgmtEditUserForm, UsrMgmtMainTab, UsrMgmtTree and older UserHierarchyMgmt on submit, permission change, move or delete. Updated user or completion drives local refresh. SvcDev updates selected user. |
| POST getUserAssetPermissions, getUserBoardPermissions, updateUserBoardAssetsPremissions | deviceMgmt, UsrMgmtAssignDvcs per selected user reads permissions by AssetId and BoardIdKey, saves both on submit and refreshes. SvcDev also joins board permissions by idKey. Keep endpoint typo. |
| POST updateBoardUserPermissions, addBoardUserPermissions | deviceMgmt, SvcDev save/add replaces board.UserPermissions with response. Distinct from bulk update. |
| POST getSensorPermissions, saveSensorPermissions | deviceMgmt, SvcDev selection and save, permission object for selected sensor. |
| POST uploadLabFile | SvcDev direct fetch on CSV file choice for beverage detection, multipart file, JSON result logged. No active telemetry dependency identified. |
| POST getSensorByGroupId | sensorMgmt, DeviceHierarchyMgmt type 3 selection → first sensor or null, boardId/sensorId for legacy ping. Same screen expects sensorGroupHierarchy from hierarchy read, unlike current assetHierarchy. |
| GET getAllUsers, getAccount, getDataSchema | Wrappers in userMgmt.loadUsers, userHierarchyMgmt and general.loadDataSchema respectively. Account belongs to retired cloud domain. No separate approval to delete legacy contracts. |
| GET getAllSensors, POST createSensor, updateSensor, deleteSensor, /api/telemetry/changeOffset | sensorMgmt wrappers. OffsetModal old changeOffset invocation commented. Active offsets use setZero/clearZero. |
| GET getAllSensorSchemas, POST createSensorSchema, updateSensorSchema, deleteSensorSchema | sensorSchemaMgmt wrappers. Separate admin functions, no telemetry routing dependency. |
| GET /api/labels/getLabel?id=, /api/labels/getSubLabel?id= | labelsMgmt wrappers. Current editor uses list. Q08. |

Comment-only adapters have zero traffic through those definitions. deviceMgmt GET getMySensors and POST getUserBoards, sensorGroupMgmt POST loadGroupVisibility, updateGroupVisibility, createSensorGroup, updateSensorGroup and deleteSensorGroup. DeviceHierarchyMgmt still references missing visibility and group methods. Admin refresh expects GET telemetry/getCacheSnapshot but telemetryMgmt definition is commented. Configured telemetry/getEvents has no active SSE consumer found. These are potential obsolete paths or broken diagnostics, pending Q07/Q11. Demo services, local model/assets, browser storage and scheduled backup test text are outside backend traffic.

## WebSockets and M11/M12 corrections

Both connect using the session UUID and existing authorization. R WSMgr.jsx via sensorGroupMgmt and telemetryMgmt. D components/WSMgr.tsx via svc/socketSession.ts and socketChannel.ts. Open each channel once per authenticated session and restore on reconnect. See [recovery evidence](../performance/current-pipeline.md). Neither channel replaces the other.

| Operation under /api/telemetry | Current behavior | Owner target and dependency |
|---|---|---|
| connectivity/{sessionUUID} | R WSMgr 80–98, 241ff sends truthy boardId array when hierarchy available and on refresh, cfg/common.env interval 5000 despite 10 s comment. WSMgr copy duplicates old path. D restorePolling sends only with nonempty ids on open or list change, then every 5000 ms. | **Keep** eager even with empty directory. Send exactly `[]` every 10000 ms. Propose immediate initial and reconnect poll. Complete boardInfo snapshots include offline boards. Read BOARD_ID, ts, BOARD_STATUS, SENSOR_CONNECTED, SENSOR_ID and diagnostics. Losing polls loses discovery and freshness. |
| live/{sessionUUID} | R sends `{boardId}` on selection or 5 s readiness retry. D sends latest selection on open/change, reconnects live on deselect. One selected board, propNames rows or alert.prop with BOARD_ID, when, alertType, value and payload. | **Keep** session channel for alerts. No multi-board request or fabricated unsubscribe. Live data only for selected board. D highlights by board and metric, R also toasts and snoozes. History remains independent. |
| ping/{uuid} | R DeviceHierarchyMgmt manual ping expects SensorMgmtSvc.c2dMsg result uuid, then authenticate frame on open. Method absent in sensorMgmt. No active response dependency verified. | Legacy diagnostic only, Q07. No recurring heartbeat or D equivalent. |

- **M11** decouple restorePolling from ids and setPollingBoards. Narrow connectivity send shape. Keep membership updates and cancellation in canCommand, retain selection and alert safeguards. One timer across open, retry, offline, disposal. Keep snapshot replacement, fragment handling, stale generation rejection, expiry at age ≥120000 ms based only on ts. Move both durations into build settings. Never advance UT64 with ts as R does.
- **M12** stop using combined hierarchy as poll input. R Telemetry.jsx excludes null parents and decorates rows for polling. Preserve tree, search, counts, device details and permission consumers independently. D useHierarchy waits for directory success, gates discoveries by seven days and wasListed and can clear selection on directory refresh. Reconcile complete snapshots independently of that gate. Distinguish omission, unassignment, permanent removal and command authorization (Q15/Q18). No synthetic keys. Keep offline history selectable and loss-triggered command cancellation.
- Future mocked session and hierarchy tests must cover empty startup, changing membership without extra polls, 9999/10000 ms, reconnect, 119999/120000 ms, stale and absent reports, old offline discoveries, sensor replacement and switching selected live board. Keep local UI ticks, 15 s alert expiry and transport backoff separate from request counts.
