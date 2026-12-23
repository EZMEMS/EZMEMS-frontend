# Architecture and telemetry

## Observed data path

1. AuthRouteOnPrem initializes session and types. Telemetry loads reference data and history. WSMgr handles concurrent connectivity and live data. [Wire details](api-contracts.md) and [channel matrix](build-variants.md) are separate.
2. utils/telemetryState.js resets latest accepted timestamps, raw and formatted stores, selected sensor and XHR refs on board change. Same ID preserves data. Telemetry.jsx checks normalized requested board against selectedBoardIdRef before history dispatch. Static reducer updates replace data. Live history merges current rows first so live duplicates win.
3. utils/processSensorData.js processEntireSensorData iterates canonical properties including ACC, defaults absent arrays to empty, rejects nonfinite UT64, keeps first per timestamp per property and sorts descending. With state, trim relative to the greatest latest timestamp across properties. telemetryHelpers/telemetryRetention.js keeps the period, at least 180,000 ms for ABS, T90 and UV. Reversed copies feed chronological formatting. History gaps carry last values in *_NULL for dashed lines, add *_PLACEHOLDER within bounded gaps up to 90 seconds. Incremental formatting follows a separate path.
4. utils/telemetryBuffer.js isolates board/property pairs. Finite UT64 and board required. Prepend strictly newer rows within the pending batch. Flush on incoming data spanning at least 100 ms and, if longer, periodMs/1000 (assumed 1,000 pixels). No timer flush. Reset on selection or subscription refresh. The supplied latest history timestamp is unused here.
5. createSensorDataProcessor rejects unknown properties and stale, repeated or expired rows using both stored head and latestAcceptedRawTSRef. Above a 100,000 ms period, average accepted batches. averageTelemetryRows.js clones the first received row and averages every numeric field on it, including numeric metadata. Missing values can propagate NaN. Preserve this observation for [review](known-issues.md). Prune even quiet streams, rebuild on units change or append chronologically, signal updatedPropName, updatedTS and conversion timestamp.
6. utils/formatTelemetry.js uses UT64 as timestamp, keeps ts and BOARD_ID, projects only the tagged channel. PRS and FLW expose converted raw as *_ORIGINAL, *_MEAN as main, indicators unchanged and other prefixed statistics converted. ACC keeps X/Y/Z, PH uses pH. Spectra use finite numbers or null. converters.js converts invalid scalar input to NaN. mBar → Bar ÷1000 or PSI ×0.0145038, L/min → mL/min ×1000 or gpm ×0.26417205, °C → °F ×9/5+32. EC supports mS/cm, S/cm and µS/cm. Preserve unitsMap, maxDecimals and en-US truncation/halfExpand call sites.
7. utils/hooks/useChartData.js reads live formatted refs or queries selected dates with tab property names. Reuse downloaded data only for matching board, exact endpoints and covered names. Merge extra channels for the same range. Ignore cancelled responses. useListViewGraphData.js joins timestamps, carries prior values, filters by permitted parameter IDs and legend, tracks domains, grouped axes/ticks and latest values. Verify array channels separately. TemperatureTile keeps the latest sample per floor(timestamp / (period / ARRAY_LENGTH)) bucket for ticks. SingleView, TurbidityView and SpectrumView have distinct chart/tooltip logic. Preserve useXAxisZoomState, useExternalBrush, SeparatedBrush, marker overlays, scaling margins and custom axes. useSpectrumData.js separates timestamps by channel, combines UV and numeric wavelengths, and supports a static timestamp ruler. Sorted per-channel series bridge missing points between finite readings up to 180 seconds apart using the prior measurement.

## Target telemetry boundaries

Apply [domain knowledge](domain-knowledge.md) and [the detailed trace](telemetry-audit.md) before porting the observed behavior above. The legacy clock merge conflicts with the confirmed semantics. Apply the per-property policy below.

1. Transport retains original field names, presence and precision. Normalize only verified encodings into deviceTimestamp and, for telemetry ts, serverReceivedTimestamp. Keep board connectivity, marker dates, query windows and UI update times distinct. Preserve the original pair for each contributing observation. Bind both clocks to their source sample through aggregation.
2. Use exact API property keys for series. Preserve board, sensor and channel context when supplied. Resolve UI parameter and tab IDs only for presentation. Never infer physical identity from equal units, display groups or measurement types. Do not resurrect numeric buckets, including on unknown input.
3. Keep raw sample metadata separate from measurement statistics and per-view coordinates. Index by the clock appropriate to the operation, with explicit missing-data handling. Avoid merging provenance into a single shared field on a list point. Preserve emitted wire fields without falling back across clocks. Confirm disputed aggregation and freshness behavior before implementing it.
4. Keep alert compatibility in the save adapter and review direct diagnostics separately. No PSID in shared domain types, state selectors, calculation inputs or view models. Use [build-selected features](build-variants.md#proposed-build-selection) for static differences.

## Parameter-specific averaging

[averaging-defaults.json](averaging-defaults.json) is a versioned build input keyed by all 15 canonical API properties under properties. Each record inherits defaults and can override timing independently. Apply to accepted live rows before unit conversion. Partition by board, property and available physical source identity. Keep historical samples unchanged.

| Setting | Default and source |
|---|---|
| bufferMs, targetPoints | 100 from cfg/common.env WS_TELEMETRY_BUFFERING_LEN and 1000 from telemetryBuffer.js's hardcoded pixel divisor. Keep independent of query limits |
| mode and fields | mean on explicit fields. averageTelemetryRows.js uses arithmetic means. formatTelemetry.js supplies measurements. PRS/FLW include numeric statistics using the same mean, including MIN and MAX. FLW_COMP remains separate from FLW_MEAN pending Q12. Keep indicators unchanged |
| Spectra and vectors | ABS and T90 each have nine wavelength keys. UV uses the three ABS keys actually projected. ACC axes stay independent. Derived from telemetryProperties.js and formatTelemetry.js |
| minRetentionMs | Zero adds no extra floor. ABS, T90 and UV have a 180000 ms floor from telemetryRetention.js. Retain max(periodMs, floor) |
| historyGapMs, spectrumGapMs | 90000 from processSensorData.js and 180000 from useSpectrumData.js. These control display gaps only |
| tileBuckets | TEMP uses 32 from TemperatureTile.jsx. Keep latest per display bucket independently of aggregation. Ignore the unused temperature/downsample.js averaging path |

For verified millisecond inputs, flush on arrival when device-time span reaches max(bufferMs, periodMs / targetPoints). Average only when mode is mean and periodMs / targetPoints strictly exceeds bufferMs. At 100 seconds the default keeps every accepted sample. Above 100 seconds emit one aggregate per completed batch. Reject history overlap using the per-stream raw high-water mark before averaging. Preserve raw samples and both clocks.

**Assumptions where the source is incomplete.** Use the newest accepted sample as display anchor and retain its original timestamp pair and metadata. Exclude numeric IDs, statuses, indicators, timestamps and unrelated fields. A missing or nonfinite value yields null for that field alone, following the commented finite-value guard in telemetryBuffer.js. No zero substitution. Only include listed fields present on the representative row. Keep unknown properties outside aggregation. Optional raw mode preserves every row and uses the buffer interval alone.

### Browser storage

Use localStorage key `ezmems.telemetry.averaging.v1` for sparse user overrides. Example value is `{"version":1,"properties":{"TEMP":{"targetPoints":500},"ACC":{"mode":"raw"}}}`. Ship defaults at build time. Keep field lists and provenance policy build-owned. Never store samples, device identifiers, variant flags or command capabilities here. Keep INIT_PERIOD and unit preferences separate. No new settings screen implied.

Read once and validate version, own known property keys and allowed settings. Accept mean/raw, positive bounded integer bufferMs and targetPoints, nonnegative bounded durations and positive TEMP bucket counts. Ignore invalid entries. Fall back to defaults in memory on malformed or unavailable storage. Keep in-memory choices if saving fails. Persist only changed values on explicit preference changes. Refresh affected rules on storage events at batch boundaries. Remove overrides to reset.

Precompute a direct property lookup and field lists once. Use one pass of sums and validity flags per batch in source order. Keep raw history independently. No per-message storage access, JSON preference parsing or arbitrary payload-key scans.

## Socket recovery and device access

M11 must bind open, message, error and close on every socket. Use one owner per session and channel, invalidate old callbacks and cancel timers on teardown. Reconnect unexpected recoverable closures including 1006 with capped backoff and jitter. Stop after intentional cleanup or terminal authorization failure. Refresh credentials as required. Restore one connectivity poll and current board subscription when open. Reject stale results and isolate malformed frames. Never replay commands.

Keep known offline boards selectable by ID without current boardInfo. History access must not depend on a live subscription. Preserve date selection, zoom, navigation and historical downloads. Hide device controls on unknown or unreachable states and recheck capability and connectivity at dispatch, including countdown callbacks. Cancel queued writes on disconnect or selection change. Reconnection must never resume a pending command.

## Proposed destination

Keep src/index.tsx, UserContext.tsx, ThemeWrapper.tsx, components, context, svc, utils/hooks, utils/telemetryHelpers and style aligned to source. Preserve component-local styles, selectors, fonts, theme and resources. Keep React Router HashRouter, shell and feature providers. Keep typed reducer actions, distinguish shared refs from reactive metadata and isolate subscriptions in WSMgr with testable cleanup. Avoid replacing state libraries or chart engines without evidence.

Use a typed build configuration with explicit service imports, numeric/boolean parsing and brand registry. Avoid eval, unrestricted environment injection and runtime configuration. Replace Auth0 branching in the target with a small replaceable session provider and allow-all access checks. Keep wire DTOs, normalized rows and view models distinct where the source transforms them. Type property keys, parameter IDs and tab IDs separately. Preserve the GET/POST differences, credential handling, blob paths and session order. Test the same fixtures at service, reducer and component boundaries. Verify Vite root imports, JSX currently embedded in JS, case-sensitive paths and model URLs in the container. See [Phase 1 decisions](decisions.md#phase-1-implementation) for implemented scope.
