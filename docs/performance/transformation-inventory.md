# Transformation inventory

[Map and evidence](data-flow-overview.md) · [Costs](complexity-model.md) · [Classification](technical-debt.md)

320 static stages. L001–L200 refer to rewrite-reference 074105b. D001–D120 refer to phase7 e985894. Paths are relative to the corresponding repository. IDs identify functional steps, including conditional, setup and diagnostic paths. They do not count calls or executable statements. Caller → local function, component or named block plus inclusive lines identifies the operation. Source ranges may overlap when a function performs several jobs. Grouped syntax such as destructuring and spreads is counted with its transformation.

## Reading a row

- **When** gives one invocation per listed trigger or eligible unit unless qualified. For example a property row is repeated P times for P accepted names, a render row once per invocation of that component, a channel row once per channel and a dataset row once per applicable rebuild. Conditions can give zero. Timer intervals are nominal. No production rates or React commit counts are known.
- **Flow** describes the input, transformation, immediate purpose, output and consumer. Names of callers include effects and conceptual blocks within the cited function. Code shows mechanics. **Class** is an assessment of present necessity, never evidence of a historical author's motivation. B has documented domain support. For all other rows original business motivation is unknown unless separately documented. A wire dependency does not prove the server requires every field.
- A = observed API contract, B = confirmed business rule, U = current UX, L = library interface, I = internal architecture, C = compatibility, R = potentially redundant, ? = purpose uncertain. One primary class per row. See [debt](technical-debt.md) for mixed cases.
- **Memory** uses + for explicit new container, instance, element or generated text, m for mutation of existing state, refs, collections or DOM. Absence indicates no material explicit operation of that kind identified locally. Building a fresh object alone is allocation. Final t = transient or forwarded, s = survives the call in memory, w = persistent settings or file path. Temporary work can accompany s or w. Browser downloads end at handoff. Costs and flags exclude invoked stages unless stated.
- **T/S** gives estimated time and peak additional logical space, one expression when both have the same upper bound. 1 means bounded work for fixed fields. Sorting budgets allow linear scratch. The same N can denote the relevant input history length or merged length. S sums stream lengths. M counts input rows. K counts possible streams or definitions. F counts row fields. L counts wavelengths. U counts distinct times. D counts reduced points. q counts pending rows in one stream, Q across streams. E counts evictions, g a gap. H counts hierarchy nodes, B board reports or IDs, X extra stations, J relevant related metadata including associations, A listeners, Y cache entries, C plotted series or tiles, W serialized input/output size, Z settings size, V model size. Details in [model](complexity-model.md). Neither engine-specific copies nor network time are implied.

## Reference · setup and connectivity

### L001 · index.jsx

`src/index.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L001 | 67-78 · on-prem root → render | boot | Provider, router, socket manager and alert surface → persistent consumers across routes | I | +s | 1 |

### L002 · telemetryProperties.js

`src/utils/telemetryHelpers/telemetryProperties.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L002 | 5-64 · module → registry | init | Property aliases, inverse entries, filtered params, full names plus ACC and ordered wavelength arrays → processing and queries | I | +s | K |

### L003 · graphsSkeleton.js

`src/utils/telemetryHelpers/graphsSkeleton.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L003 | 1-90 · module → graphsSkeleton | init | Basic and build-selected optics → graph arrays, compact order and legend factories | U | +s | K |

### L004 · useInitialTelemetryFilters.js

`src/utils/hooks/useInitialTelemetryFilters.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L004 | 5-50 · provider/tab/settings → useInitialTelemetryFilters | each hook render | Seven storage probes, seed absent JSON defaults, reread and parse values, wrap dates as Moments → controls and initial context | C | +mw | Z |

### L005 · UserContext.jsx

`src/UserContext.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L005 | 143-230 · root → provider | provider render | Construct candidate state, date values, refs and maps → reducer and persistent refs, later initializer arguments transient | I | +s | Z |

### L006 · Telemetry.jsx

`src/components/Telemetry/Telemetry.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L006 | 161-192 · route → hydration effects | mount then token/location effect | Token → sequential recordings, assets, boards, sensor types, alert types, accounts and labels → context dispatches, sizes include related metadata | I | +s | H+B+J |
| L007 | 193-253 · hydration → node assembly | directory load | Drop null parents from combined polling list, spread nodes, search parents/children, attach permission defaults → hierarchy and ref | C | +ms | H²/H |

### L008 · WSMgr.jsx

`src/components/WSMgr.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L008 | 14-25 · root → WSMgr | context render | Configured buffer duration → candidate processor and map for useRef, first retained | R | +t | 1 |
| L009 | 124-143 · connection effect → createWebSocket | channel attempt | Session and channel service → socket with lifecycle handlers | I | +s | 1 |
| L010 | 246-258 · WSMgr → initial effect | eligible session effect | Obtain authorization, create two channels, assign message handlers and publish sockets | A | +s | 1 |
| L011 | 80-98 · WSMgr → poll effect | hierarchy/socket dependency | Clear prior interval, initial request and configured poll timer → connectivity requests | I | ms | 1 |
| L012 | 241-244 · poll → sendConenctivityRequest | ready poll | Filter hierarchy, project IDs, stringify and send → connectivity service | A | +t | H |
| L013 | 202-205 · socket → wsConnectivityOnMessage | connectivity frame | Parse JSON, map and shallow-copy rows with normalized IDs → boardInfos | A | +t | W |
| L014 | 206-212 · wsConnectivityOnMessage → merge | connectivity frame | Repeated ID fields spread over previous aggregate → board dictionary | C | +mt | B·F |
| L015 | 214-238 · wsConnectivityOnMessage → clock pass | connectivity frame | Compare receipt against aggregate UT64, overwrite or seed UT64, dispatch dictionary → status and hierarchy | ? | ms | B/1 |

### L016 · Telemetry.jsx

`src/components/Telemetry/Telemetry.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L016 | 88-101 · connectivity effect → refresh | each of B outer keys | Re-filter and reset all stations then enumerate all keys → nested board loop | R | +mt | H+B |
| L017 | 99-136 · refresh → lookup | each of B² visits | Linear search, conditional second search and under-week on-prem ghost creation with filtered arrays → directory dispatches if missing | C | +ms | H/H |
| L018 | 137-157 · refresh → decorate | matched visit, final values per outer key | Compute freshness from ts, copy status/GPS and build sensor object unless absent/sentinel → shared hierarchy | U | +ms | 1 |
| L019 | 156-157 · refresh → publish | each outer key | Object.values snapshot and device revision dispatch → last report ref and tree | R | +ms | B |

### L020 · DevicesHierarchyTree.jsx

`src/components/DevicesHierarchy/DevicesHierarchyTree.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L020 | 33-46 · hierarchy → build effect | render keys, changes rebuild | JSON dependencies on stations and machines, build tree and collapse/dependency state → recursive nodes, helper cost separate | I | +s | H |
| L021 | 53-79 · device revision → status effect | revision effect | Receipt age, insertion flag, sentinel, hex ID and TTL → status map | U | +s | B |

### L022 · DevicesHierarchyNode.jsx

`src/components/DevicesHierarchy/DevicesHierarchyNode.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L022 | 15-75 · tree → getInnerIndicators | invalidated node memo | Traverse descendants and project status counts → group badges, bound per subtree | U | +t | H |
| L023 | 89-104 · node → recording effect | active node timer | Start time → elapsed text state → recording badge | U | +s | 1 |

## Reference · selection and live data

### L024 · HierarchyTree.jsx

`src/components/HierarchyTree/HierarchyTree.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L024 | 37-48 · node → handleDeviceClick | selection | Strip sn, uppercase, compare and find report/group, clear sensor and write selection refs → async reads | C | +ms | H+B/1 |
| L025 | 49-54 · click → metadata | changed selection | Sequential markers and board alerts → board, markers and enabled-threshold dispatches | A | +s | J |

### L026 · telemetryState.js

`src/utils/telemetryState.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L026 | 4-11 · reducer → selectTelemetryBoard | board action | Same ID replaces descriptor, changed ID clears watermarks, raw/formatted refs, sensor and update state → fresh stream | I | ms | K/1 |

### L027 · WSMgr.jsx

`src/components/WSMgr.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L027 | 101-121 · selection → subscription effect | board ID/refresh, 5 s wait ticks | Clear buffer map, stringify board request on open or retry → live subscription | A | +ms | K/1 |
| L028 | 145-172 · close → reconnect | qualifying abnormal close | Acquire replacement channel and dispatch, refresh live subscription, connectivity replacement lacks message assignment | I | +ms | 1 |
| L029 | 174-184 · socket → wsTelemetryOnMessage | live frame | Parse JSON, skip errors, route property frames before alerts, normalize ID and compare selected ref → period and averaging decision | A | +t | W |
| L030 | 185-192 · live handler → fan-out | each listed name | Look up prior head, shallow spread entire envelope with propName and formatted ID → push, dispatch returned batch | I | +t | F |

### L031 · telemetryBuffer.js

`src/utils/telemetryBuffer.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L031 | 4-20 · handler → push | property attempt | Finite UT64 and board check, serialize pair, find/create stream, set latest, reject nonincreasing pending head → candidate | I | +mt | 1 |
| L032 | 21-28 · push → prepend | accepted candidate | Unshift row, compare head-tail device span against buffering minimum → pending | I | ms | q/1 |
| L033 | 6-36 · push → release | span test | Compare period/1000, detach rows and install empty array on flush → addSensorData | I | ms | 1 |

### L034 · UserContext.jsx

`src/UserContext.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L034 | 22-43 · WSMgr → reducer | dispatched batch or history | Destructure and route action → appendTelemetryRows or updateTelemetryHistory | I | t | 1 |

### L035 · telemetryState.js

`src/utils/telemetryState.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L035 | 15-21 · reducer → appendTelemetryRows | nonempty batch | Take first UT64, invoke processor, point selectedSensor at property array, publish updated property/time → provider | I | +ms | 1 |

### L036 · processSensorData.js

`src/utils/processSensorData.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L036 | 12-22 · append → processor closure | flush | Stringify units and compare cached key → incremental or full conversion branch | I | +ms | Z |
| L037 | 24-29 · processor → group | flush | Validate known property and finite UT64, group rows into arrays → incoming | I | +mt | q·K/q |
| L038 | 30-50 · processor → admit | incoming group | Threshold and max of head and raw watermark, Set dedup, remember first surviving row, descending sort and update watermark → accepted batch | B | +ms | q·log(q+1)/q |

### L039 · telemetryRetention.js

`src/utils/telemetryHelpers/telemetryRetention.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L039 | 4-9 · processor → getTelemetryRetentionMs | property cutoff | Period with 180 s minimum for ABS/T90/UV → raw and formatted trimming | U | t | 1 |

### L040 · averageTelemetryRows.js

`src/utils/telemetryHelpers/averageTelemetryRows.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L040 | 4-12 · processor → averageTelemetryRows | averaging group | Clone first surviving arrival in newest-first batch, reduce every numeric key across rows including clocks → one row | R | +mt | q·F/F |

### L041 · processSensorData.js

`src/utils/processSensorData.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L041 | 52-58 · processor → insert | incoming group | Select singleton mean or accepted rows, prepend to stored stream, retain delta list → sensorDataRef | I | +ms | N+q/q |
| L042 | 61-67 · processor → clearOldSensorData | flush across all streams | Pop expired tail rows → descending retained data | I | ms | K+E/1 |
| L043 | 69-78 · processor → formatted pruning | flush across all streams | Filter every point array by timestamp, replace arrays and spread dictionary → formatted working set | R | +ms | K+S |
| L044 | 80-85 · processor → unit branch | changed cached key | Reverse-copy and remap all stored rows → fresh points without history gap pass | I | +s | S·(F+L) |
| L045 | 86-101 · processor → delta branch | unchanged key per incoming group | Copy filtered array again, traverse delta backwards and append formatted points, replace ref → visuals | I | +ms | N+q·(F+L) |

### L046 · formatTelemetry.js

`src/utils/formatTelemetry.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L046 | 6-22 · processor → processPayloadFromAPI | formatted row | Copy IDs and both current clock fields, timestamp from UT64, ACC axes directly or resolve alias → point base | I | +t | 1 |
| L047 | 23-40 · formatter → PRS/FLW | pressure or flow row | Enumerate/filter prefix keys, raw to ORIGINAL, MEAN to main, indicator unchanged, convert other suffixes including FRQ → scalar point | C | +ms | F |
| L048 | 43-68 · formatter → spectrum | optical array row | Map numeric channels or UV ABS keys to finite-or-null objects → array at ABS or T90 | U | +s | L |
| L049 | 71-72 · formatter → scalar | other mapped row | Select PH or unit by alias and spread base with converted value → TMP, PH, EC or TURB point | B | +s | 1 |

### L050 · converters.js

`src/utils/converters.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L050 | 4-64 · formatter → vCalc | converted field | Base pressure, flow, temperature or conductivity → selected unit | B | t | 1 |
| L051 | 105-121 · formatter → convertMeasure | scalar conversion | Guard null/nonfinite, coerce via unary plus and dispatch conversion → number or NaN | C | t | 1 |
| L052 | 129-145 · socket/tree → ID and freshness helpers | ID/report check | Strip prefix, uppercase, replace hyphens, compare 120 s or seven days, read insertion aliases → routing/display | C | +t | 1 |

### L053 · UserContext.jsx

`src/UserContext.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L053 | 230-260 · provider → status effects | board/sensor/dictionary change | Evaluate merged UT64 age, insertion and selected sensor, dispatch status, clean priming on dependency change → screens | I | +s | 1 |

## Reference · history and controls

### L054 · Telemetry.jsx

`src/components/Telemetry/Telemetry.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L054 | 57-85 · selection effect → getTelemetry | board or query dependency | Select all properties, rolling or global static epoch bounds and limit → HTTP, accept matching normalized board → updateSensorData | A | +t | K |
| L055 | 256-281 · route → request and timeout | board/bounds/period effect, auth-only timer | Reset timeout ref and start request, conditional 10 s check outside on-prem → possible popup | ? | ms | 1 |

### L056 · telemetryQuery.js

`src/utils/telemetryQuery.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L056 | 2-12 · service → createTelemetryQuery | history/download | Join names, encode board, bounds, limit and flags into URLSearchParams → GET | A | +t | K |

### L057 · telemetryMgmt.jsx

`src/svc/telemetryMgmt.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L057 | 10-35 · callers → geTelemetryTimeFrameFromDB | request | Build GET, check status and decode response JSON → results envelope or rejection | A | +t | W |

### L058 · telemetryState.js

`src/utils/telemetryState.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L058 | 24-31 · reducer → updateTelemetryHistory | accepted backfill | Global static replaces input, otherwise concatenate existing-first per property → entire processor | I | +t | K+S+M |
| L059 | 32-38 · history → publish | accepted backfill | Max heads, find first populated property, install processed dictionaries into refs and state, point sensor ref → context | I | +ms | K |

### L060 · processSensorData.js

`src/utils/processSensorData.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L060 | 178-192 · entire processor → normalize | whole dataset | Filter finite UT64, first duplicate wins, copy and tag by dictionary key, sort descending, max or wall-clock fallback → normalized rows | I | +mt | K+M·(F+log(M+1))/K+M·F |
| L061 | 193-204 · entire processor → format | whole dataset | Optional state retention, create per-property gap processor, reverse-copy and map → formatted dictionary with optional raw set | I | +s | K+M·(F+L) |
| L062 | 105-143 · entire processor → gap start | history point | Alias map cache, null/NaN detection, tag previous and missing points with _NULL, collect run → gap state | U | +ms | 1 |
| L063 | 146-174 · gap processor → close | next good point | Write closing _NULL and ≤90 s _PLACEHOLDER endpoints/interior, reset cache → chart series | U | ms | g+1/1 |

### L064 · telemetryState.js

`src/utils/telemetryState.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L064 | 41-43 · reducer → updateTelemetryUnits | unit action | Reprocess stored dictionary without retention, replace formatted ref and conversion revision → live consumers | I | +ms | S·(F+log(S+1)+L)/S·(F+L) |

### L065 · TelemetryTab.jsx

`src/components/Telemetry/TelemetryTab/TelemetryTab.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L065 | 22-75 · layout → TelemetryTab | render/init | Read defaults, resolve tab, initialize ranges, legend, selected Moments, local mode, download and axis state → child props | I | +s | Z |
| L066 | 77-122 · tab → defaults effects | storage keys on render, changes apply | Compare serialized ranges, merge changed defaults, dispatch units and period, update period ref in ms, reset dates/mode → queries | C | +ms | Z |
| L067 | 125-151 · tab → branch | render | Bundle state tuples, gate selection and mount all-params, scalar, turbidity or spectrum → visible family | U | +t | 1 |

### L068 · TelemetryFilters.jsx

`src/components/Telemetry/TelemetryFilters/TelemetryFilters.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L068 | 88-124 · controls → mode/units | user change | Clear zoom on live return, update local and global mode, duplicate TEMP/TMP and PH/pH keys, dispatch period/units → reducer | C | +s | Z |

### L069 · ListViewFilters.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ListView/components/ListViewFilters/ListViewFilters.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L069 | 20-46 · list → mode/download | control action | Set tab and global mode, choose period or unpack date bounds → list or download | U | +s | 1 |

### L070 · DefSettingsMenu.jsx

`src/components/DefSettingsMenu/DefSettingsMenu.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L070 | 62-125 · settings → draft/save | open or save | Copy defaults, select applicable parameters, persist preference keys and directory metadata → tab defaults | U | +mw | Z |

### L071 · useChartData.js

`src/utils/hooks/useChartData.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L071 | 27-40 · single/list/group → useChartData | render and tab memo | Initialize hook state, Moment bounds to ms, map tab aliases to requested names → effect inputs | I | +s | K |
| L072 | 42-52 · hook → live effect | live dependency change | Check emptiness, share formatted dictionary, stamp update/conversion → chart state | I | +s | K/1 |
| L073 | 54-76 · hook → cache hit | static effect | Check selection, picker, exact range and coverage, invoke entire processor even on hit → data and revisions | I | +s | K/1 |
| L074 | 80-105 · hook → cache miss | uncovered request | Join names, fetch, merge dictionaries and union name sets for equal range, invoke entire processor → tab cache and chart | I | +s | K |
| L075 | 107-128 · hook → cleanup/dependencies | render or invalidation | Stringify units and markers, flag stale promise or clear on error → next effect/loading state | I | +t | Z+J |
| L076 | 130-136 · hook → time format | mode/bounds | Moment day difference over one → longer time labels | U | +s | 1 |

### L077 · fetchTelemetryByDate.js

`src/svc/fetchTelemetryByDate.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L077 | 3-26 · hook → fetchTelemetryByDate | static miss | Forward query arguments and unwrap results, propagate rejection → hook | A | +t | 1 |

## Reference · tiles

### L078 · AllParamsView.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/AllParamsView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L078 | 12-69 · tab → AllParamsView | render | Make unit, missing, lock and precision functions and history-to-list transition → grid/compact/list and details | U | +t | 1 |

### L079 · converters.js

`src/utils/converters.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L079 | 92-103 · value consumers → getNumFormatter | formatter call | Intl en-US, fixed digits, no grouping, trunc or halfExpand → display string producer | U | +t | 1 |

### L080 · GridView.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/GridView/GridView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L080 | 40-82 · AllParams → GridView | connected render | Map skeleton, exclude special entries, look up newest formatted point, unit and alert, derive flow status → tiles | U | +t | K |
| L081 | 84-166 · GridView → reading | scalar tile render | Map four stats for PRS/FLW, compose unit, Hz, indicator and navigation props → tile and area graph | U | +t | 1 |
| L082 | 169-197 · GridView → spectrum entries | ABS render | Map spectrum definitions, board alerts and tab callbacks → spectrum wrappers | U | +t | C |

### L083 · TemperatureTile.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/GridView/components/TemperatureTile/TemperatureTile.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L083 | 17-43 · grid → TemperatureTile | render | Read reduced tail and board alert, derive lock/value → header | U | +t | 1 |
| L084 | 45-69 · tile → bucket effect | array, revision or period | Reverse copy, epoch floor into Set, unshift newest per bucket, set reduced data and tick state → bars | U | +ms | N+D²/N+D |

### L085 · xAxisTicks.js

`src/utils/telemetryHelpers/xAxisTicks.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L085 | 1-36 · charts → getXAxisTicks/getXTicks | axis preparation | Choose positional labels or evenly spaced times → tick arrays, D here is tick count | U | +t | D |

### L086 · GridViewBarChart.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/GridView/components/GridViewBarChart/GridViewBarChart.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L086 | 13-77 · TemperatureTile → bar chart | plot render | Domain callbacks, Moment and numeric labels, gradient and per-bar finite geometry with negative height clamp → Recharts/SVG | U | +t | D |

### L087 · AllParamsAreaGraph.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/AllParamsAreaGraph/AllParamsAreaGraph.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L087 | 14-79 · grid → area chart | scalar plot render | Supply retained array, monotone main and _NULL areas, unit domain, dot and tick callbacks → Recharts, engine cost unknown | U | +t | 1 |

### L088 · CompactView.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/CompactView/CompactView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L088 | 52-116 · AllParams → CompactView | connected render | Ordered scalar tail lookup, availability, flow status and icon navigation → compact tiles | U | +t | K |
| L089 | 119-166 · tile → stats/overlay | tile render | Build measurements, optional four stats or lock, append ABS spectrum slots with hidden labels → DOM/chart | U | +t | 1 |

## Reference · scalar, list and grouped charts

### L090 · SingleView.jsx

`src/components/Telemetry/TelemetryTab/components/SingleView/SingleView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L090 | 29-90 · tab → SingleView | render | Bundle dates, property, units, marker and live refs → shared chart hook and graph | U | +t | 1 |

### L091 · SingleViewGraph.jsx

`src/components/Telemetry/TelemetryTab/components/SingleView/components/SingleViewGraph/SingleViewGraph.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L091 | 34-72 · SingleView → graph | render | Map ISO markers into local numeric copies, gate status and select series/head, map selected indices to dates on reload → line chart | I | +s | J |
| L092 | 98-164 · graph → latest and memo | render/comparison | Choose latest or zoom endpoint timestamp/value and supply payload, compare props → tooltip, reload and render gate | U | +t | Z |

### L093 · SingleViewLineChart.jsx

`src/components/Telemetry/TelemetryTab/components/SingleView/components/SingleViewLineChart/SingleViewLineChart.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L093 | 57-100 · graph → additionalLinesData | series memo | Create PRS/FLW min, max and unfiltered definitions → additional lines | U | +s | 1 |
| L094 | 101-188 · axis → handleYaxisDomain | domain callback | Custom bounds or margin and cached extrema by board/unit/conversion → Y domain | I | ms | 1 |
| L095 | 190-208 · brush → handleBrushChange | brush event | Convert indices to range or clear full selection → zoom state | U | +s | 1 |
| L096 | 211-286 · graph → plot | render | Live time vs static categories, axis formatters, primary/additional and dotted gap series → chart | U | +t | C |
| L097 | 288-357 · plot → interaction and memo | render/comparison | Hover payload, static marker layer and Brush, prop checks → tooltip, overlay and selection | U | +t | J+Z |

### L098 · SingleViewTooltip.jsx

`src/components/Telemetry/TelemetryTab/components/SingleView/components/SingleViewTooltip/SingleViewTooltip.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L098 | 27-87 · plot/graph → tooltip | hover/latest render | Moment timestamp, primary value and optional property-stat map with Hz → tooltip text | U | +t | 1 |

### L099 · useXAxisZoomState.js

`src/utils/hooks/useXAxisZoomState.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L099 | 4-26 · scalar/list → zoom hook | board change or action | Hold dates and indices, clear on board change, reload writes selected dates and resets brush → history effect | U | +s | 1 |

### L100 · ListView.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ListView/ListView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L100 | 28-84 · tab → ListView | render | Bind downloaded and live inputs, derive loader and availability → filters, shared hook and graph | U | +t | 1 |

### L101 · ListViewLegendModal.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ListView/components/ListViewLegendModal/ListViewLegendModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L101 | 15-83 · list controls → legend | render or toggle | Map availability to lock/eye, find replacement selected axis and toggle entries → chart filters | U | +s | K |

### L102 · useListViewGraphData.js

`src/utils/hooks/useListViewGraphData.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L102 | 46-80 · graph → join effect | list invalidation | Scan allowed original arrays, collect finite sets, shallow-spread points by timestamp with later keys overriding → merged Map | I | +ms | S·(K+F)/S+U·(K+F) |
| L103 | 85-87 · join → order | list invalidation | Materialize entries, sort ascending, recreate Map → ordered observations | I | +t | U·log(U+1)/U |
| L104 | 88-100 · join → carry | list invalidation | Track previous valid values, re-spread row per absent filled key, materialize values → combined data | U | +mt | U·K·(K+F)/U·(K+F) |
| L105 | 101-133 · join → trim/seed | list invalidation | Live scan before period threshold, remember shifted values, slice and patch first row from ref → plotted data | C | +ms | U·K/U+K |
| L106 | 135-170 · axes → getCustomTicks | eligible parameter | Range fallback or single-value step or scan extrema and consult cached margins → four ticks, reversed infinity initializers | ? | +ms | N/1 |
| L107 | 174-204 · join → series/axes | list invalidation | Filter by legend and presence, create lines, prepend grouped axes, copy/union value sets, request ticks → axis model | U | +mt | K+C·S/S+C |
| L108 | 206-235 · join → publish | effect and render dependencies | Read each original tail, set data and revision, serialize static markers and legend for dependencies → graph state | I | +s | C+J+Z |

### L109 · ListViewGraph.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ListView/components/ListViewGraph/ListViewGraph.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L109 | 40-145 · list → graph | render or reload | Select zoom end or last row, create latest payload, selected bounds and reload action → list plot/tooltip | U | +t | C+Z+W |

### L110 · ListViewLineChart.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ListView/components/ListViewGraph/components/ListViewLineChart/ListViewLineChart.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L110 | 40-92 · graph → markers/brush | render or brush | Map marker dates and translate selection, adapt hover payload → overlay and zoom | U | +s | J |
| L111 | 97-220 · graph → axes and series | render | Map main and _NULL lines, measure grouped left axes from formatted ticks, bind time axis and static brush → chart | U | +mt | C+Z+J |

### L112 · ListViewTooltip.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ListView/components/ListViewGraph/components/ListViewTooltip/ListViewTooltip.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L112 | 10-52 · graph/chart → tooltip | latest/hover | Moment date, filter metadata and gap keys, finite numeric format for allowed entries → measurements | U | +t | C |

### L113 · TurbidityView.jsx

`src/components/Telemetry/TelemetryTab/components/TurbidityView/TurbidityView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L113 | 28-88 · tab → TurbidityView | render/group change | Group props, hidden tooltip flags and shared chart data → list | U | +s | C |

### L114 · TurbidityList.jsx

`src/components/Telemetry/TelemetryTab/components/TurbidityView/components/TurbidityList/TurbidityList.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L114 | 15-165 · group → list | render/comparison | Reduce/map graph definitions, test loading/status, extract property arrays and labels → individual graphs | U | +t | C+Z |

### L115 · TurbidityGraph.jsx

`src/components/Telemetry/TelemetryTab/components/TurbidityView/components/TurbidityGraph/TurbidityGraph.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L115 | 43-74 · list → graph | render or marker effect | Copy marker timestamps, pick tail and compute dynamic axis callback → graph | U | +s | J |
| L116 | 77-198 · graph → plot | render/hover | Custom axes, latest dot, _NULL, primary and placeholder lines, reduce hover payload and use marker layer → tooltip and chart | U | +t | 1 |

### L117 · TurbidityViewTooltip.jsx

`src/components/Telemetry/TelemetryTab/components/TurbidityView/components/TurbidityViewTooltip/TurbidityViewTooltip.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L117 | 30-66 · graph → tooltip | visible tooltip | Format wavelength context, time and value or missing mark → labels | U | +t | 1 |

## Reference · spectrum

### L118 · SpectrumTile.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/SpectrumTile/SpectrumTile.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L118 | 19-75 · grid/compact → SpectrumTile | mount or relevant effect | Read latest UV and numeric arrays, concatenate or use null templates, compute availability and axis → spectrum state | U | +s | L |

### L119 · SpectrumView.jsx

`src/components/Telemetry/TelemetryTab/components/SpectrumView/SpectrumView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L119 | 15-63 · tab → SpectrumView | render | Split loading, empty or paired graph props and shared selection → spectrum and channel graphs | U | +t | 1 |

### L120 · useSpectrumData.js

`src/utils/hooks/useSpectrumData.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L120 | 10-31 · hook → templates/normalizeLatest | init and snapshot | Map ordered template to value/reference or null and scan finite UV/nm availability → snapshot | U | +t | L |
| L121 | 32-63 · tile/hook → getSpectrumYAxisProps | snapshot | Reduce finite min/max, add upper padding, generate five ticks and estimate width or fallback → spectrum axis | U | +t | L/1 |
| L122 | 115-149 · segregateData → pushData | spectrum rebuild | Allocate channel Maps, index finite times, update latest and optional timestamp Set, create slots before property check, write measured values → channel maps | I | +ms | L·N |
| L123 | 65-87 · segregateData → combineByTs | rebuild | Optional exact-time projection, copy/sort entries to Map then values per channel → ordered arrays sharing objects | I | +mt | L·N·log(N+1)/L·N |
| L124 | 88-110 · combineByTs → gaps | sorted channel | Scan finite endpoints, fill intervening placeholders within 180 s → mutated channel objects | U | ms | N/1 |
| L125 | 163-165 · segregateData → time union | static rebuild | Copy and sort unique times → ruler | U | +s | U·log(U+1)/U |
| L126 | 180-247 · hook → live effect | eligible update | Guard on last property, normalize independent latest UV/nm samples, invoke segregation and publish maps, arrays and revision → charts | I | +s | L |
| L127 | 249-266 · hook → selection effect | static timestamp change | Exact-time map lookup with placeholder precedence, skip sorting, recompute axis → spectrum | U | +s | L |
| L128 | 268-285 · hook → applyStaticData | static hit or result | Map raw UV and numeric rows directly via formatter, invoke segregation → channel histories | I | +t | M·L |
| L129 | 286-322 · applyStaticData → initial selection | static rebuild | Choose prior nonempty channel or first, last timestamp, combine exact values and set related state → paired charts | U | +s | L |
| L130 | 325-381 · hook → download effect | static dates/board/property | Check same board/range and primary coverage, otherwise fetch pair, merge dictionary/set, cancel stale publication → tab cache | I | +s | K |

### L131 · SpectrumAreaChart.jsx

`src/components/Telemetry/TelemetryTab/components/SpectrumAreaChart/SpectrumAreaChart.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L131 | 25-80 · chart → gradients and ticks | render | Generate gradient stops, dots and wavelength/range labels → SVG descriptors | U | +t | L |
| L132 | 85-206 · chart → ComposedChart | render/click | Measured area, optional labels, reference line, axes and legend mapping, active label to channel when callback supplied → chart/selection | U | +t | L |

### L133 · ChannelGraph.jsx

`src/components/Telemetry/TelemetryTab/components/SpectrumView/components/ChannelGraph/ChannelGraph.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L133 | 39-150 · spectrum → channel graph | render/selection | Select sorted series and exact/latest/drag data, memoize range/title and tooltip, map buttons → linear chart | U | +t | L |

### L134 · ChannelLinearChart.jsx

`src/components/Telemetry/TelemetryTab/components/SpectrumView/components/ChannelLinearChart/ChannelLinearChart.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L134 | 41-101 · graph → point events | click or hover | Translate active index/time or find measured/placeholder payload → timestamp state/tooltip | U | +s | 1 |
| L135 | 103-205 · graph → series | render | Bind measured, reference and placeholder lines, axes and static ruler → chart | U | +t | 1 |

### L136 · ChannelTooltip.jsx

`src/components/Telemetry/TelemetryTab/components/SpectrumView/components/ChannelTooltip/ChannelTooltip.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L136 | 1-22 · graph → ChannelTooltip | render | Display selected channel value and time → tooltip | U | +t | 1 |

### L137 · TimestampRuler.jsx

`src/components/Telemetry/TelemetryTab/components/SpectrumView/components/TimestampRuler/TimestampRuler.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L137 | 5-39 · chart → coordinate helpers | selected time | SVG coordinate transform, locate neighboring timestamps and interpolate x → rule position | L | +t | N/1 |
| L138 | 113-190 · pointer → dragRuler | drag move | Clamp, project every union timestamp, pick nearest x, find channel index, update drag and selection → spectrum snapshot | U | +ms | U+N/1 |

## Reference · markers and thresholds

### L139 · ChartMarkersLayer.jsx

`src/components/Telemetry/TelemetryTab/components/ChartMarkersLayer/ChartMarkersLayer.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L139 | 25-111 · static plots → drag handlers | drag move | Map pixels/time, scan nearest sample, update local markers and pending move → confirmation | U | +ms | N+J/J |
| L140 | 123-153 · layer → marker layout | render | Map markers, slice/filter earlier coincidences to stack icons → SVG markers | U | +t | J²/J |

### L141 · MarkerRepositioningModal.jsx

`src/components/Telemetry/TelemetryTab/components/MarkerRepositioningModal/MarkerRepositioningModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L141 | 15-48 · confirmation → save | confirmed move | Edit and refetch board marker list → context | A | +s | J |

### L142 · MarkersView.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/MarkersView/MarkersView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L142 | 20-104 · details → markers | markers effect/render | Initialize expansion and map marker metadata → list and editor | U | +s | J |

### L143 · MarkerModal.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/MarkersView/components/MarkerModal/MarkerModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L143 | 12-82 · form → create/edit | submit | Wrap date, serialize ISO, convert returned edit to ms locally and reload marker list → context | A | +s | J |

### L144 · WSMgr.jsx

`src/components/WSMgr.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L144 | 28-61 · live branch → handleAlert | alert with prop | Dispatch temporary alert, nest by board/property/type, merge snooze and toast state, compare expiry, show or update toast → alert refs | U | +ms | F |
| L145 | 64-76 · reducer → unsnooze effect | change list | Look up alert entries, reset snooze state and clear action list → future notifications | U | ms | J/1 |

### L146 · UserContext.jsx

`src/UserContext.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L146 | 112-126 · handler → setTemporaryAlert | alert and expiry | Replace timer, copy payload into board/property Map, delete at 15 s, return same state → badges | U | +ms | F |

### L147 · ThresholdAlert.jsx

`src/components/AlertPopUp/ThresholdAlert/ThresholdAlert.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L147 | 42-63 · toast → ThresholdAlert | render/snooze | Read defaults, format when, convert threshold and raw payload[prop], mutate snooze fields → toast | U | +ms | Z |

### L148 · AlertsView.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/AlertsView/AlertsView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L148 | 40-105 · details → AlertsView | render | Copy temporary map entries, compute day/duration and display dates → panel | U | +t | J |

### L149 · AlertsPage.jsx

`src/components/AlertsPage/AlertsPage.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L149 | 35-66 · selection → threshold editor | board change/cancel | Reduce definitions, find prop/valueType matches, merge min/max, preserve psid → editable structure | C | +s | J²/J |
| L150 | 69-90 · editor → save | submit | Flatten enabled values and spread definitions, send psid 2, compare changed settings for unsnooze → service and alert refs | A | +s | J²/J |

### L151 · AlertsDetailsThresholds.jsx

`src/components/AlertsPage/components/AlertsDetailsThresholds/AlertsDetailsThresholds.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L151 | 42-125 · editor → threshold controls | render | Map min/max and parameters, filter settings → edit fields | U | +t | K·J |

### L152 · AlertsSetsModal.jsx

`src/components/AlertsPage/components/AlertsSetsModal/AlertsSetsModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L152 | 25-59 · editor → copy set | source selection/apply | Read source, join definitions, filter target IDs and submit per board with psid → requests | C | +t | J²+B·J |

## Reference · recording and export

### L153 · general.jsx

`src/svc/general.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L153 | 2-69 · services → GET/POST | metadata operation | Encode JSON POST when applicable, decode response and handle errors → metadata consumers | A | +t | W |

### L154 · recordsMgmt.js

`src/svc/recordsMgmt.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L154 | 4-50 · recording UI → service methods | metadata operation | Forward list and mutation arguments to general service → recording metadata | A | +t | 1 |
| L155 | 51-82 · recording action → download | ZIP request | Serialize recordingId, fetch blob and trigger file save → browser | A | +t | W |

### L156 · currentRecords.js

`src/utils/telemetryHelpers/currentRecords.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L156 | 1-5 · reducer → getCurrentRecordings | record refresh | Reduce open records by board with shared record references → hierarchy indicators | I | +s | J |

### L157 · RecordingView.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/RecordingView/RecordingView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L157 | 46-97 · panel → RecordingView | render/records change | Serialize records for dependency, find selected board active record → controls | I | +s | J |

### L158 · RecList.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/RecordingView/components/RecList/RecList.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L158 | 23-103 · panel → record list | filter/sort/records render | Serialize dependencies, sort shared array in place (filter commented) by label/date with Moment comparisons, create range links and expansion entries → list | U | +ms | J·log(J+1)/J |

### L159 · RecListItem.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/RecordingView/components/RecListItem/RecListItem.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L159 | 42-90 · list → actions/tick | action or 1 s running timer | Refresh after mutation or recalculate duration for single item → records or local text, tick alone constant | U | +s | J |

### L160 · recordingTime.js

`src/utils/telemetryHelpers/recordingTime.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L160 | 3-20 · indicators → getRecTime | duration call | Moment diff and duration private components, pad and concatenate → elapsed text | L | +t | 1 |

### L161 · RecStartMenu.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/RecordingView/components/RecStartMenu/RecStartMenu.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L161 | 25-72 · form → start | selection/submit | Filter dependency IDs, compose recording metadata and start, refetch → context | A | +s | H+J |

### L162 · RecStopMenu.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/RecordingView/components/RecStopMenu/RecStopMenu.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L162 | 12-29 · form → stop | submit | Map boards or select one, send stop and reload → context | A | +s | B+J |

### L163 · AddRecordingModal.jsx

`src/components/Telemetry/TelemetryFilters/components/AddRecordingModal/AddRecordingModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L163 | 13-36 · static controls → add | submit | Selected board and date range → ISO bounds, metadata, reload → context | A | +s | J |

### L164 · RecEditModal.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/RecordingView/components/RecEditModal/RecEditModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L164 | 31-72 · editor → edit | edit/submit | Compute date limits and duration, send changes and reload → context | U | +s | J |

### L165 · labelsMgmt.js

`src/svc/labelsMgmt.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L165 | 3-35 · label UI → labelsSVC | label operation | Forward label and sublabel identifiers or payloads → general service and recording associations | A | +t | 1 |

### L166 · useTelemetryDownloader.js

`src/utils/hooks/useTelemetryDownloader.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L166 | 5-43 · filters → downloadTelemetry | render/request | Create controller, Moment range filename, all properties and 500000 limit, manage status/timer → service | U | +ms | K |

### L167 · telemetryMgmt.jsx

`src/svc/telemetryMgmt.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L167 | 37-61 · hook → downloadTelemetry | download | Encode download flag and fetch blob, signature omits supplied signal → file helper | A | +t | W |

### L168 · telemetryFileLoader.js

`src/utils/telemetryHelpers/telemetryFileLoader.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L168 | 1-10 · service → downloadTelemetryFileFromBlob | file result | Create object URL, click temporary anchor, revoke and remove → browser file | U | +mt | 1 |
| L169 | 13-32 · unconfirmed caller → downloadTelemetryCsvFromData | if invoked | Enumerate dictionary as psid, derive columns from first row, join CSV, create blob → file helper | C | +t | M·F |

### L170 · useAutomatedBackup.js

`src/utils/hooks/useAutomatedBackup.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L170 | 9-26 · Telemetry → directory effect | mount/preferences | Read directory handle, check usability and period → timer owner | I | +s | Z |
| L171 | 28-81 · hook → startAutomatedBackup | enabled interval | Append timestamp by reading/rewriting file or create test text file → disk, no measurement rows | ? | +mw | W |

## Reference · secondary consumers

### L172 · ModelDetails.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/ModelDetails.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L172 | 24-68 · AllParams → panel switch | render | Gate details by expansion and selected tab → one mounted detail view | U | +t | 1 |

### L173 · GeneralView.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/GeneralView/GeneralView.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L173 | 19-93 · details → GeneralView | render and 100 ms pending checks | Format receipt and update clocks separately, derive low sensor nibble when available → metadata/model | C | +s | 1 |

### L174 · ModelImage.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/GeneralView/components/ModelImage/ModelImage.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L174 | 17-71 · general → ModelImage | render | Check ACC raw head board and finite axes, format coordinates → model or placeholder | U | +t | 1 |

### L175 · MultisensorRenderer.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/GeneralView/components/MultisensorRenderer/MultisensorRenderer.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L175 | 21-80 · model → load effect | mount/unmount | Create renderer, load and center GLTF, release resources on cleanup → viewer ref | L | +s | V |
| L176 | 84-92 · model → orientation | axis change | Transform signed axes to direction/quaternion, render → canvas, GPU cost unknown | U | +t | 1 |

### L177 · PrsAndFlwPrimingStep.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/GeneralView/components/PrimingProcessModal/components/PrsAndFlwPrimingStep.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L177 | 26-57 · priming → step | render and active 5 s timer | Read latest formatted pressure/flow, generate default offsets during priming → display and command service | U | +t | 1 |

### L178 · OffsetModal.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/OffsetModal/OffsetModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L178 | 20-46 · scalar tile → offset | open/submit | Format latest value, compose property/value or reset → command path | U | +t | 1 |

### L179 · SpectrumOffsetModal.jsx

`src/components/Telemetry/TelemetryTab/components/SpectrumOffsetModal/SpectrumOffsetModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L179 | 43-104 · spectrum → modal | open/action | Hold option and baseline stub, map choices and expose reset path → deferred interface | ? | +t | L |

### L180 · GeoMap.jsx

`src/components/GeolocationLayout/components/GeoMap/GeoMap.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L180 | 30-71 · geo → selection effect | board selection | Normalize/find selection, fetch last ten minutes limit one, ignore stale result → popup dictionary | U | +s | H+B+W |

### L181 · MapPopup.jsx

`src/components/GeolocationLayout/components/MapPopup/MapPopup.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L181 | 13-96 · map → MapPopup | render | Sort heads by UT64 for identity/time, independently convert property heads and reduce markup → popup | U | +t | K·log(K+1)+K·F/K |

### L182 · DvcMngrMonitor.jsx

`src/components/DeviceManager/components/DvcMngrMonitor/DvcMngrMonitor.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L182 | 60-79 · device manager → monitor | render | Find board report and group → diagnostics hook | U | +t | B+H/1 |

### L183 · useDvcMngrGraphsData.js

`src/utils/hooks/useDvcMngrGraphsData.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L183 | 3-40 · monitor → diagnostics | init and field updates | Create shared initial 60 slots, scale three board fields by ten into refs → monitor | C | +s | 60 |
| L184 | 42-54 · diagnostics → timer | 1 s mounted tick | Copy, shift, append browser time/value three times → three graph arrays | U | +s | 3·60 |

## Reference · additional lifecycle and configuration

### L185 · UserContext.jsx

`src/UserContext.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L185 | 15-18 · module → defaults | init | Read period separately then initial filter bundle → initial settings and processor closure | C | +s | Z |
| L186 | 63-77 · reducer → telemetry_period_rt | period action | Convert rolling bounds or derive duration, store cooldown calculation → global backfill dependencies | C | ms | 1 |
| L187 | 84-95 · reducer → updateRecords/markers | metadata action | Stamp marker revision or assign record list and derive ongoing by board → consumers | I | +s | J |

### L188 · ListViewInnerFilters.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ListView/components/ListViewInnerFilters/ListViewInnerFilters.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L188 | 26-88 · list → range controls | axis selection or save | Update local range, merge selected custom and bounds into storage → axis controls | U | +mw | Z |

### L189 · TelemetryLayout.jsx

`src/components/Telemetry/TelemetryLayout/TelemetryLayout.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L189 | 10-46 · route → layout | tab change/render | Search tab list, store active tab, route hierarchy and selected body → tab subtree | U | +s | K/1 |

### L190 · webpack.config.js

`cfg/webpack.config.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L190 | 10-100 · webpack → profile | build | Parse profile and common environment, define selected variant → bundled module constants | I | +t | Z |

### L191 · appVariant.js

`src/utils/appVariant.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L191 | 2-10 · module → variant | init | Normalize variant flag and list NTU exclusions → registries | I | +s | K |

### L192 · AuthRouteOnPrem.jsx

`src/components/AuthRouteOnPrem.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L192 | 14-33 · router → session | mount effect | Read session UUID and dispatch → WSMgr | A | +s | 1 |

### L193 · TelemetryHeader.jsx

`src/components/Telemetry/TelemetryHeader/TelemetryHeader.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L193 | 16-73 · layout → header | render | Select board alert count and map tab choices → header | U | +t | K |

### L194 · LoadingProgress.jsx

`src/components/LoadingProgress/LoadingProgress.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L194 | 42-96 · export → progress | 1 s while active and completion | Simulate progress, handle success and delayed close → display | U | +s | 1 |

### L195 · DownloadMenu.jsx

`src/components/Telemetry/TelemetryHeader/DownloadMenu/DownloadMenu.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L195 | 44-118 · alternate UI → handleTelemetryDownloading | if invoked | Assemble range and file options → older service call, mounting unconfirmed | C | +t | Z |

### L196 · PrimingProcessModal.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/GeneralView/components/PrimingProcessModal/PrimingProcessModal.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L196 | 40-113 · modal → countdown | active 1 s interval | Mutate step countdown, compute percentage and dispatch progress → step consumers | U | +ms | 1 |

### L197 · TurbAndAbsPrimingStep.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ModelDetails/components/GeneralView/components/PrimingProcessModal/components/TurbAndAbsPrimingStep.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L197 | 18-35 · step → effect | active 10 s interval | Map TURB1/2/4/5/6 defaults → offset request | C | +t | K |

### L198 · setZeroHandlers.js

`src/utils/telemetryHelpers/setZeroHandlers.js`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L198 | 11-63 · offset UI → changeOffsets/clearZero | command | Map default IDs when requested, stringify inner arrays inside request body → service | A | +t | K |

### L199 · DvcMngrDragableNode.jsx

`src/components/DeviceManager/components/DvcMngrLeftSide/components/DvcMngrDragableHierarchy/DvcMngrDragableNode.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L199 | 27-132 · device tree → indicators | node render and recording tick | Traverse descendant counts and run 1 s elapsed display when recording → device badges | U | +s | H |

### L200 · ListViewGraph.jsx

`src/components/Telemetry/TelemetryTab/components/AllParamsView/components/ListView/components/ListViewGraph/ListViewGraph.jsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| L200 | 40-50 · list → scaling effect | render key and storage change | Read and parse persisted scaling ranges → list controls | C | +s | Z |

## Destination · setup and settings

### D001 · registry.ts

`src/utils/registry.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D001 | 2-72 · module → registry constants | init | Invert property aliases and construct unit, precision and channel dictionaries → formatting and settings | B | +s | K+L |
| D002 | 84-138 · variant module → registry | init | Map graph tuples, find compact order, collect tab properties and spectra, expose flag factories → views | I | +s | K²/K |

### D003 · UserContext.tsx

`src/UserContext.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D003 | 24-80 · auth → bootstrap | adapter effect and responses | Schedule guarded session and sensor-type reads, reduce results and discard obsolete adapter → socket owner | I | +s | J |

### D004 · general.ts

`src/svc/general.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D004 | 15-34 · metadata adapters → request | metadata response | Parse JSON and unwrap data → directory/bootstrap adapters | A | +t | W |
| D005 | 35-71 · service → fetchResponse | HTTP request | Construct headers, stringify POST body if present, fetch, check status and cancellation → typed callers | A | +t | W |

### D006 · WSMgr.tsx

`src/components/WSMgr.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D006 | 42-67 · app → session effect | mount and auth/session replacement | Lazy settings, create session, connect settings, publish only matching owner, detach and dispose → context | I | +s | Z |
| D007 | 16-39 · consumers → external store hooks | render or notification | Read session and select connection, boards or telemetry identity → subscribers and device gate | I | t | 1 |

### D008 · settings.ts

`src/utils/settings.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D008 | 38-92 · module → measurements/defaults | init and default creation | Filter configured tabs and menu, build ranges, filter persisted unit keys → settings model | I | +s | Z |
| D009 | 151-210 · createSettings → readSettings | settings creation | Parse seven fields, validate periods/dates and range bounds, resolve TEMP before TMP and pH aliases → defaults | C | +s | Z |
| D010 | 267-279 · WSMgr → initialize | mount effect | Seed missing storage keys, blank date pair → browser settings | C | +w | Z |
| D011 | 94-143 · inputs → changeBound | edited bound | Parse, invert selected unit, convert across choices and truncate display bounds, copy range layers → draft | U | +s | Z |
| D012 | 145-149 · controls → changeUnit | selection | Validate unit membership, spread units → settings | U | +s | Z |
| D013 | 213-232 · save → persist/overlay | written field | Read previous JSON, merge preserved keys, stringify, catch storage failures → localStorage | C | +w | Z |
| D014 | 235-265 · dialog/tab → save | save | Compare serialized fields and measurement subtrees, apply only differences, persist and publish → defaults/current | I | +ms | Z |
| D015 | 280-305 · controls → update/selectUnit/saveTab | action | Copy current or gather tab-specific defaults, enable custom unit branch and notify → store | I | +ms | Z |

### D016 · DefSettingsMenu.tsx

`src/components/DefSettingsMenu/DefSettingsMenu.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D016 | 78-140 · dialog → units/scaling | dialog render | Map configured controls and bounds → draft editors | U | +t | Z |
| D017 | 145-234 · dialog → backup/save | mount, pick or save | Read or choose handle, save preferences and directory → settings and IndexedDB | U | +mw | Z |

### D018 · autoBackupDB.ts

`src/svc/autoBackupDB.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D018 | 2-42 · settings → backupDirectory/pickDirectory | directory action | IndexedDB transaction or picker → handle metadata, no telemetry | I | +w | 1 |

### D019 · SettingsContext.tsx

`src/context/SettingsContext.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D019 | 5-30 · WSMgr → connectSettings/useSetting | subscribe, publish or snapshot | Select key by reference, compare prior snapshot, dispatch mode, ms period, units or static refresh → session | I | ms | 1 |

### D020 · averaging.ts

`src/utils/averaging.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D020 | 19-32 · module → defaults | init | Spread JSON defaults and property definitions → rules | B | +s | K |
| D021 | 34-73 · preferences → sanitize/parse/compile | load or change | Validate version and sparse tuning, bound fields, overlay known rules → compiled dictionary | I | +s | Z |
| D022 | 74-116 · session → averagingPreferences | session, storage event or explicit setter | Read once, refresh external changes, compare/serialize local overrides on setter, detach listener on disposal → future rule reads | I | +mw | Z |
| D023 | 117-121 · append → batchPolicy | accepted property sample | Compute period/target and compare mode and buffer → span and average flag | I | +t | 1 |
| D024 | 123-141 · append → means | averaged batch | Seed fields present on newest, accumulate newest-first, null incomplete numeric fields, divide by batch size → retained measurements | B | +ms | q·F/F |
| D025 | 142-152 · tests → temperatureBuckets | utility call only | Map device times to latest Timed per bucket → helper output, separate from production chart | I | +t | N/D |

## Destination · transport and session

### D026 · socketChannel.ts

`src/svc/socketChannel.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D026 | 40-76 · error/close → release/fail | failure | Invalidate generation, detach and close, classify denial or offline, jitter capped exponential timer → retry state | I | ms | 1 |
| D027 | 78-108 · connect → open | attempt | Resolve session authorization, encode endpoint, attach handlers, guard generation, stable timer → open state | A | +ms | 1 |
| D028 | 109-119 · socket → onmessage | channel frame | Check owner/type/phase, parse JSON once, reject invalid record/error → channel callback | A | +t | W |
| D029 | 120-174 · lifecycle → connect/resume | error, timeout or wake | Close-code gate, handshake deadline, online and retry checks → lifecycle | I | +ms | 1 |
| D030 | 175-189 · subscription/poll → send | send attempt | Check channel, stringify board object or ID array and send → socket | A | +t | W |

### D031 · socketSession.ts

`src/svc/socketSession.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D031 | 36-75 · WSMgr → createSocketSession | eligible session | Create preferences, board-scope store, maps, sets and connection state → session APIs | I | +s | K |
| D032 | 76-100 · notify/dispatch → canCommand/cancelCommands | pending check or command | ID membership and freshness, insertion, identity, two channels and authorization → eligibility or abort | B | mt | B/1 |
| D033 | 106-114 · session → dispatch/notify | changed reducer result or explicit notify | Compare state identity, check pending commands and invoke listeners → snapshot reads | I | mt | A/1 |
| D034 | 176-191 · connectivity → restorePolling | channel or ID change | Replace poll interval, issue immediate ID request when open → repeated sends | I | ms | 1 |
| D035 | 195-211 · live → subscribeBoard/onState | channel transition | Discard partial windows on subscription loss, clear subscription, resend requested ID on open → connection snapshot | I | +ms | K/1 |
| D036 | 212-219 · live → onMessage | decoded live frame | Test propNames first and exact subscribed ID, tag generation, else route alert → reducer or listeners | A | +t | 1 |
| D037 | 222-234 · hierarchy → selectBoard | changed request | Cancel commands, reset selection, stop/restart live on subscribed deselection or send new ID → subscribers | I | +ms | K/1 |
| D038 | 236-251 · browser → resume/visibility | wake/network event | Check expiry and channel viability → state callbacks | I | ms | B |
| D039 | 252-272 · controls → run/scheduleCommand | eligible action/timer | Create cancelable pending work and recheck eligibility → guarded invocation | B | +ms | B/1 |
| D040 | 273-288 · hierarchy → rememberListedBoards/setPollingBoards | directory sync | Add listed IDs, filter and compare ordered arrays, restore polling when changed → retained IDs | I | +ms | B |
| D041 | 310-331 · WSMgr → dispose | session end | Cancel work, remove listeners, clear timers and stop channels → release session | I | ms | A+J/1 |

## Destination · connectivity and hierarchy

### D042 · connectivity.ts

`src/utils/connectivity.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D042 | 4-13 · session → connectivityRows merge | report frame | Validate rows, reject older finite receipt fragments, shallow merge repeated IDs → Map | A | +mt | B·F |
| D043 | 14-26 · connectivityRows → projection | merged board | Keep wire, project independent status/insertion/receipt and 120 s freshness → BoardInfo | B | +s | 1 |

### D044 · socketSession.ts

`src/svc/socketSession.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D044 | 24-33 · updateBoards → sameBoard | candidate board | Compare freshness and flat wire entries → reuse decision | I | +t | F |
| D045 | 116-141 · channel → updateBoards | snapshot | Discard invalid snapshot or stale reports, consult lastKnown, cancel on changed sensor ID, preserve identical row objects → candidate list | I | +ms | B·F/B |
| D046 | 142-146 · updateBoards → publish | snapshot | Compare identities and size, replace changed map, schedule and notify → board consumers | I | +s | B |
| D047 | 147-156 · update/expire → scheduleExpiry | changed snapshot or expiry | Scan earliest fresh deadline, set bounded timeout → expire | I | ms | B/1 |
| D048 | 157-174 · timer → expire | deadline or resume | Scan, lazily clone map and stale rows, reschedule, notify when changed → status | B | +ms | B |
| D049 | 52-64 · live alert → highlight | alert or 15 s expiry | Validate and serialize pair, renew timer then delete on expiry and notify → grid | U | +ms | 1 |
| D050 | 289-309 · hooks → subscribe/hasAlert/getters | snapshot or subscription | Register listeners, return identity snapshots or build pair key for membership → React | I | +t | 1 |

### D051 · useHierarchy.ts

`src/components/HierarchyTree/useHierarchy.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D051 | 21-43 · route → load | auth/location | Parallel directory reads, remove now-listed extras by nested search, guard cancellation → owner state | I | +s | H+X·B/H |
| D052 | 45-61 · hook → discovery | directory or boards change | Memo combined array and IDs, Set lookup and one-week ghost scan, append extras → hierarchy | C | +s | H+B |
| D053 | 63-80 · hook → sync/select | ID list/session or user change | Remember directory IDs, set polling, clear removed selection and transfer local choice → session | I | mt | B/1 |

### D054 · hierarchy.ts

`src/utils/hierarchy.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D054 | 7-30 · panel → buildDevicesHierarchy | directory/search memo | Index groups, attach children and searched stations, append unassigned → tree | U | +s | H |
| D055 | 31-57 · tree → statusOf/sensorName/indicators | board or tree memo | Freshness and insertion status, hex name and postorder group totals → badges | U | +s | H |

### D056 · HierarchyTree.tsx

`src/components/HierarchyTree/HierarchyTree.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D056 | 12-55 · layout → HierarchyPanel | render | Memo tree by hierarchy/query, serialize query/filter/count key, hide controls but retain tree → nodes | I | +t | 1 |

### D057 · DevicesHierarchyTree.tsx

`src/components/HierarchyTree/DevicesHierarchyTree.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D057 | 14-101 · tree → BoardItem | changed props | Project TTL, sensor and board indicators → memoized station row | U | +t | 1 |
| D058 | 103-184 · panel → recursive tree | render/toggle | Reuse counts, copy collapse Set on toggle, map children and filter status → row props | U | +t | H |

## Destination · property streams

### D059 · telemetryRows.ts

`src/utils/telemetryRows.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D059 | 14-41 · store → liveSamples/timed | admitted frame | Validate exact string board, Set distinct names, test known names, create samples sharing wire, finite safe device clock gate → append | B | +t | P·K/P |
| D060 | 43-54 · request/merge → historyStreams | dictionary | Iterate known own arrays, reject foreign boards and bad times, wrap by dictionary key → per-property Timed lists | B | +mt | K+M |
| D061 | 55-64 · historyStreams → sort/compact | nonempty property | Descending sort, first equal time wins by in-place write index and truncate → Streams | I | ms | N·log(N+1)/N |

### D062 · telemetryState.ts

`src/utils/telemetryState.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D062 | 41-62 · store → WindowRows | push/trim/iterate | Append, clear expired slots, slice when half consumed, iterate from head → chronological windows | I | ms | E+N/N |
| D063 | 64-75 · getStream → stream | first property | Create raw/display windows, watermark, pending and points slot → streams map | I | +s | 1 |
| D064 | 90-124 · session → createTelemetryStore/reset | init or reset | Validate period, initialize state or clear streams and advance generation → snapshot | I | +ms | K/1 |
| D065 | 125-143 · flush/period → prune | window update | Check all streams, trim both windows, invalidate changed point views, filter old pending and drop never-flushed empties → retained streams | I | ms | K+E+S+Q/S+Q |
| D066 | 144-164 · reduce → append admission | timed sample | Check board horizon, high and pending tail, latch rule, push and test elapsed span → wait or flush | B | ms | 1 |
| D067 | 165-175 · append → detach | flush | Update board maximum, filter expired contributors if needed, set high, clear pending and append raw samples → raw window | I | +ms | q |
| D068 | 176-185 · append → display | flush | Attach mean and contributors to newest or format every raw row, prune and publish property/time → display and state | I | +ms | q·(F+L) |
| D069 | 187-202 · reduce → merge preparation | history affected stream | Index retained raw by UT64, clone display wrappers and reformat → scratch map and shown list | I | +mt | N·(F+L) |
| D070 | 203-218 · merge → overlap | affected stream | Close pending prefix at history head without means, keep newer tail, skip history times in raw index and format others → merged set | B | +mt | (q+N)·(F+L) |
| D071 | 219-239 · merge → window replacement | merged stream then final prune | Sort raw and shown ascending separately, rebuild windows, map points to gap pass, store latest and first changed key → snapshot | I | +ms | N·log(N+1)/N |
| D072 | 241-258 · session → reduce lifecycle | selection, mode, reset or refresh | Reset on ID/mode change, clear pending only on resetPending, increment generation on refresh → request ownership | I | ms | K/1 |
| D073 | 259-271 · settings/history → reduce | period/unit or result | Period validates and prunes, units loop streams to rebuild, history checks generation → store | I | mt | K/1 |
| D074 | 76-83 · units → rebuild | each stream | Materialize display list, format from representative and optional means, annotate gaps, invalidate vector → same display wrappers | I | +ms | N·(F+L) |
| D075 | 272-289 · session → reduce live | live action | Check live mode/selection/generation, fold admitted properties, assign final state → identity comparison | I | mt | P/1 |
| D076 | 302-307 · chart → readPoints | visible request property | On miss materialize reference array from display, reuse hit, allocate empty array for absent → chart dictionary | I | +s | N |
| D077 | 290-315 · diagnostics → activeStreams/read | explicit read | Yield current keys or copy/reverse raw and copy display refs → diagnostics/tests | I | +t | K+N |

## Destination · formatting and history

### D078 · formatTelemetry.ts

`src/utils/formatTelemetry.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D078 | 7-27 · formatter → convertMeasure | numeric field | Check number/nonblank string and finite value, apply unit factor or offset → number/NaN | B | t | 1 |
| D079 | 34-45 · store → formatTelemetry | display row | Attach sample, timestamp and values object, direct ACC axis extraction → Point | I | +s | 1 |
| D080 | 45-52 · formatter → spectrum | optical array row | Ordered channel objects with null invalid entries, alias spectrum into values under ABS or T90 → point | U | +s | L |
| D081 | 53-68 · formatter → scalar/stats | other row | Project dictionary fields, raw ORIGINAL and selected primary, preserve wire indicator, resolve scalar alias and unit → values | B | +s | F |
| D082 | 73-84 · hook → formatHistory | formatted history miss | Validate stream and walk descending rows backwards into chronological points → bridgeGaps | I | +s | N·(F+L) |
| D083 | 85-106 · bridgeGaps → spectrum | series rebuild | Skip ACC, track previous finite readings per channel, annotate short gaps by rule → point channel placeholders | U | ms | L·N/1 |
| D084 | 107-126 · bridgeGaps → scalar | series rebuild | Mark missing runs and endpoints, set short-run placeholders in values → points | U | ms | N/1 |

### D085 · telemetryMgmt.ts

`src/svc/telemetryMgmt.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D085 | 15-28 · history/download → createTelemetryQuery | key or request | Join array if needed, stringify bounds, optional props and download flag → URLSearchParams | A | +t | K |
| D086 | 30-49 · requestRows → history | GET | Fetch with signal, decode JSON and require envelope shape → results or error | A | +t | W |

### D087 · chartHistory.ts

`src/svc/chartHistory.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D087 | 12-26 · hook/cache → requestRows | network operation | Get authorization, check errors and signal, select requested arrays without row copies → wire dictionary | A | +t | K |
| D088 | 29-46 · static effect → acquire | static request | Serialize full and range keys, reverse cache snapshot, evict expired while searching and promote covering hit → resolved lease | I | +mt | Y·K/Y+K |
| D089 | 47-72 · acquire → pending | exact miss | Reuse or start abortable shared job, call requestRows and historyStreams, admit only full nonempty unshortened sets, cap eight and expire after 30 s → cache | I | +s | K |
| D090 | 73-88 · consumer → release | lease lifecycle | Count readers and abort pending job when last leaves → pending map | I | ms | 1 |

### D091 · useChartData.ts

`src/utils/hooks/useChartData.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D091 | 15-22 · hook → historyPoints | static property | Weak lookup by row vector, check units and rule identities, format on miss and replace entry → shared points | I | +s | 1 |
| D092 | 23-39 · module/hook → tabs/timeFormat/failure | init or render | Extend spectrum queries with UV, map error classes and compare local-adjusted date span → labels and tabs | U | +t | K |
| D093 | 41-69 · ChartArea → active memo | render/dependency change | Select settings and store revision, share tile property list, memoize request descriptor → effect | I | +s | 1 |
| D094 | 70-93 · hook → static effect | active static descriptor | Acquire range lease and guard owner completion, release on cleanup → local result | I | +s | 1 |
| D095 | 95-120 · hook → live effect | active live descriptor | Take wall-clock bounds, schedule all-property read, guard ownership, dispatch raw history and abort stale work → store and completion | I | +s | 1 |
| D096 | 121-149 · hook → data memo | dependencies and render | Select streams, read cached vectors or static projections, check every property for data and expose units/period/buckets → ChartArea | I | +s | K |

## Destination · presentation and export

### D097 · TelemetryLayout.tsx

`src/components/Telemetry/TelemetryLayout.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D097 | 48-94 · layout → ChartArea | render | Invoke hook before status gates, choose disconnected, loading, error, empty, tile or empty chart body → DOM | U | +t | 1 |
| D098 | 95-167 · route → TelemetryLayout | render/selection | Memoize session/auth range cache, derive board status, map tabs, History moves tiles to static list → chart and filters | I | +s | K |

### D099 · TelemetryFilters.tsx

`src/components/Telemetry/TelemetryFilters.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D099 | 29-122 · filters → Dates | render/commit | Adjust timezone, split and display local date, parse edits or update bounds, pass download range → settings or file | U | +t | 1 |
| D100 | 125-260 · layout → filters | render/action | Map available units, bounds and periods, select mode, remember tooltip toggle → settings and chart inputs | U | +t | Z |

### D101 · GridView.tsx

`src/components/Telemetry/GridView.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D101 | 83-103 · ChartArea → GridView | render | Map graph metadata to stream vectors, unit, bucket width and UV head → memoized elements | U | +t | C |
| D102 | 20-82 · grid → GridItem | changed props or alert snapshot | Subscribe by board/property, check tail, lock and alert, pass spectrum or title, reading and plot → DOM | U | +t | 1 |

### D103 · CompactView.tsx

`src/components/Telemetry/CompactView.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D103 | 63-81 · ChartArea → CompactView | render | Map definitions to tail point refs and units → memoized items | U | +t | C |
| D104 | 18-62 · compact → CompactItem | changed props | Choose slot or scalar, disable absent icon, show reading or lock → DOM | U | +t | 1 |

### D105 · Tile.tsx

`src/components/Telemetry/Tile.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D105 | 9-18 · tile → destination | navigation | Find tab by graph ID → tab state | U | t | K/1 |
| D106 | 20-35 · reading → tileNumber | display field | Reject nonfinite, cache fixed-digit formatter per unit, truncate except pH → text | U | +s | 1 |
| D107 | 36-83 · tile → Title/Reading | changed scalar render | Flow indicator fallback, omit missing unit, map four statistics and Hz for PRS/FLW → text nodes | U | +t | 1 |
| D108 | 84-119 · tile → SpectrumTile/OffsetIcon | slot render | Expose channel lengths and title, stop disabled action propagation → placeholder DOM | I | +t | 1 |

### D109 · TilePlot.tsx

`src/components/Telemetry/TilePlot.tsx`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D109 | 16-26 · TEMP → temperatureSeries | plot render | Floor device timestamp by interval, overwrite last reference per contiguous bucket → ordered series | U | +mt | N/D |
| D110 | 27-32 · plot → tickIndices | plot render | Select first, optional midpoint and last indices → labels | U | +t | 1 |
| D111 | 76-105 · tile → TilePlot | plot render | Scan finite values, pad domain, derive category width and projection → plot geometry | U | +t | N/1 |
| D112 | 106-124 · plot → line | one or two scalar paths | Map values to y or NaN and invoke curve → fill/stroke elements | I | +t | N |
| D113 | 33-75 · line → curve | path pass | Find finite runs, bound tangents, concatenate cubic commands and close fill to baseline → SVG strings | I | +t | N |
| D114 | 126-184 · plot → SVG and ticks | plot render | Map reduced bars or test _NULL presence, emit gradient, paths, dot, ticks and local Date strings → React subtree | U | +t | N/D+1 |

### D115 · useTelemetryDownloader.ts

`src/utils/hooks/useTelemetryDownloader.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D115 | 4-51 · Dates → downloadTelemetry | action/completion | Local date filename, generation and status/timer, all properties and 500000 limit → download service | U | +ms | 1 |

### D116 · telemetryMgmt.ts

`src/svc/telemetryMgmt.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D116 | 70-98 · download hooks → file requests | action | Telemetry GET with download flag or recording adapter POST with ID → response | A | +t | K |
| D117 | 50-69 · response → download/saveBlob | file result | Read blob, create object URL, temporary link click, remove/revoke → browser file | U | +mt | W |

## Destination · profile

### D118 · profile.ts

`cfg/profile.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D118 | 20-90 · Vite → profile selection | build | Read and validate profile, variant, brand and public overrides → Vite configuration | I | +t | Z |

### D119 · vite.config.ts

`vite.config.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D119 | 6-24 · config → aliases | build | Stringify connection and select variant and brand modules → bundle | I | +t | Z |

### D120 · index.ts

`src/config/index.ts`

| ID | Lines · caller → operation | When | Flow | Class | Memory | T/S |
|---|---|---|---|---|---|---|
| D120 | 1-15 · module → config | init | Combine profile with polling, limit and initial period constants → services | I | +s | 1 |
