# EZMEMS release readiness • Phase 19

**Hold production release.** The owner merged Phase 18 through PR 12 at 3a7c8d2. Phase 19 starts at its second parent 583dced with an identical file tree. Use the [owner handover](owner-handover.md) for startup, outstanding questions, manual acceptance order and merge procedure. Development review and site release are separate decisions.

## Phase 19 evidence

**Autonomous engineering concluded. Ready for owner review.** Final application source f3fb41b. Node 26.15.1, npm 11.11.0, Chrome 159 on Windows. Local evidence in review/phase19/run-1798625298008. All browser traffic used fixtures. No live services, physical operations, Docker changes, release or deployment.

- A focused test reproduced the client reconnecting after a terminal denial when a Sensor changed. The fix preserves denial and pending retry state. Final strict types, lint, formatting, 271/271 tests per variant, all four production builds and isolation checks passed. Targeted Chrome reruns passed 5/5 per default variant and 3/3 per Renolit variant. The full intercepted runs below preceded only this socket guard.

- Strict TypeScript, ESLint, formatting and both 270-test suites passed at c1a3c55. Covered startup timeout and explicit retry, stale responses, contradictory errors, partial changes, storage failure, suspended transports, command cancellation, clock jumps, optical rewind and 250 disconnect cycles. Four accelerated 115200-message turnovers retained 53.6, 54.9, 54.8 and 54.9 MB after GC. Reset reached 19.3 MB with empty counters.
- Offline npm ls and clean lockfile install passed. A tracked export with its own 208 installed packages builds independently. All four production combinations passed brand, variant, local fonts, CSS, icons, fallback image, lazy renderer and GLB checks. The 626 kB renderer warning remains. No dependency changes or registry audit.
- Searched production code for unfinished handlers, mocks, disabled controls, development addresses and debug output. Empty and loading states, model fallback, optional subscriptions and disabled Information are intentional. No accidental active stub identified. No reference checkout or developer path required.
- In paired production NTU runs with 11 staggered 4000-point traces, a single-pass gap experiment gave 50.2 ms p95 versus 50.0 ms before, including two frame waits. Both rewrote 385 paths in 35 moves. Discarded the change. Earlier controls varied from 149.9 to 284 ms. The first 3D burst had no sampled frames, so its frame statistics are invalid. A repeat recorded 33.3 ms p95 with 332 frames. Long cold tasks and host variation preclude general speed claims. No extended soak. The tracked export measured Grid and 3D burst p95 of 16.8 ms each over six seconds at 64/s. The initial 3D block included a 104 ms long task. The 1800 s processing replay measured 11.55 ms median and 18.57 ms p95. Retain existing rendering and replay policies.
- Both default Chrome suites initially passed 13/18. Five fixed-clock fixtures per build sent host-time connectivity reports years ahead of their simulated browsers. Aligned only the fixture clocks and refreshed the ABS report on its time jump. The clean export passed 18/18 per default build, including startup retry and missing 3D module recovery. Both Renolit builds passed 3/3 intercepted checks. Verified the dev and comparison server arguments from package.json on ports 9202 and 9203 for both variants using only local HTML and transformed module reads.

## Earlier evidence

The [Phase 18 engineering review](phase18-review.md) and [117 local captures](../review/phase18/run-1798611458854/index.html) remain available. Phase 18 passed static checks, 246 tests per variant, 17 Chrome workflows per default build, two per Renolit build and four production builds. See the [comparison checklist](owner-comparison.md), [manual verification](manual-verification.md), [backend contracts](backend-todos.md) and [deployment guide](deployment.md).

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
