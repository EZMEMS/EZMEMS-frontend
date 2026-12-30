# Known issues and original audit findings

Current open items are in [release readiness](release-readiness.md). The I-series below records findings in the reference and their disposition.

## Phase 12 • backend evidence still needed

These are unverified contracts, not confirmed server defects. No live service was contacted.

- The original export's media type, name, server-side limit enforcement and handling of an aborted client are unknown. Gzip alone establishes compression only. Confirm the ZIP response independently.
- There is no cascade flag in the inspected deleteLabel request. The reference separately calls deleteRecording. The migrated client never does so when deleting a label. Verify database constraints and the shape of detached labels before deployment. No client count limit was evident.
- Confirm the per-board timestamps returned after a partial stop and whether the server requires a single board on delete. The confirmation explicitly lists affected IDs. A supplied boardId takes priority, otherwise the dialog targets the listed bundle. Confirm sub_label_id on start and edit. Historical add uses the selected board and ISO range. Assign a sublabel via edit afterward.
- Marker associations use name and color. No independent recording label ID was present on the marker wire contract.


Static findings at [baseline](source-baseline.md). No runtime failures asserted. Record a reproducer before correcting behavior. Questions refer to [pending decisions](pending-questions.md).

| ID | Evidence and possible impact | Next check |
|---|---|---|
| Grid soak | Severe transient frame degradation followed by recovery. Cause unknown. | [Investigate separately](performance/m30.md), non-blocking under D55. |
| I01 | Legacy placeholder descriptions predate SpectrumTile and current 14/8 property lists. | D54 and D61 settle tabs and List behavior |
| I02 | telemetryBuffer.js returns batches. processSensorData.js averages later. averageTelemetryRows.js includes timestamps and unrelated fields. | D11 use the property dictionary and retain raw clock pairs |
| I03 | WSMgr.jsx reconnects connectivity without onmessage, retries only unclean 1006, no explicit session socket cleanup. Selected board effect lacks wsTelemetry dependency. | D12 implemented in M11. Deterministic dual-channel restart, late open, remount and resource tests passed. Deployed behavior remains unverified |
| I04 | SpectrumOffsetModal.jsx Apply branches do no work and reset references accessToken without local binding. Priming still targets NTU optical properties in ABS. | D13 defer spectrum offsets and exclude NTU-only commands from ABS |
| I05 | GeneralView uses mask 0xf and DvcMngrMonitor 0xff. checkSensorInserted accepts connected, status uses ts or UT64 by caller. ID normalization differs between tree and transport. | Q05 compare sentinel, stale timestamps, mixed IDs and firmware |
| I06 | common.getBrand can treat an unbranded route as brand. AppLogo points to an unmatched root. | Resolved by D71. Intercepted Chrome covered direct entry, refresh, logo and old bookmarks |
| I07 | Device edit toggle commented out, monitor load button empty, draft configuration values present. AlertsPage exposes only Telemetry Thresholds. ModelDetails Alerts tab commented out. | D70 excludes unfinished monitor and draft. M29 implements active thresholds and notifications |
| I08 | LabelManagementSystem existing sublabel changes commented out. New sublabel and delete label calls omit auth argument. Deletion optionally fans out to recordings. | D66 implemented and mocked. Check server association cleanup separately. |
| I09 | useTelemetryDownloader passes signal but telemetryMgmt.downloadTelemetry does not forward it. Hook defaults xlsx, service fallback csv.gz, recording caller zip. Auto backup writes sample text. | D65 implemented and mocked. Verify server headers. Backup excluded. |
| I10 | NodeManagementForm invokes asset changes without awaiting completion. HierarchyTree changes refs before async marker/alert reads complete. | M26 awaits and verifies each directory write. Partial failure and stale confirmation covered. M29 rejects stale Board responses |
| I11 | DeviceHierarchyMgmt calls SensorMgmtSvc.c2dMsg while the current method lives on telemetrySvc. Legacy diagnostics and SvcDev include side effects. | D70 excludes legacy diagnostics. Retired links recover to Telemetry |
| I12 | WSMgr logs entire socket events. Service URLs include authentication data. Some catches discard errors. | M11 avoids socket and credential logging. Browser transport diagnostics remain outside app control |

## Additional findings from 2026-12-23

- I13 TurbidityList.jsx 46–49 uses undeclared propNamesAndPSIDs and PSIDS on the offset click. A property lookup is available. Restoring the visible control could enable writes. See Q11.
- I14 WSMgr.jsx 217 overwrites device time with a non-device field. Freshness then differs by consumer. averageTelemetryRows can alter both times. List points can overwrite receipt times when combining streams. See D11 and Q13.
- I15 Source property documentation conflicts with WSMgr live envelope and flow formatting. A scalar propName in the spread payload can override each iterated tag. Keep separate test cases under Q12.
- I16 Alert definitions may leak schema metadata through object spread. Save contract and legacy diagnostic fields remain unresolved. See [occurrence register](telemetry-audit.md) and Q11.

- I17 GridView and CompactView gate on connected status. ListView and TurbidityList distinguish static queries. Preserve a route to history from any offline selection. A missing boardInfo must not prevent selection or crash the details panel. Hide device controls and cancel pending writes under D14.

## Performance hypotheses

Original offline audit only. See [current measurements](performance/m30.md). Telemetry.jsx iterates connectivity IDs around full hierarchy resets and repeated board scans, and hydrates sequentially on location changes. Profile realistic board counts and repeated navigation. processSensorData filters stored series per flush, live arrays prepend, useListViewGraphData joins and scans timestamps, useSpectrumData sorts per-channel maps. Measure heap, commit frequency, dropped frames, conversion time and retained points across short and long periods. Include Three.js resource disposal and resize. Compare identical fixture replays before and after any proposed optimization. Require matching samples, timing semantics, axes, tooltips and screenshots.

## M11 deployment checks

- I18 Browser WebSocket errors may hide handshake rejection behind 1006. M11 applies capped retries to opaque failures. Confirm private authorization close codes and session survival across backend restart under Q14. No synthetic heartbeat or automatic new session request on disconnect.
- I19 D33 resolves the protocol. Implemented empty-array polling every 10 s and exact string IDs for live selection. See [required changes](design/api-review.md).

## M12 owner review

- The original tree can display a lifespan bar beside No sensor found if an uninserted report includes sensorTTL. The white All bulb blends into the light selector. Tiny count badges may crowd multiple digits. Preserved for review. No source runtime screenshot available for direct comparison. Compare native scrollbar behavior, focus, typography, badge placement and narrow widths when one is available.
- The protocol identifies live rows by board ID without an echoed generation. After A → B → A, a delayed same-ID frame on the same connection cannot be distinguished from a current observation by subscription alone. Existing time ordering and history generations still apply. No invented wire fields.

## M13 follow-up

- Reference defaults may disagree between TEMP and TMP, or between the saved tab mode and the initial global mode. See D24. Failed storage writes may leave partial persistence across keys. Changes remain in memory for the current session. No new error banner.
- Backup preferences do not schedule backups. The reference timer writes test text. D65 retains only preferences. Chrome picker validation used a synthetic handle only. Compare the modal, scroll area and dropdowns against approved runtime captures under Q10.
