# Phase 18 engineering review

Base 55d1e42 with exactly the tree of 4f476d8. Local logs and screenshots in review/phase18/run-1798611458854. Synthetic Windows Chrome 159, Node 26.15.1, npm 11.11.0. Keep D38 and the current component structure.

## What actually runs

Revisited the [Phase 7.5 inventory](performance/transformation-inventory.md) against the current code. Its stage counts predate completed consumers.

| Earlier stages | Current path and ownership |
|---|---|
| D026–050 | socketChannel parses the envelope once. socketSession checks selected Board and Sensor for live samples. Connectivity merges the Board snapshot, expires by receipt ts and maintains command eligibility separately from insertion. Alerts bypass selection, match Board/property/type/direction and update the session queue and expiring Grid highlight. The UI uses the event time and converts display values once. No local threshold engine. |
| D059–084 | liveSamples emits unique recognized propNames. The store compacts supported fields once per message, preserving UT64 and ts. LiveStream owns ordered originals, pending releases, clipped mean boundaries, projections and optical holds. Its 100 ms tick advances windows even during silence. Latest device details intentionally bypass averaging. A future jump is now rejected for those readings too. |
| D085–100 | chartHistory shares concurrent equivalent work and isolates each reader's metrics. useChartData owns one static working set. Units reproject existing rows. Narrow detail is scoped to owner and range. Stale generations and released leases cannot publish. Live backfill and the delayed live tail have separate timing. |
| D101–114 | FLW_MEAN and PRS_MEAN drive principal traces with independent statistics. TEMP uses weighted 30/90-slot bars in Grid/detail and a scalar List line. EC, PH and six NTU optical metrics use their own identifiers and display precision. List unites brush times only. ABS and T90 use categorical channel order. UV contributes only to ABS presentation. Each wavelength expires on its own source time. Hidden properties retain raw continuity without forcing all chart projections. |
| D115–120 | Abortable downloads hand off and revoke object URLs. Settings persist separately from telemetry. Vite selects variant, optical view and brand. General loads the renderer on demand when three valid axes arrive. |

The diagnostic snapshot API still exposes contributors to tests and benchmarks on demand. Session and store remain large (507 and 500 lines). Splitting tightly coupled timers, cancellation and queues would need a clearer ownership benefit. No runtime cycle found among direct relative TypeScript imports. No explicit production any escape found. Restored names for published live and historical times, removed a test-only alert callback list and consolidated Sensor ID checks. The hierarchy now rejects fractional and unsafe IDs consistently.

## Performance

| Measurement | Before | After |
|---|---:|---:|
| Median clipping time, eleven 4000-point traces to 100 each | 0.12944 ms | 0.00301 ms |
| Same to 2000 each | 0.07467 ms | 0.01594 ms |
| Full-window identity path | 0.00043 ms | 0.00026 ms |
| NTU Grid, six seconds at 64/s, p95 frame interval | 16.8 ms | 33.4 ms first run, 16.8 ms on both controls |
| ABS Grid, same workload | 16.8 ms | 16.8 ms |
| Synchronous 1800 s replay median | 10.53 ms | 12.97 ms |

Range lookup shares a binary search with cursor selection and refinement. Inclusive edges, ties, missing data and the original points are preserved. The timing isolates slicing. Actual dense List brushing took 52.7 ms p95 including two frame waits and 385 path changes over 35 moves. No general frame or replay speedup established. Repeated NTU task times ranged from 450 to 859 ms. Disabling React and path observers measured 545 ms, inside that variation. Three-axis Grid reached 16.9 ms p95 at 64/s with a 150 ms long task during warmup.

The old Grid sender reset its clock and paused around 450 ms plus measurement overhead between blocks. Its standard ACC fixture only populates X. Keep that historical comparison and run bench:model separately. Continuous Grid now schedules from one epoch, responds to polls and reports visibility and sender lag. Two 30 s blocks delivered 3840 messages with 16.9/16.8 ms p95, no errors or long tasks, no hidden transitions, and at most 18 ms sender lag. Frozen 32-frame isolation measured 9–10 ms paint with full styles and 9 ms without shadows, filters and gradient fills. Hiding TEMP removed most paint in that control. There were no React commits in the frozen diagnostic. Grid plot code has no forced per-frame layout reads.

Four accelerated 30-minute turnovers at 64/s held 53.6/54.9/54.8/54.9 MB after GC and reset to 19.3 MB with empty counters. These measurements do not reproduce or explain the sustained slowdown in [M30](performance/m30.md). Retain target CPU/GPU, GC and foreground/background tracing as a release check.

## Build and usability

Tracked physical lines in src only, including comments and blanks, counted with git grep. TS 5385 → 5410, TSX 7589 → 7586, CSS 3636 → 3646. **16610 → 16642 (+32)** for shared range logic, guards and layout. No new runtime packages. All 23 direct pins are stable-version strings matching installed and locked versions. npm ls --offline --all passed. Offline outdated comparison returned ENOTCACHED. Current registry freshness remains unverified. Nine resource/public assets were byte-distinct. Both fonts and all six runtime dependencies have active consumers. No justified package or asset removals.

Default entry JS in kB, NTU 456.61 → 456.55 (gzip 147.85 → 147.89), ABS 463.87 → 463.84 (150.30 → 150.36). The lazy Three.js renderer stays 626.20 (156.11). CSS increased by about 0.22 kB. Four combinations passed logo, optical implementation, model, lazy loading and development marker checks.

Long Board and Place names reproduced navigation loss at 1024×576. Truncation now preserves the full text on hover. Alarm sets closes before DOM removal to restore focus. The original failure captures are retained. Empty and 250-Station hierarchies, translated-length threshold text, keyboard cancellation, theme switches, zoom, sparse data, negative and zero measurements and guarded workflows use intercepted fixtures. Actual Windows scaling and original-runtime parity still need [owner comparison](owner-comparison.md).

## Remaining risks

- Cold startup and long-running shared-host performance. Large List redraws, raw-vector allocation, broad session notifications and synchronous replay still merit profiling with deployed data.
- Initial session acquisition can fail independently of sensor types. Reload after checking service availability. Do not automatically renew or repeat writes pending server guidance. Socket generations cannot identify delayed same-ID messages on an unchanged connection.
- Recording, label, marker, Place and alarm operations can partially commit. Reconcile with authoritative state after ambiguous responses. Command eligibility and cancellation cannot retract accepted physical actions. Keep all [manual checks](manual-verification.md).
