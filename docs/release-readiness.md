# EZMEMS release readiness • Phase 18

Phase 17 merged through PR 11 at 55d1e42. The [engineering review](phase18-review.md) covers the current branch. Start with the [owner comparison](owner-comparison.md) on port 9203. Phase 18 passed strict TypeScript, ESLint, formatting, 246 tests per variant, 17 Chrome workflows per default build, two per Renolit build, four production builds and asset checks. [Local gallery of 117 final captures](../review/phase18/run-1798611458854/index.html) with logs alongside. No full original comparison, Windows scaling, real service, Docker or physical acceptance in this phase.

**Hold production release.** The development branches are cumulative. Automated evidence uses synthetic data, intercepted Chrome traffic and a loopback fixture. No live backend, database, hardware or deployment activity.

## Owner checklist in priority order

1. [ ] Obtain sanitized matched samples using [manual verification](manual-verification.md). First resolve Place deletion and label preservation, ambiguous command acknowledgements, alert EC/flow units, disabled settings and delivery for unselected Boards. Verify session restart and historical clock boundaries. See [server contracts](backend-todos.md).
2. [ ] Run the [isolated Compose check](deployment.md#owner-run-isolated-docker-verification) on a disposable host for all four builds. Verify ingress and refresh on Windows 11 Pro/IoT and rehearse rollback before site use.
3. [ ] Owner only, verify moves, interrupted deletion, records and alarms with restorable disposable data. Hardware team only, verify each controller and firmware, status masks, physical readback, timed steps, target changes and cancellation. Record the outcomes separately. Never assume a cancelled request was undone.
4. [ ] Compare [local gallery](../review/phase15/desktop-1798583802569/index.html) against matched original captures at actual panel scaling. Include Grid/Compact, dense and sparse charts, spectrum and 3D, alert and marker overlays, tree and edit dialogs. Confirm revised Device Manager controls and elapsed-day formatting.
5. [ ] Qualify sustained Grid, dense List and 3D on the minimum shared i5/16 GB host. Confirm cold startup, memory, frame pacing and recovery with normal co-resident workloads. Review the remaining [owner choices](pending-questions.md), fix verified discrepancies and record acceptance before release.

## Scope and confidence

| Milestones | Delivered | Evidence still required |
|---|---|---|
| M01–07 | Typed Vite foundation, brands, hash routes, theme, session and transport | Site startup, server restart and API compatibility |
| M08–14 | Property and unit registries, averaging, source isolation, live and static queries, hierarchy, settings and sockets | Clock boundaries, reduced data overlaps, deployed connectivity |
| M15–20 | Grid, Compact, scalar List, single charts, NTU groups, categorical ABS spectra, zoom, ruler and gaps | Reference appearance, FRQ scaling, TEMP counts and target performance |
| M21–22 | General diagnostics, lazy 3D, guarded Identify, offsets and priming | Physical controller matrix, units, command replies and final timing |
| M23–27 | Export/cancel, labels, recordings, ZIP, markers, Places, offline assignment and canonical navigation | File format and limits, server persistence and deletion guarantees |
| M28 | Partial. 290 indexed synthetic views, both themes, NTU/default and ABS/Renolit at three desktop sizes | Matched originals unavailable. No pixel-equivalence claim |
| M29 | Active editor, Alarm sets, all-Board notifications, dismissal, snooze, header and timed Grid highlighting | Partial contract verification. B05/B09 and actual event identity |
| M30 | Automated integration and short profiling complete | Partial field qualification. Sustained Grid, site and hardware evidence |
| M31 | Build matrix, packaging fixes, test fixture and operations guide | Partial. Docker build, real Nginx and site acceptance pending |
| M32 | Review and local handover complete | Release sign-off blocked by the gates above |

D70 retires maps, location, account and admin screens, standalone diagnostics, MODBUS, monitor drafts, schema administration, SoftParams and wizard. Backup preferences only. Information remains disabled. Spectrum offsets and baseline await upstream evidence. No active historical alert service was verified.

## Evidence and limitations

- Phase 17 logs in review/phase17/run-1798585167425. Strict TypeScript, full ESLint and formatting passed. Both variants passed 244 tests across 28 files each. Production Chrome passed 17/17 NTU and 17/17 ABS with one worker. Four accelerated retention windows ended with empty reset counters. Four production bundles passed brand, variant, lazy chunk, local GLB and entry checks. Phase 16 also exercised both Renolit shells. Loopback HTTP and WebSocket checks passed against the fixture directly. Docker execution would modify infrastructure outside the workspace.
- Reviewed controller eligibility, late callbacks, duplicate and ambiguous writes, partial outcomes, session disposal, timers, JSX text handling and download URL revocation. Preferences tolerate denied storage, with possible partial persistence across keys. No telemetry archive in browser storage. No application console logging or raw HTML insertion found. Keep socket URLs private. Offline dependency review only, no external advisory scan. Single-user on-premises access requires a trusted site.
- Numerical tests exercise UT64 separately from receipt ts, sparse and multi-property frames, zeros, negatives, unit changes, per-field averaging, independent wavelength expiry, TEMP buckets, adaptive scaling and resolution refinement. History retains originals for redisplay and shares active work. Only the alert serializer writes the required legacy psid field. Same-ID delayed frames after A → B → A lack a wire generation. No inferred session renewal or extra alert subscription.
- [Performance report](performance/m30.md) documents the unexplained Grid slowdown and rejected List change. The lazy Three.js warning remains. The original overnight Grid log had 2452 long tasks despite zero reported errors. Short runs cannot exclude recurrence.

Post-checkpoint NTU Grid sample on 3a542d6, [local log](../review/phase17/run-1798585167425/grid-soak-1798585664674.log). Six 30 s blocks at 64/s sent 11520 messages. Zero application errors, one live socket opening, two queries. Block p95 frame intervals were 50.1, 16.9, 17, 17, 16.9 and 50 ms. Two long tasks and a 283.2 ms maximum occurred in block one. Sampled heap ranged from 35.4 to 69.4 MB without forced GC. This three-minute check leaves sustained performance open.

For target testing in a clean PowerShell session, run one benchmark at a time. Allow for the last 30-second block. Stop if host resources are needed.

```powershell
$env:SOAK_HOURS = "1.95"
$log = "grid-" + [guid]::NewGuid().ToString("N") + ".log"
npm.cmd run bench:soak *> $log
$env:SOAK_HOURS = $null
```

## Review and merge

The owner merged Phase 17. Both ancestry and file equality with 4f476d8 were verified on main. Review only phase18 → main. Confirm the Sensor guard, history isolation, panel layout and representative paired screens before owner merge. Revalidate any intervening main changes. Deployment remains a separate decision.

**Next assignment** — qualify the accepted Phase 18 SHA on an isolated Docker host, add sanitized contract fixtures and run the owner and hardware checklist. Attach matched captures and a target Grid trace. Correct evidenced discrepancies only, revalidate and update this decision.
