# Build profiles, variants and hardware

## A2 build settings

LIVE_TIMELINE_MODE accepts continuous (default) or freeze. LIVE_TIMELINE_DELAY_MS defaults to 3000 and accepts zero for immediate continuous presentation. Freeze uses the newest valid device measurement without PC delay. OPTICAL_PERSISTENCE_MS defaults to 180000. Use decimal integers through 2147483647, positive for persistence. Values apply system-wide at build time. No user preference keys are added.

## Destination profiles

A1 adds optional public build variables for every profile. CONNECTIVITY_POLL_MS defaults to 10000 and CONNECTIVITY_OFFLINE_MS defaults to 120000. Use positive decimal integers through 2147483647 in milliseconds. Invalid values fail the build. The first poll is immediate. A report expires at the threshold using its own ts. A receipt ahead of the PC by at least the same interval also fails freshness. See [recovery safeguards](decisions.md#phase-19-client-recovery-safeguards).

Use [the local commands](../README.md). The 11 on-prem profiles use BE_URL with the port included, deriving the WebSocket base from the same origin. Only the production root builds use an empty origin. The two cloud_stage entries below are historical and excluded from the single-user build. No Auth0 environment values were imported.

## Verified profiles

cfg/webpack.config.js reads CFG_FILE selected by Windows npm scripts and cfg/common.env. Webpack development mode even for build scripts, Babel polyfill and JSX, dotenv plugins, explicit APP_VARIANT default empty and debug define. Dev host localhost:9202. Common services general.jsx, telemetryMgmt.jsx, userMgmt.jsx, sensorGroupMgmt.jsx and deviceMgmt.jsx selected by environment import strings. Common defaults HTTPS false, SHOW_SOFT_PARAMS false, query window 30000 ms, limit and TOTAL_DATA_POINTS 1000, connectivity interval 5000 ms, buffer 100 ms.

All 13 cfg/env/*.env stems below. build_* are production build configurations, others local development including remote connections. *_vok* identifies a remote worker profile and *_panel_pc* a specific machine. HTTP origins below use ws with same host/port and /api for sockets. HTTPS uses wss. Empty production origin uses same-origin /api for WS_API. No credentials included.

| Stems | Variant | HTTP origin |
|---|---|---|
| onprem, onprem_abs | NTU, ABS respectively | http://localhost:3000 |
| onprem_local_vok, onprem_abs_local_vok | NTU, ABS respectively | http://192.168.203.37:3000 |
| onprem_remote_vok | NTU | http://5.28.174.219:30003 |
| onprem_local_panel_pc | NTU | http://192.168.68.60:3000 |
| build_onprem, build_onprem_abs | NTU, ABS respectively | empty URL and port |
| build_onprem_debug | NTU | http://web-api:3000 |
| onprem_azure, build_onprem_azure | NTU | http://ezmems-phr-onp-sng.israelcentral.cloudapp.azure.com:80 |
| cloud_stage | NTU | https://ezmems-be-dev.azurewebsites.net |
| build_cloud_stage | NTU | https://ezmems-staging-be.azurewebsites.net |

DEBUG_WS_TELEMETRY is false for build_onprem and build_onprem_abs, absent in both cloud profiles and onprem_remote_vok, true in the remaining eight. Webpack tests for the exact string true. Preserve settings without logging sensitive content.

Dockerfile copies build/docker and nginx.conf into nginx:alpine, port 80. Nginx root /usr/share/nginx/html, try_files fallback /index.html, HTTP/1.1 upgrade headers, /api/ and /ws proxied to web-api:3000. Cloud stage output build/stage. .github/workflows includes Pages and Azure Static Web Apps deployment. Retain profile knowledge, target on-prem only.

## Exactly two builds

NTU omits APP_VARIANT. ABS sets APP_VARIANT=Absorbance in the three abs profiles. src/utils/appVariant.js trims and compares lowercased input. No other runtime switch. Source references below start at src.

| Layer | Shared | NTU | ABS |
|---|---|---|---|
| utils/telemetryHelpers/tabList.js | grid, compact, list, PRS, FLW, TEMP, EC, pH | turb90, turbD, turb180 | ABS, T90 |
| graphsSkeleton.js | TMP, PRS, FLW, EC, PH. Compact PRS, TMP, EC, FLW, PH | TURB1–6 | ABS and T90 |
| telemetryProperties.js PARAM_ID_LIST | TMP, PRS, FLW, EC, PH, ABS, T90, UV | plus TURB1–6, total 14 | filters TURBIDITY_PARAM_IDS, total 8 |
| TelemetryTab | SingleView for basic tabs, AllParamsView for composite tabs | TurbidityView with grouped channels | SpectrumView with channel chart, wavelength graph and static timestamp selection |
| DefSettingsMenu | units, scaling, streaming, dates, backup | three turbidity scaling entries | removes TURBIDITY_TAB_IDS, no corresponding spectrum entries in this array |

- isAbsorbanceVariant directly controls graphsSkeleton, tabList, telemetryProperties, DefSettingsMenu, GridView and CompactView. Graph lists determine tab flags, first-three default legend, legend chooser and axes. Grid separates temperature. Grid/compact skip ABS and T90 in ordinary tiles, map SPECTRUM_GRAPHS to SpectrumTile and add absorbance CSS class in ABS. Compact hides spectrum labels. List flow uses tab properties for static queries, PARAM_ID_LIST for merging and graphsSkeleton for lines. Saved legend flags cannot restore missing graphs. Check array-valued list rendering.
- _CODEX_ABS and _CODEX_NTU feed _CODEX_ABSORBANCE_PARAMS titled Absorbance Spectrum and Wavelength (nm). Imported by GridView and CompactView but no placeholder mapping there. _CODEX_AbsorbancePlaceholder.jsx and grid/compact styles remain, including commented CSS. No API mapping for placeholders. Source docs/absorbance-variant.md and tests/appVariant.test.cjs reflect an earlier stage. TDS, ORP and FC/TC definitions remain outside exported graph/tab compositions. Soft station creation is a separate workflow.
- PROP_NAMES, inverse mapping and PROP_NAME_LIST stay shared. Common ALL_TELEMETRY order is PRS,FLW,EC,PH,TEMP,ACC,T90IR,T90VS,TDBK,TDIR,TDVS,TDUV,ABS,T90,UV. Both builds accept these live and in full history and exports. TEMP maps to TMP. ACC drives orientation. Static composite queries use variant PARAM_ID_LIST, excluding ACC. [Processing](architecture.md) is shared.
- NTU TURB1/2 → T90IR/T90VS (90°, 880/465 nm, NTU), TURB3 → TDBK (180°, 880 nm, NTU), TURB4/5/6 → TDIR/TDVS/TDUV (direct 880/465/280 nm, AU). Offset ranges 0–6000 NTU or 0–3 AU. Basic ranges TMP 0–60, PRS −200–4000, FLW 0–60, EC 0–200, PH 2–12.
- ABS absorbance (AU) and T90 turbidity (NTU) read numeric keys 415, 445, 480, 515, 555, 590, 630, 680, 880 nm. UV-C/B/A ranges 240–280, 280–315, 315–410 nm. formatTelemetry.js projects UV-C ABS, UV-B ABS and UV-A ABS into ABS only. SpectrumTile uses latest UV then numeric values with missing segments padded. useSpectrumData normalizes templates and groups channel time series. No client derivation of absorbance from NTU identified.

## Hardware is independent

No explicit controller model discriminator found in the reviewed primary paths. No variant-specific controller selection, sensor type table, URL, payload rewrite or WS handshake identified. Derive behavior from actual board and sensor fields. Obtain confirmed controller names and samples before promising model parity.

- converters.formatBoardId removes leading sn case-insensitively, uppercases and replaces hyphens with underscores. HierarchyTree instead removes lowercase sn and uppercases. Telemetry.jsx can add unknown on-prem boards younger than seven days at TOP_LEVEL. Connected uses ts age under 120000 ms. UserContext checks UT64 and distinguishes unselected, unconnected, outserted, waiting and connected. Insertion helper accepts SENSOR_CONNECTED or connected. Exclude SENSOR_ID 0xffffffff when building sensors. Preserve MULTISENS_STATUS and nonzero latitude GNSS coordinates/time.
- GeneralView reads FW_REV, HW_REV, hex sensor ID and low four bits for sensor type. Older monitor uses low eight bits. ModelImage → MultisensorRenderer loads public/models/WMS_Multisensor_Aligned_Colored_m-1.glb and rotates normalized (−ACC_X, ACC_Y, −ACC_Z) toward world up, ignoring zero or nonfinite vectors.
- Identification uses c2dMsg. PrimingProcessModal steps cover insertion, pressure/flow, water filling and optics with countdowns of 10, 30, 0 and 60 seconds. Countdown effects submit PRS/FLW then TURB1/2/4/5/6 default offsets, with no ABS guard. Never exercise these against hardware automatically.
- Dormant DvcMngrMonitor registers voltage, temperature, network/logging, features, EC, turbidity, pH, flow, pressure, digital filter, MUX, absorbance, rates and two calibration panels regardless of variant. useDvcMngrGraphsData scales MON_MCU_TEMP, HS3003_TEMP and HS3003_HUM by 1/10. Placeholder text and local edit handlers require review.

## Command policy for the target

In ABS omit NTU-only command modules, TURB1–6 zero/clear requests and the timed optical priming action. Shared commands such as PRS/FLW require a reachable and capable device. Use the build-selected command registry and enforce it at dispatch, including timers. Telemetry visibility does not authorize commands. Spectrum offset Apply/reset remains deferred until a later reference sync. Keep spectrum visualization available.

## Proposed build selection

Resolve APP_VARIANT once in the Vite build and select one feature module through a build alias or equivalent static import. Keep one shell, one transport, the full shared property vocabulary, basic parameter views, history processing, controls and reusable styles. The selected module supplies ordered tab definitions, graph lists, composite property membership, scaling options, tile layout and specialized view registrations. NTU registers turbidity groups. ABS registers spectrum tiles, channel views and ruler. Shared views consume the selected definitions without reading the environment.

Preserve runtime selection of active tab, period, permissions, received channels, missing data, controller support, board state, sensor insertion and user actions. A hidden graph does not remove its property from shared wire acceptance. No build-dependent hardware inference. Apply the command policy above. Compare production bundle module lists, tab order, settings, legends and saved preferences for both builds. Explain any retained variant-only branch or shared import of specialized code. See M03, M08 and M28.

## Branding and target build

common.getBrand parses hash segments. AppHeaderOnPrem constructs prefixed links and AppLogo uses useCurrentLogo. default, demo and ezmems map to standard dark/light assets, renolit has distinct logos, unknown values fall back to orange. A single unbranded segment can itself be interpreted as a brand. Replace with typed build-selected default/Renolit registry of theme logos extensible to future fields. Remove route-dependent selection. Keep hash navigation, decide old link compatibility separately. Vite should expose only allowlisted public build values and preserve same-origin, localhost and LAN profiles.
