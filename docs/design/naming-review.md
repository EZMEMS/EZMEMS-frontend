# Naming review

A2 adopts deviceTime and receivedAt on samples while preserving UT64 and ts on the wire. Metric registry and presentation renames remain separate.

## Phase 7.9 status

A1 applies Place, PlaceId, PlaceNode, Station.placeId, buildTree, StationTree, StationItem, placeApi.list, boardApi.list and boardApi.getSensorTypes. The Board report hook is useBoardReports. Connectivity uses receivedAt for ts, setMembers for the command gate and sentBoardId for the live send. Sensor hardware fields, API spellings, user-visible labels and CSS contracts remain unchanged.

Remaining names below are grouped for later authorized work.

- A2–A4 telemetry and history — Metric, Sample.metric, TimedSample, latestDeviceTime, updatedMetric, metricByParam, paramByMetric and HistoryQuery.
- Presentation — Series, markGaps, isHistory, SingleChart and SettingsDialog where the responsibilities match.
- Shell and management — SocketProvider, sessionApi, StationSidebar, DraggableTree, PlaceForm, DeletePlaceDialog and DeviceManagerProvider. Keep changes local to the feature involved.

## Original inventory

[Glossary](domain-glossary.md) terms are confirmed. These are migration candidates only. R = reference, D = destination, paths relative to src. Basenames also identify co-located component folders. No owner review needed for internal spelling or glossary alignment unless the last column gives a question. Keep existing layers, routes, styling contracts and visible text. Update imports, mocks, stories where present and tests together when authorized.

| Current name and location | Meaning and recommendation | Compatibility and owner gate |
|---|---|---|
| D svc/sensorGroupMgmt.ts Asset, AssetId, assets, asset | Logical location, key, list and guard → Place, PlaceId, places, isPlace. No physical asset implied. | Preserve assetHierarchy, assetId, assetName on wire. Q18 for exceptional records. |
| D utils/hierarchy.ts Group, groups, buildDevicesHierarchy | Recursive PlaceNode, nodes, buildTree in hierarchy module. R utils/usrMgmtHelpers/hierarchyBuilder.js also builds user trees, so use buildStationTree there for disambiguation. | Keep chart groups, measurement grouping, permission groups and users distinct. |
| R DeviceManager machines, originalMachines, NodeManagementForm, DeleteMachineConfirmation | Places, originalPlaces, PlaceForm, DeletePlaceDialog. Deletion targets a logical record. | Preserve confirmation and payload. No automatic deletion. |
| D components/HierarchyTree/DevicesHierarchyTree.tsx and HierarchyTree.tsx, R DevicesHierarchy/DevicesHierarchyTree.jsx | Recursive view → StationTree. Keep HierarchyTree wrapper or call it StationBrowser if needed to distinguish filters and selection. | Preserve search, counts, keyboard and status behavior. |
| D Station.parentId, Asset.parentId, R Telemetry.jsx sensorGroupHierarchies, relevantGroup in DvcMngrLeftSide | Use Station.placeId for membership, Place.parentPlaceId for ancestry. Mixed rows → nodes, selected board row → station. | Map per operation. No global parentId replacement. Q18. |
| D svc/sensorGroupMgmt.ts sensorGroupMgmtSvc.loadHierarchyById | placeApi.list in a proposed placeApi module. Reads the flat hierarchy with no ID argument. | POST {} and original path. |
| D svc/deviceMgmt.ts deviceMgmtSvc.getMyBoards, getSensorTypes | Prefer boardApi.list and boardApi.getSensorTypes for board-oriented adapter. stationApi fits a station-facing facade only. Keep one module for now. | Preserve directory join. R deviceMgmt also writes Places and permissions, avoid a blanket rename. |
| Both svc/userMgmt userMgmtSvc, R userHierarchyMgmt | userApi for user operations, sessionApi or userApi.getSession for bootstrap. D currently supplies only UUID. | Preserve getNewSessionUUID transport. Cloud scope Q07. |
| D components/WSMgr.tsx, R WSMgr.jsx and sendConenctivityRequest | SocketManager or SocketProvider for context owner, poll for connectivity request. Fix typo and keep socketSession and socketChannel separate. | Keep two channels and independent retries. |
| R components/PopupMgr.jsx, both DefSettingsMenu | PopupManager if retained, SettingsDialog for the modal default editor. | Keep portal, focus and draft semantics. Popup route scope Q07. |
| R Telemetry/TelemetryTab/components/SingleView, SingleViewLineChart | SingleView coordinates controls, so keep it. SingleChart fits the plot. | Preserve tab IDs, extra traces and brush behavior. |
| R DeviceManager/components/DvcMngrLeftSide, DvcMngrDragableHierarchy, context/DvcMgmtContext.jsx DvcMmgtContextProvider | StationSidebar, DraggableTree, DeviceManagerProvider. Expand opaque abbreviations, fix draggable and transposed letters. | Keep manager separate from read-only tree. |
| D utils/telemetryProperties.ts Property, registry.ts propertyByParam, paramByProperty, properties | Metric, metricByParam, paramByMetric, metrics. Parameter remains a presentation alias. | Preserve prop, propNames, dictionary properties, tab casing and TMP preference fallback. |
| D utils/telemetryRows.ts Wire, Sample.property, Timed, deviceTimestamp, serverReceivedTimestamp | Keep Wire for arbitrary raw records. Message for parsed socket envelopes, msg locally. Sample.metric, TimedSample, deviceTime, receivedAt distinguish validated time from optional fields. | UT64, ts unchanged. Do not rename marker ts by analogy. |
| D utils/formatTelemetry.ts Point, timestamp, values, bridgeGaps | Keep Point, values and explicit chart timestamp. Series for a collection where useful. markGaps describes annotating points in place. | Separate overlays before changing representation. Q19. |
| D utils/telemetryState.ts updatedTS, updatedPropName, static, R RT/DL and isStaticTime | latestDeviceTime for the board high-water mark, updatedMetric for the triggering stream. live/history and isHistory for query mode. Download state remains separate. | Keep INIT_IS_STATIC and action compatibility. Q16. |
| D useHierarchy, useChartData, useBoardsConnectivity, useTelemetryState, R useListViewGraphData | Keep concise hooks. useBoardReports for the board snapshot, useListSeries for joined observations if ticks and axis layout stay explicit. | Preserve subscription granularity and memoization. |
| D svc/socketSession.ts ids, setPollingBoards, wasListed, subscribedBoard | eligibleIds and setDirectory or setEligibleBoards for membership, keep wasListed while policy pending. sentBoardId clarifies local send without acknowledgment. | Remove ID polling dependency later. Q15. |
| R telemetryMgmt.jsx geTelemetryTimeFrameFromDB, D telemetryMgmt.ts history, Query | Typo and storage assumption → history or getHistory. HistoryQuery if imported broadly. | Preserve query spelling and download behavior. |
| R updateUserBoardAssetsPremissions, OUTSERTED in D utils/hierarchy.ts | updatePermissions in scoped user adapter and notInserted internally. | Misspelled endpoint and existing status keys at boundaries stay exact. |
| D config/index.ts api.pollingMs, queryLimit, utils/connectivity.ts freshnessMs | connectivity.pollMs, history.limit, connectivity.offlineMs in build settings. Distinguish transport, rendering and expiry. | APP_VARIANT, deployment profiles and environment keys unchanged. |
| D utils/registry.ts and svc/socketChannel.ts Channel | Optical channel vs socket kind. Keep Channel within optical module, SocketKind at transport boundary. | Preserve literal live/connectivity, UV bands and numeric keys. |
| D config/types.ts opticalProperties, utils/telemetryProperties.ts isTelemetryProperty and allTelemetry | opticalMetrics, isMetric and allMetrics in a metrics module. All three describe codes, not measured values. | Preserve selected build membership and API spelling. Q01 for optical coverage. |

## Conventions

Keep components, svc, utils, context, config and feature-local files. Avoid mechanical folder flattening. Replace internal all-caps mutable names and long repeated prefixes with contextual verbs such as `store.append(sample)`. Reserve suffixes for actual roles (Ref, Dialog, Api, Ms). Keep units on durations. Use explicit BoardId and PlaceId at ambiguous joins, plain id locally. Do not introduce classes to rename factories, wrap every array, expand scoped x/y coordinates or change hardware codes. Old copies, commented branches and draft components are evidence for review, outside a rename pass.
