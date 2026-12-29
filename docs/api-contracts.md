# Observed wire contracts

For current requirements and the complete caller inventory see [Phase 7.6 API review](design/api-review.md). The observations below include superseded ID polling and cloud accounts. D31–D33 require assetHierarchy with canonical parentPlaceId, membership from getMyBoards and connectivity snapshots requested with [] every 10000 ms. A1 implements these contracts with an immediate open poll. The destination had no active getAllAccounts call. Chrome checks for its absence.

Static client evidence supplemented by owner-provided captures on 2026-12-23. Paths below use src/svc filenames and component callers. Treat all operations as mocked during development tests by default. No backend validation performed. Endpoint names do not confer permission to call them.

## Transport and initialization

general.jsx joins BE_URL, optional colon plus BE_PORT and service path. GET and POST use bearer authorization. GET resolves JSON.data and rejects non-OK without a detailed payload. POST serializes JSON, resolves own data property or whole response, rejects non-OK parsed JSON, propagates fetch/parse errors. Preserve specialized handling below. Never log authorization, complete socket URLs or event objects with credentials.

AuthRouteOnPrem.jsx launches userMgmt.getNewSessionUUID (empty auth argument) and deviceMgmt.getSensorTypes (no argument) independently. Store sessionUUID and types. utils/auth0-bypass.js reports authenticated and supplies the placeholder asynchronously. Telemetry.jsx acquires it and dispatches updateAccessToken. WSMgr waits for authenticated session. Do not substitute login or skip initialization.

Relative to `/api/admin/`, GET getNewSessionUUID → {sessionUUID}, getSensorTypes → sensor type lookup, getMyBoards → {boards}, getAlertTypes → definitions, getAllAccounts → accounts. POST getSensorGroupHierarchyById with {} → {assetHierarchy}. Telemetry.jsx requests recordings, hierarchy, boards, types again, alert types, accounts and labels on hydration. HierarchyTree.jsx loads markers and board alerts on selection.

## History and exports

- telemetryMgmt.jsx geTelemetryTimeFrameFromDB uses bearer GET `/api/telemetry/get`. utils/telemetryQuery.js URLSearchParams keys propNames (comma joined), boardId, tsFrom, tsUntil (epoch ms), limit, download (default false), optional truthy props. Full JSON returned, HTTP failure throws status error. Telemetry checks error and results. fetchTelemetryByDate.js returns results keyed by canonical property, each an array of raw rows with UT64. See [processing](architecture.md).
- Initial selection/time change uses ALL_TELEMETRY, default limit 1000, live now minus period to now or static endpoints. useChartData derives tab names. useSpectrumData asks for the chosen spectrum plus UV. No variant-specific service branch.
- TelemetryFilters and ListViewFilters → useTelemetryDownloader → same GET with download=true, ALL_TELEMETRY and limit 500000. Blob passed to telemetryFileLoader. Hook defaults to telemetry_BOARD_from_START_to_END.xlsx using YYYY-MM-DD_HH-mm-ss. Service fallback telemetry.csv.gz. RecordingView uses separate ZIP flow. BE_PATH_SSE_ALL is configured as api/telemetry/getEvents. No active SSE consumer identified in the primary flow.

## Property and time compatibility

Follow [domain rules](domain-knowledge.md) and [occurrence register](telemetry-audit.md). Use exact property identifiers for telemetry selectors and results. Never send a psids history selector. Treat the optional props query independently. Preserve both UT64 and ts at ingress. Query range units, server filtering clock and blob columns require confirmation. Browser date values alone do not establish server semantics.

**Confirmed by owner and captures, 2026-12-23**

- Live messages carry BOARD_ID as a string and propNames as a string array. Process each known property once, including combined EC, PH, TEMP and ACC frames. Ignore singular propName, PSID and SCHEMA. Preserve the raw payload. Primary FLW is selected by build configuration from FLW_MEAN for both products.
- History returns results keyed by property. Empty arrays are valid. A row can contain shared measurements, Time and Elapsed. Use only its dictionary key for routing and the requested board when BOARD_ID is absent. No ts is required for charting.
- Connectivity returns a boardInfo array. Preserve diagnostics, BOARD_STATUS and SENSOR_CONNECTED separately. The freshness check compares now against numeric ts with the reference strict 120000 ms threshold. The seven-day unknown-board filter is a separate operation.
- UT64 is device measurement time and ts is last server receipt. Both are Unix milliseconds. Plot UT64 unchanged. No inferred latency, cross-clock substitution or change to query semantics.

Current getBoardAlerts callers use boardId alone except SvcDev. saveBoardAlerts callers send psid 2. Source documentation explicitly leaves the save requirement open. Preserve the top-level field and any pass-through definition fields in the dedicated service serializer pending Q11. Keep compatibility invisible to threshold matching, calculations and state.

## WebSockets

WSMgr.jsx with sensorGroupMgmt.jsx and telemetryMgmt.jsx opens WS_API plus `/telemetry/connectivity/{sessionUUID}` and `/telemetry/live/{sessionUUID}`. Both append a token query parameter. WS_API includes /api. Legacy ping belongs to DeviceHierarchyMgmt.

- Connectivity sends the JSON array of truthy hierarchy boardIds when open, on hierarchy refresh and every 5000 ms. Clean interval on effect disposal. Incoming boardInfo array is grouped by formatted BOARD_ID, later fields merged, UT64 advanced using ts where missing or newer. Dispatch setBoardsConnectivity. See [hardware mapping](build-variants.md).
- Live selection resets buffer, sends {boardId} when open or retries every 5000 ms until ready. Parse JSON. Ignore error, otherwise propNames takes precedence over alert. Check selected ID, split row into one per propName, normalize BOARD_ID, pass UT64 rows through buffer and dispatch addSensorData. Malformed live JSON is swallowed. Connectivity lacks equivalent catch.
- alert requires prop. Preserve BOARD_ID, prop, alertType, when and payload. Store temporary alert, key ongoing data by board/property/type, update toast by ID or create one, suppress before snoozedAt + snoozeTime, reset via unsnoozeAlerts. ThresholdAlert converts payload[prop] into selected units.
- Unclean close code 1006 reacquires auth and recreates that socket. Live restores onmessage and refreshes selected subscription. Connectivity recreation lacks the initial onmessage assignment. No general retry/backoff or session effect socket teardown found. Characterize before changing.

Target changes under D12–D14 supersede the observed lifecycle gaps. See [socket recovery](architecture.md#socket-recovery-and-device-access). Keep historical GET requests independent of socket readiness. Do not dispatch device commands while unreachable. Never send NTU-only commands from ABS. Spectrum offset commands remain deferred.

## Mutation and read contracts

Methods below are POST unless marked GET. Preserve spelling and ID casing. All state-changing actions require mocks or manual user execution.

| Prefix under /api | Methods, request and response use | Source |
|---|---|---|
| admin | getBoardAlerts {boardId} → {alerts}. saveBoardAlerts {boardId,alerts,psid:2} with full definitions plus enabled and numeric value. Copy uses source board and target IDs, disabled fallback empty string | deviceMgmt.jsx, AlertsPage, AlertsSetsModal |
| admin | addAsset {parentId,assetName,description}, editAsset adds assetId and maps TOP_LEVEL to empty parent, deleteAsset {assetId}, assignBoardToAsset {boardId,assetId} with null to unassign | NodeManagementForm, DeleteMachineConfirmation, DragAndDropConfirmation |
| telemetry | c2dMsg {boardId,msg} for random identification command. setZero {boardId,userSetZero} where userSetZero is JSON text of [{name,value}]. clearZero {boardId,params} where params is JSON text of [{name}]. Helpers wrap success or error | GeneralView, OffsetModal, priming steps, utils/telemetryHelpers/setZeroHandlers.js |
| markers | getMarkers {boardId} → list. saveMarker {name,boardId,ts,color,description}, editMarker uses markerId in place of boardId, ts ISO. deleteMarker {markerId}. Reload after edits and reposition | MarkerMgmt.jsx, MarkerModal, MarkerRepositioningModal, DeleteModal |
| recordings | GET getRecordings → list. startRecording {boardIds,name,description,label_id?}, start and edit support sub_label_id in the reference contract comments, pending server validation. Historical addRecording adds ISO startedAt/stoppedAt for a historical range. stopRecording {recordingId,boardIds}. editRecording {recordingId,name,description,label_id?}. deleteRecording {recordingId,boardIds} or just recordingId from label cascade. Refetch list | recordsMgmt.js, AddRecordingModal, RecStartMenu, RecStopMenu, RecEditModal, DeleteModal |
| recordings | downloadRecording {recordingId} via direct authorized JSON POST → blob with name.zip from RecordingView. Separate general POST wrapper also exists | recordsMgmt.js |
| labels | GET getLabels → list, getLabel?id= and getSubLabel?id= also defined. addLabel {name,color} → id, updateLabel {id,name,color} or owner-confirmed sublabel rename {label_id,name}, deleteLabel {id}, addSubLabel {label_id,name}, deleteSubLabel {id} wrapper. Reload labels and optionally records | labelsMgmt.js, LabelManagementSystem |

### Additional service surface

These wrappers in src/svc require caller review for direct-only and legacy workflows. Their presence does not imply active UI. Under /api/admin, general.jsx GET getDataSchema. deviceMgmt.jsx POST getSensorPermissions, saveSensorPermissions, getUserBoardPermissions, updateBoardUserPermissions, addBoardUserPermissions, updateUserBoardAssetsPremissions (source spelling), getUserAssetPermissions. sensorMgmt.jsx GET getAllSensors, POST createSensor, updateSensor, deleteSensor, getSensorByGroupId and separate /api/telemetry/changeOffset. sensorSchemaMgmt.jsx GET getAllSensorSchemas and POST updateSensorSchema, createSensorSchema, deleteSensorSchema.

userHierarchyMgmt.jsx GET getAllUsersUnderMe, getAllAccounts, getAccount and POST updateUserHierarchy, createUser, deleteUser. userMgmt.jsx GET getAllUsers, getUserByToken and POST getUser, getUserBrandsByAuth0id, updateUser, createUser, deleteUser. Preserve pass-through objects if retained. Demo stubs, SvcDev and diagnostic ping calls are outside the normal transport contract.
