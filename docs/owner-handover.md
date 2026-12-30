# EZMEMS owner handover

Phase 19 is the final autonomous engineering branch. Start with read-only comparison. [Release readiness](release-readiness.md) separates automated evidence from field acceptance. Production release remains on hold.

## Start in PowerShell

Use Node 26.15.1, npm 11.11.0 and Chrome. A fresh clone needs the install once. The original frontend is optional.

```powershell
Set-Location C:\projects\github\EZMEMS-frontend
git status -sb
$env:APP_VARIANT = $null
$env:APP_BRAND = "default"
$env:BE_URL = "http://localhost:3000"
npm.cmd ci
npm.cmd run show:profile -- onprem
npm.cmd run dev
```

Open [localhost:9202](http://localhost:9202/#/telemetry). Stop with Ctrl+C. For ABS run `npm.cmd run dev:abs`. For [comparison](owner-comparison.md), leave the original on its port and use `npm.cmd run dev:compare -- --mode onprem` or `npm.cmd run dev:compare -- --mode onprem_abs` at [127.0.0.1:9203](http://127.0.0.1:9203/#/telemetry). Each origin has separate preferences. Opening a tab initializes a session.

| Setting | Selection |
| --- | --- |
| Variant | NTU uses onprem or build_onprem. ABS uses onprem_abs or build_onprem_abs. Keep APP_VARIANT unset when selecting by mode. ABS profiles supply Absorbance. |
| Branding | Both variants support default and renolit. Set `$env:APP_BRAND = "renolit"` before starting or building. |
| Backend | Replace BE_URL above with the approved HTTP(S) origin including port. No paths, credentials or queries. Restart or rebuild. Clear with `$env:BE_URL = $null` for [worker, panel and other profiles](build-variants.md) and same-origin production. |
| Production | In a fresh shell run `npm.cmd run build:ntu` or `npm.cmd run build:abs`. Each replaces dist. Check with `npm.cmd run verify:build -- abs renolit` using the matching pair. See [deployment](deployment.md). |

[Environment files](../cfg/env) and [profile loader](../cfg/profile.ts) set addresses, root name, polling, offline threshold, timeline, persistence and highlighting. [Application configuration](../src/config/index.ts) sets API paths and limits. [Averaging defaults](averaging-defaults.json) are per property. See [developer commands and troubleshooting](../README.md). Retry startup repeats failed lookups only. After access denial check session validity before reloading. Never share socket URLs.

## Delivered scope

- Telemetry includes the hierarchy, live Grid and Compact, List and individual charts, static history and zoom, General diagnostics, 3D orientation, settings, original export, recordings, ZIP and markers. Offline Stations retain history. NTU adds grouped optical traces. ABS adds categorical spectra and the historical ruler.
- Device Manager maintains Places and Station assignment. Label Management includes sublabels. Alerts supports Board thresholds, Alarm sets, notifications, snooze and Grid highlights. Physical actions include guarded Identify, offsets and priming with variant-specific steps.
- **Removed under D70** are maps and location, accounts and cloud administration, standalone diagnostics, MODBUS configuration, draft monitoring, wizard, schema administration and SoftParams. Authentication screens are outside the single-user product.
- **Deferred** are spectrum offsets and baseline comparison pending upstream evidence (Q04), scheduled backups beyond saved preferences, and any historical alert service. Information stays disabled.

## Remaining work in acceptance order

**Confirmed issues.** The backend places collection is incomplete (B01). The client uses assetHierarchy. Extended Grid runs have shown severe intermittent frame degradation. The cause is unresolved and D55 makes extended soak non-blocking for development. Dense List brushing, synchronous full-window replay and cold 3D startup can stall on slower hosts. See [measurements](release-readiness.md#phase-19-evidence).

**Protocol limits.** Delayed messages after selecting A, B, then A on one socket lack a subscription generation. Cancellation cannot retract a dispatched action. Multi-step changes can partially commit. Refresh authoritative state and verify outcomes before retrying. No automatic renewal or write replay.

The following checklist consolidates outstanding questions. Use [manual verification](manual-verification.md) for cases and [backend follow-up](backend-todos.md) for sample requirements. Record SHA, variant, host, sanitized identifiers, expected and observed results. Keep sessions and identifying data out of evidence.

1. [ ] **Read-only backend checks.** Verify real root, Board membership and null handling (B01/B04), restart survival, denial codes and subscriptions (Q14/B07). Match UT64 chart boundaries to exports across Sensor changes, receipt ts, duplicates, resets, sparse joins, reduced overlaps, TEMP counts, file types, limits and cancellation (Q13/Q25/B06). Check unselected Board events, identity, timestamps, disabled thresholds, EC and flow units and save envelopes (Q11/Q22/B03/B05/B09).
2. [ ] **Owner comparison.** Match Chrome data, theme, panel scaling and zoom to the original. Decide acceptable visual differences, Device Manager actions, elapsed-day formatting, saved static mode and blank bounds, provisional gap timing, FRQ scaling and Compact spectrum navigation (Q10/Q16/Q17).
3. [ ] **Owner-only mutations.** Use disposable restorable data. Verify offline moves, interrupted subtree deletion, occupied-leaf refusal and Station data preservation (B08). Exercise partial stops, recording scope and ZIP, child edits, label deletion without losing recordings, marker moves, disabled alarms and partial Alarm sets copies. Verify real acknowledgements before further writes.
4. [ ] **Hardware department only.** Check each controller and firmware, insertion, masks, stale discovery, BOARD_STATUS, Sensor changes, TTL, orientation and diagnostics (Q05/Q15). Verify Identify, alternate-unit offsets, reset readback, final priming writes, ABS completion and cancellation on close, disconnection and target change (Q31). Restore fixtures.
5. [ ] **Deployment and performance.** Run the isolated four-build Compose checks, Windows 11 Pro/IoT localhost and LAN tests, Nginx refresh, downloads, WebSocket upgrades and rollback rehearsal. Qualify cold 3D, dense List, Grid pacing and memory on the minimum shared i5/16 GB host. Coordinate any later assetHierarchy or legacy wire-field retirement with backend owners (B02/B03).

## Merge recommendation

Review [phase19 into main](https://github.com/EZMEMS/EZMEMS-frontend/compare/main...phase19) against merged Phase 18. Confirm the reviewed SHA, inspect [recovery and alarm acknowledgement handling](decisions.md#phase-19-client-recovery-safeguards), compare priority screens and rerun affected [checks](../README.md#development) if main advances. Merge through the normal owner-reviewed PR when satisfied. Record external acceptance separately before any production rollout.
