# Static source inventory

[Counting method and exclusions](source-baseline.md). Source has 292 JS, 276 JSX and one CSS file. Paths below start at src unless specified. Active means a render or call path exists for on-premises. Visibility can still depend on state.

| Area | Files | Physical lines | Starting points |
|---|---:|---:|---|
| components/Telemetry |151|18,204|Telemetry → TelemetryLayout → TelemetryHeader and TelemetryTab |
| components/DeviceManager |107|10,169|DeviceManager → DvcMngrLeftSide and DvcMngrRightSide |
| utils |63|4,154|hooks, telemetryHelpers, converters, geoHelpers, usrMgmtHelpers |
| components/UserManager |32|2,678|UserManager, UsrMgmtTree, UsrMgmtTabs, CreateUserForm |
| components/TempDrafts |30|2,815|TempDraft experiments |
| components/AlertsPage and AlertPopUp |15|1,572|AlertsPage, AlertsSetsModal, ThresholdAlert |
| components/LabelManagementSystem |8|1,092|LabelList, LabelEditor, DeleteConfirmationModal |
| components/DefSettingsMenu |13|928|DefaultUnitsList, DefaultScalingList, DefaultStreamBlock, AutoBackupConfigs |
| components/GeolocationLayout |14|843|GeoMap, MapLayer, MapMarker, MapPopup |
| svc excluding demo directory |15|701|[service and event catalog](api-contracts.md) |
| style and context |13|1,252|themes, global, nulling.css, completedStyles and two feature reducers |

Selected areas only. Other groups include header, hierarchy, dropdowns, portals, pickers, scroll and loaders, 12 IconComponents files, 25 brand files, root providers, diagnostics and demo data.

## Entry and routes

public/index.html → index.jsx initializes createRoot. Without AUTH0_DOMAIN the render tree is UserContextProvider → ThemeWrapper → HashRouter with WSMgr, lazy AppHeaderOnPrem, lazy AuthRouteOnPrem and AlertPoUpSource. CPHI takes precedence in lazy selection. With a domain the entry renders ThemeWrapper and LoginPage. AuthRoute.jsx contains additional auth0login, admin and permission paths. AuthRouteCPHI.jsx defines a reduced telemetry, hierarchy and geo set. These are conditional legacy paths, independent of the two variants.

AuthRouteOnPrem.jsx defines the following hashes, each with an additional `/:brand` prefix form except draft. Header visibility from AppHeader/AppHeaderOnPrem.jsx.

| Hash | Reachability and content |
|---|---|
| #/telemetry | Header. Shared tree and tabs, details sidebar, trend charts |
| #/alerts | Header. Same layout with AlertsPage |
| #/device-manager | Header. Telemetry wrapper selects dvc-mgmt |
| #/label-management | Header icon. Telemetry wrapper selects labels-sys |
| #/geolocation | Direct. Same tree, satellite/map switch, markers, popup and map resize/centering |
| #/GeoDev | Direct demo, GeoDemo |
| #/user-manager | Direct. User tree, search, creation, editing, assignment and permissions UI |
| #/DeviceHierarchyMgmt | Direct. Older device/admin tables and ping experiments |
| #/svcdev | Direct diagnostic service controls, declared twice. Potential writes |
| #/default/draft | Explicit experiment route, chart, marker, file and 3D prototypes |
| #/ | AppLogo link. No explicit on-prem landing or wildcard element |

## Workflows and state

- UserContext.jsx reducer coordinates UUID, sockets, user/permissions, selected board, sensor types, accounts, hierarchy, connectivity, timestamps, units, periods, markers, recordings, labels, thresholds and priming. Mutable refs bridge socket callbacks and UI. ThemeWrapper honors system preference and IS_DARK_THEME. DvcMgmtContext tracks group, station, multisensor, monitoring, pool and accounts. UsrMgmtContext tracks users, parents, brands, assets, boards, creation and assignment.
- Telemetry.jsx hydrates on token, location and reload. Combines asset nodes and boards with non-null parents, maps missing parents to TOP_LEVEL and supplies broad placeholder permissions. HierarchyTree filters All/Connected/Not Inserted/Not connected/Error. Selection sets ID and board refs, loads markers and thresholds then dispatches selectedBoard. See [pipeline](architecture.md).
- TelemetryTab gates unselected state and switches grid, compact, list, single, turbidity or spectrum. It coordinates period, static range, per-tab scaling, legend, active axis and shared downloaded cache. ModelDetails includes GeneralView, connectivity, priming, MarkersView, and RecordingView. The AlertsView branch exists but its navigation entry is commented out. Marker gestures include drag overlay, tooltip and reposition confirmation. Recording workflows cover date-range creation, start across devices, stop, edit, delete and download.
- AlertsPage matches definitions by prop/valueType, defaults to base limits, supports editing, cancel, save and copying sets. WSMgr maintains keyed notifications, ThresholdAlert supports snooze. AlertPopUpSource mounts a persistent bottom-right stack limited to five. UserContext temporary highlights expire after 15 seconds.
- DeviceManager uses DvcMngrLeftSide for search, filters, sorting, draggable hierarchy, unassigned stations, node form, reassignment and delete confirmations. Right side displays serial, firmware and first/last connection. LabelManagementSystem manages name, color, sublabels and optional deletion of associated recordings. See [issues](known-issues.md) for incomplete paths.
- Settings initially select 30 seconds, live mode, unset dates and backup off. They persist INIT_UNITS, INIT_IS_CUST_SC, INIT_SC_RANGES, INIT_PERIOD, INIT_IS_STATIC, INIT_DATES and BACKUP_PER through useInitialTelemetryFilters. useAutomatedBackup and svc/autoBackupDB.js and autoBackupFS.js use directory handles, IndexedDB and file permissions. Interval writes test text or an NVIDIA-specific timestamp file. Preserve as uncertain, simulate filesystem in tests.

## Technical debt register

The user reports three years of changing requirements and patches. These are candidates for simplification during implementation. Compare fixtures and interaction results before replacement. See the [PSID and clock trace](telemetry-audit.md) for detailed dispositions.

| Category | Source evidence | Equivalence check and task |
|---|---|---|
| Patches and workarounds | Telemetry.jsx supplies broad temporary permissions and inserts ghost boards. converters.checkSensorInserted accepts two shapes. GeneralView and monitor mask different sensor bits | Keep behavior until verified across stale, missing and reinserted sensors. Q05, M12 and M21 |
| Redundant conditions and transforms | Telemetry.jsx repeats board lookup after a miss and resets every board inside an outer connectivity loop. HierarchyTree and converters normalize IDs differently | Compare final hierarchy, dispatch order, duplicate handling and selection. Consolidate only equivalent cases in M12 |
| Duplicated business logic | AlertsPage and AlertsSetsModal match prop/valueType and construct save objects with different disabled values. useChartData and useSpectrumData repeat cache eligibility checks | Share matching and range checks where proven. Keep payload differences and spectrum rules. M14, M20, M29 |
| Obsolete compatibility | WSMgr copy translates firmware buckets, old chart reads numeric key 2, unused CSV labels property rows psid. Placeholder imports outlive actual SpectrumTile rendering | Exclude inactive paths once import and output checks pass. Preserve API exceptions. M08, M10, M23 |
| Unnecessary branching | graphsSkeleton, tabList, telemetryProperties, GridView, CompactView and DefSettingsMenu separately apply build identity. eval parses fixed flags | Compare both build manifests, tab order, settings and restored preferences. M03, M08 and M13 |
| Processing and rendering | processSensorData copies and filters arrays on flush, useListViewGraphData rebuilds maps, useSpectrumData sorts maps, UserContext publishes broad updates. Telemetry repeats hydration and creates a cloud timer during render | Measure with identical replays, React profiler, fake timers and request counts. Keep output and lifecycle parity. M11, M14, M32 |

## Reachability limits

- DvcMngrRightSide contains the monitor and soft station wizard. isMonitoring starts false. Edit details is commented out and Back requires monitoring. DvcMgmtDetailsView toggles it in an older tree outside the current DeviceManager render. Treat as apparently unreachable through normal navigation. Preserve formula validator, configuration and calibration code pending review.
- No active import found for WSMgr copy.jsx or TelemetryChart copy.jsx. ListView renders ListViewGraph, not the similarly named ListViewGraphs. TelemetryFilters and ListViewFilters use useTelemetryDownloader. The older DownloadMenu is outside TelemetryHeader's render. Placeholder tiles are superseded as described in [variants](build-variants.md).
- cfg/obsolete and package scripts pointing to missing cfg/env/*.cfg and cfg/webpack/* are obsolete for the selected profiles. Duplicate svcdev routes add no distinct screen. Root Azurite data, crash dump and Dockerfile copy are outside the active build. Keep direct diagnostics, demos, conditional auth, alternate services and old UI available for comparison until disposition is approved.

## Dependencies

package.json declares React 18, Router 6, Webpack 5 and Babel. Active imports include styled-components and Roboto, MUI date pickers with Moment, React Toastify, Recharts, Three.js/GLTFLoader and react-custom-scroll. DvcMngrLeftSide uses useDevicesDnD. Legacy DeviceHierarchyMgmt and UserHierarchyMgmt import react-dnd, HTML5 backend and Minoru. Check direct declaration of react-dnd-html5-backend. Leaflet/react-leaflet serve geo. Auth0 packages support conditional auth. Review Emotion, MUI lab/icons, flat, i18n, rc-table, PapaParse, dat.gui and redis against retained consumers before porting. A declaration alone gives no evidence of runtime necessity. Preserve resources images, SVGs, themed logos, public model and favicon. No vendor code audit.
