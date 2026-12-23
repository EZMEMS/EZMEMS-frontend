# Property and timestamp audit

2026-12-23 extension to the [same baseline](source-baseline.md). [Domain rules](domain-knowledge.md) govern the target. Findings describe static source behavior only. Paths start at the reference root. Component basenames below are unique within the indicated feature.

## PSID occurrence register

Case-insensitive substring scan including comments, identifiers, obsolete files, tests and fixture keys. Reproduce from the reference with `rg --hidden --no-ignore -i --count-matches psid -g '!.git' .`. 1,732 matches in 29 files. Alternate spellings ps_id, property schema ID and parameter schema ID yielded no additional sites. Counts below group repeated matches by identical disposition. Each line range covers all matches in that range. No application execution or dataset replay.

- **R** Removable from target logic. Keep historical provenance only.
- **P** Replaceable using actual property identifiers.
- **C** Required by an existing API contract. No verified mandatory PSID occurrence was established. Continue sending observed compatibility fields until confirmed.
- **U** Unclear and requiring user clarification. Retain existing wire or visible behavior pending review.

| Reference and lines | Hits | Class | Evidence and action |
|---|---:|:---:|---|
| cfg/obsolete/*.cfg, ten files below | 20 | R | Two numeric selector lists per file. Current common.env uses names. No active profile needs those lists |
| src/components/WSMgr copy.jsx 13, 27, 186–245, 297–303 | 40 | R | Unimported predecessor. Remove schema translation, numeric fan-out, per-ID cache, comments and ordering dependencies. Preserve active WSMgr property path |
| src/components/TelemetryChartCFG.jsx 7–11, 16–19, 22–25, 30 | 14 | R | Unconsumed ChrtCFG duplicates channel information with constant bucket 2 and obsolete aliases |
| src/utils/telemetryHelpers/telemetryFileLoader.js 16–23 | 4 | P | Unused CSV helper loops and writes a psid column. If retained, key by actual property and preserve clock fields. Live callers use blob helper only |
| Telemetry/TelemetryTab/components/TurbidityView/components/TurbidityList.jsx 46 | 1 | P | Offset click references undefined propNamesAndPSIDs. Use already imported telemetryProperties.PROP_NAMES for PARAM_ID |
| Same TurbidityList.jsx 48–49 | 3 | R | Undefined PSIDS lookup and unused modal PSID field. OffsetModal and setZeroHandlers use property name. See Q11 before changing visible behavior |
| AllParamsView/components/OffsetModal/OffsetModal.jsx 26 | 1 | R | Commented lookup by schema bucket |
| src/components/AlertsPage/AlertsPage.jsx 42, 78 | 3 | R | Local copy of base.psid and old comment. UI uses prop and valueType. Preserve source definitions separately for serialization |
| Same AlertsPage.jsx 80 | 1 | U | saveBoardAlerts sends top-level psid 2. Preserve in service pending Q11 |
| AlertsPage/components/AlertsSetsModal/AlertsSetsModal.jsx 52 | 1 | U | Same field when copying alarm sets to each board |
| src/components/SvcDev.jsx 120 | 1 | P | Diagnostic getBoardAlerts adds 2. Normal callers require only boardId and match property/valueType. Use normal read contract if retained and confirmed equivalent |
| Same SvcDev.jsx 202 | 1 | U | Diagnostic save uses same compatibility field |
| src/components/Admin.jsx 31–38, 83–84, 97–98 | 13 | U | Conditional cache diagnostics depend on numeric key segments, labels and time comparisons. No current getCacheSnapshot implementation found. Confirm scope and replacement contract |
| DeviceManager/**/MonitorDataRate.jsx 74 | 1 | U | MODBUS display text mentions 0x2F. No parser dependency. Preserve label pending scope/UX review |
| src/svc/sensorSchemaMgmt.jsx 9, 12, 21 | 3 | U | Legacy form key, input and selector for schema administration. No primary caller. Confirm any separate administration requirement |
| src/svc/demo/getDataSchema.js 26, 108, 240–241 | 4 | R | Demo table, column and lookup metadata outside on-prem processing |
| src/svc/demo/telemetryMgmt_dummy.jsx 16–17 | 4 | P | Old exclusion filter and comments. Use explicit property fixtures if demo retained |
| src/svc/demo/sensorGroupMgmt_dummy.jsx 22, 27–28 | 5 | P | Old connectivity selection by numeric ID. Model boardInfo separately from property rows |
| src/svc/demo/geTelemetryFromDB.js 5–23776 | 800 | R | Obsolete fixture keys. No inference of property identity from numeric values |
| src/svc/demo/renolit/geTelemetryFromDB.js 5–23776 | 800 | R | Same disposition for branded fixtures |
| API.txt 14, 109 | 2 | P | Historical selector and alert-type description superseded by propNames and getAlertTypes without selector |
| API.txt 117 | 1 | U | Historical save signature corroborates field presence only |
| docs/telemetry-property-contract.md 4, 51 | 2 | R | Negative references to schema translation and old selector. Retain prohibition |
| Same source document 72 | 1 | R | Documents removed read argument. Following text explicitly leaves save requirement unconfirmed |
| tests/telemetry.test.cjs 31, 36–37, 189, 201 | 6 | R | Intentional negative fixtures/assertions. Historical counts only. Ignore the legacy suite under D10 |

The register totals 1,694 removable references, 17 replaceable references and 21 unclear references. No occurrence has verified mandatory status. Totals count text matches, including historical examples and negative tests, rather than distinct features or proposed deletions.

Obsolete file stems grouped by the two matching lines in cfg/obsolete.

- 25–26 appear in dev_onprem_local_vok, dev_onprem_remote_vok, fe_cphi, fe_dev_local_docker-be_dev_local_docker and onprem-single_user-soft_params.
- 32–33 appear in fe_dev_local-be_dev_local, fe_local-be_api_dev_azure, fe_local-be_staging_azure and fe_staging_azure-be_staging_azure.
- 34–35 appear in fe_dev_azure-be_api_dev_azure.

### Indirect dependencies and boundaries

- Admin.jsx 27 also discovers boards via .5. cache keys. TelemetryChart copy.jsx 80–83 indexes sensorData["2"] and downscale.js 2 repeats this in a comment. Classify the former U with Admin, the numeric chart path R. No active chart consumer found for these numeric buckets. Numeric wavelength keys in spectra are actual wavelengths.
- AlertsPage 76 and AlertsSetsModal 43 spread definitions into alerts. If definitions include psid, nested values can pass to deviceMgmt.jsx → general.jsx POST unchanged. Class U for nested wire fields. Keep original transport data separate from the threshold view. Preserve exact payloads in mock tests before changing serializers. HierarchyTree and AlertsSetsModal reads use boardId only. SvcDev remains a diagnostic exception.
- general.loadDataSchema, sensorMgmt.schemaId and sensorSchemaMgmt describe administration. No evidence connects these to active telemetry interpretation. Treat opaque administration fields as U if retained. IndexedDB storage schema is unrelated.
- WSMgr 179–192 iterates propNames, tags rows and spreads original data. Incoming propName could overwrite the tag. Unknown extras including PSID can survive in raw refs or be averaged as numeric fields. History keys supply propName. processSensorData gates known names, formatTelemetry projects tagged data, useChartData and useSpectrumData request properties, and reducers retain samples by property. Keep extraneous metadata out of calculations. Source contract specifies scalar propName while active handler expects iterable propNames. See Q12.
- No PSID selection found in active hardware detection, unit conversion, permissions filtering, alert matching, offset request construction or live chart grouping beyond the exceptions above. Grouped views never establish physical equivalence. Compare [variants](build-variants.md) and [service contracts](api-contracts.md).

## Timestamp trace

The semantic names below follow [confirmed definitions](domain-knowledge.md). Numeric comparisons and formatting are observations. They do not verify the deployed representation.

| Operation and source | Reference behavior | Migration check |
|---|---|---|
| Live intake, WSMgr 179–192, telemetryBuffer.js 12–26 | Both fields pass through. Finite UT64 orders each pending board/property batch, rejects nonincreasing device times and determines flush duration. ts does not rescue missing UT64 | Test differing receipt order, delayed arrivals and independent streams |
| History, telemetryState.js 17–36, processSensorData.js 180–205 | Live rows precede overlapping history. First finite UT64 per property wins, descending raw and ascending formatted. LATEST_XHR_TS is the largest row-head UT64, not HTTP completion time. Empty/latest fallback uses local Date.now in processing | Retain original pair and provenance of selected row. Verify duplicate policy and empty stores |
| Live merge and retention, processSensorData.js 26–75 | Latest accepted raw UT64 and stored head gate duplicates. Batch head anchors expiry across channels. Period is in ms by client convention, spectrum floor 180000 | Replay quiet streams, device resets and skew. Cross-stream pruning needs Q13 |
| Statistics, averageTelemetryRows.js and formatTelemetry.js | Every numeric field on first row is averaged, potentially both UT64 and ts, unrelated measurements and identifiers. Raw high-water mark remains separate. PRS/FLW means and indicator handling are independent | Preserve original paired times. Separate derived bucket positions from event metadata. Apply [D11 defaults](architecture.md#parameter-specific-averaging) |
| Formatting, formatTelemetry.js 7–12, xAxisTicks.js, SingleViewLineChart, TurbidityGraph, AllParamsAreaGraph, ListViewLineChart, ChannelLinearChart | Both fields copied, timestamp derives from UT64. Ticks, zoom, tooltip and temperature buckets use chart time. MapPopup sorts property heads by UT64 | Test axes against device times despite differing ts. Preserve exact wire values before display rounding |
| List synchronization, useListViewGraphData.js 61–108 | Sort by timestamp and merge object fields at equal device times. Later spreads can overwrite ts of another property. Carry missing values forward. Empty or falsy latest uses Date.now | Retain per-stream receipt times outside merged plot points. Test epoch zero and distinguish carried values |
| Gap detection and spectra, processSensorData.js, useSpectrumData.js 65–164, TimestampRuler and ChannelLinearChart | History gap threshold 90000 on device-axis coordinates. Spectrum gaps up to 180000. Per-channel maps join on timestamp. Local selectedTimestamp.ts is a chart coordinate, updatedAt is UI time. Live tiles combine latest UV and numeric samples independently | Test boundary gaps and asynchronous channels. Do not imply simultaneous acquisition |
| Markers and recordings, ChartMarkersLayer 45–128, MarkerModal, RecordingView | Marker ts is an ISO event time converted to chart coordinates, snapped to closest data timestamp and serialized back to ISO. Recording start/end are distinct range fields. Prototype TestMarkers uses markersAndDataCombiner against data.ts | Verify overlay alignment and timezone. Keep marker semantics separate from receipt |
| Queries and exports, Telemetry.jsx 61–70, useChartData, useTelemetryDownloader, recordsMgmt.js | Browser now or chosen date values set tsFrom/tsUntil. Server supplies opaque download blobs. No visible backend clock or timestamp-column guarantee. Old unused CSV helper emits dynamic fields | Confirm server range semantics, exported columns and precision under Q13. Preserve blobs intact |
| Connectivity, WSMgr 205–219, UserContext 234–248, converters 129–145 | Merges boardInfo by ID then writes ts into UT64 when missing or greater. UserContext checks resulting UT64 for freshness. Telemetry 138 and both hierarchy trees check boardInfo.ts directly. Unknown-board gate uses ts over seven days | Clock conflation. Keep fields separate and review per-view freshness policy. No max across clocks or implicit replacement |
| Details, GeneralView 39–59, DvcMngrRightSide 51–52, ConnectivityModal 15–62 | Station last connection uses board.ts, multisensor uses updatedTS, often latest device sample. WiFi, cloud, CAN and reset fields multiply by 1000. GNSS_UNIX_TIME stored separately | Verify event units individually and confirm intended labels. Do not extend multiplication to UT64 or ts |
| Latency, Admin 50–55 and 95–98 | Legacy cache display calls ts device time and subtracts it from functionTS, also compares eventTime/serverTime. This label conflicts with confirmed telemetry semantics. No verified one-way latency calculation | Require confirmed origins, units and clock synchronization before interpreting differences as latency |
| Other clocks | Cloud-only Telemetry 265–280 checks a 30 s browser timeout with no active positive ref assignment found. MonitorTemperature uses locally sampled Date.now via useDvcMngrGraphsData. Tree reducer ts and toast timers are local. Old WSMgr copy orders and buffers on ts, demo services synthesize ts | Keep UI timers and simulated times separate. No inherited fallback from legacy paths |

### Evidence needed before conversion

For live, historical, connectivity and exported values separately, record sanitized examples and authoritative field definitions including epoch, unit, precision, number/string representation, timezone where relevant and safe numeric range. Check round-trip fidelity and duplicate resolution at original precision. A source example, digit count or matching browser display alone cannot establish these facts. Preserve unresolved values without coercion and record decisions under Q13.
