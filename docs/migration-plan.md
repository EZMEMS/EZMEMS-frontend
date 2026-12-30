# Migration plan

The plan records migration history. For ordinary maintenance use [AGENTS](../AGENTS.md) and [owner handover](owner-handover.md). The first audit was offline documentation only on destination main. Later implementation required a separate assignment.

## Operating commands

These apply only on explicit request. Phase 19 ends autonomous development. Never infer a new assignment from the historical backlog.

- **Migration status** inspects progress and working state without implementation.
- **Resume migration** follows persistent progress to the next authorized task.
- **Checkpoint and pause** records incomplete work and validation, commits where appropriate and stops safely.
- **Continuous migration** validates and checkpoints each eligible unit.
- **Weekend migration** uses a development branch, avoids unattended live APIs, checkpoints frequently and defers ambiguous, externally gated and hardware work. Respect stop times where possible. Never promise unattended persistence or merge to main.
- **Sync reference** checks branch and HEAD, compares the reviewed and current commits with read-only Git and updates the baseline only after documenting affected work.
- **Review migration** compares implementation to the reference and reports omissions, regressions and unresolved differences.

> Through Phase 19, see [release readiness](release-readiness.md) and [outstanding evidence](deferred-validation.md). M26–27 follow D68–71. M29 follows D72. M28–32 have external validation gates. Earlier estimates and reassessments below are historical.

> Phase 11 covers D58–D64, M21 and M22. See [progress](migration-progress.md) and the [deferred validation register](deferred-validation.md). Phase 12 covers M23–M25 under D65–D67. See the checkpoint log for validation.

> Phase 10 implements [M19 NTU](architecture/m19.md) and [M20 spectrum](architecture/m20.md) under D56–D57. See the [integrated review](architecture/phase10-review.md) and [reassessment](#reassessment-after-m20).
>
> Phase 9 validated [M17 combined List](architecture/m17.md) under D53–D55. See [overnight evidence and List performance](performance/m17.md).
>
> Phase 8 implements [M18 SingleView](architecture/m18.md). See [validation and soak commands](performance/m18.md).
>
> Phase 7.13 applies the [approved presentation rules](architecture/presentation.md) after A6. Follow the [reconstruction sequence](architecture/reconstruction-plan.md) before resuming later migration milestones. See the [checkpoint](migration-progress.md) for validation and open decisions.

## Estimate and sequence

High complexity. The [inventory](source-inventory.md) contains 53,720 non-demo-service lines including 18,204 telemetry and 10,169 device management lines. Most uncertainty comes from concurrent streams, chart fidelity, hardware semantics and incomplete features. Estimate for one experienced frontend engineer including tests and integration, in person-days.

| Work | Tasks | Range |
|---|---|---:|
| Foundation and services | M01–M07 | 10–15 |
| Telemetry and connectivity | M08–M13 | 14–22 |
| Visualization | M14–M20 | 20–32 |
| Details and management | M21–M27 | 20–33 |
| Parity, performance and release | M28–M32 | 11–18 |
| Total | 32 tasks | 75–120 |

Approximately 15–24 full-time engineering weeks excluding external waiting, new features, new hardware integrations, real login and extensive revival of dormant modules. Assumes representative sanitized data and approved visual references become available. Re-estimate after M13 and M20.

## Additional acceptance gates • 2026-12-23

The following extend the existing 32 tasks. Complete them alongside the task rows. Keep unresolved decisions visible in [questions](pending-questions.md). Extend the foundation tests according to the [fresh coverage plan](testing-strategy.md#required-property-and-clock-regressions).

| Tasks | Additional acceptance |
|---|---|
| M01–M03, M08 | Select one variant feature module at build time, retain shared transport and application core, verify ordered definitions for NTU and ABS. Document remaining runtime checks by actual data, user or hardware dependency |
| M05–M07 | Include fixtures with independent clocks and physical source identities. Document wire units, precision and representation before conversions. Preserve both fields and missingness, test property-only requests and isolate compatibility payloads |
| M08–M11 | Apply the [PSID dispositions](telemetry-audit.md). No schema mappings or numeric telemetry selectors. Test live and historical property isolation, malformed names, conflicting envelopes, order, retention, gap limits, averaging and duplicate behavior under clock skew |
| M12, M21 | Compare connectivity and displayed times per consumer. No UT64 overwrite, clock fallback or unverified latency. Characterize sensor changes, controllers and mask differences |
| M13–M20 | Drive settings, chart families and layouts from selected capabilities. Test device-axis coordinates, cross-property joins, asynchronous spectra, tooltip precision and retained receipt times. Characterize NTU offset click before changing it |
| M22–M25 | Verify offset and priming requests by property, exports and time ranges, marker snapping and ISO recording dates. Compare blobs without inventing server columns |
| M26–M29 | Review legacy schema UI and diagnostics, verify alert serializer parity and no PSID in threshold models. Compare production module graphs and retain runtime controller differences |
| M30–M32 | Audit all PSID exceptions against the register, clock provenance against verified examples and completed simplifications against [the debt register](source-inventory.md#technical-debt-register). Require equivalent behavior and measured evidence for performance claims |

## Backlog

See [progress](migration-progress.md) for completion and partial scope. Dependencies are minimum prerequisites. Use fresh tests, type checks, reference comparisons and checkpoints. Defer only affected [decisions](pending-questions.md). No task authorizes automatic external changes.

| ID | Depends on | Work and acceptance |
|---|---|---|
| M01 | — | Verify latest compatible stable toolchain and Active LTS on Windows. Record versions, peer constraints and npm lock strategy. Confirm destination history before integration |
| M02 | M01 | Scaffold strict React TS/Vite. Verify npm build, type check, lint, formatting and fresh foundation tests |
| M03 | M02 | Map build profiles and public values. Both production builds and local profiles select correct variant, addresses and services without secrets |
| M04 | M03 | Port root, HashRouter, header, theme, global styles and logos. Four variant/brand pairs navigate identically with dark/light persistence. Record Q06 |
| M05 | M02 | Establish mock network boundaries for unit and browser coverage. No live traffic or hardware actions |
| M06 | M03, M05 | Port general transport, history query, blob helpers and download state. Verify envelopes, encoding, filenames, HTTP failures and Q09 |
| M07 | M04, M06 | Port allow-all auth, UserContext shell and session. Mock UUID, placeholder semantics, sensor type bootstrap and absence of login verified |
| M08 | M03, M05 | Type channel, graph, tab and unit registries. Verify both variants, legends, static lists, inverse mapping and all 15 dictionary keys |
| M09 | M08 | Port raw formatting, history, gaps and conversions. Golden rows match scalar, statistic, spectrum and ACC cases |
| M10 | M09 | Implement [parameter averaging](architecture.md#parameter-specific-averaging), sparse localStorage overrides, retention and reducer. No hot-path storage calls, clock averaging or cross-stream mixing. Verify board resets and malformed preference fallback |
| M11 | M07, M10 | Fix [socket lifecycle](architecture.md#socket-recovery-and-device-access). Restore both listeners, poll and current subscription after disconnect. Prevent stale callbacks, duplicate timers and replayed commands |
| M12 | M11 | Port hierarchy and connectivity. Keep unreachable boards selectable for history without boardInfo. Hide device controls and cancel pending actions on loss of connectivity |
| M13 | M08, M07 | Port settings, local storage and static/live defaults. Restore prior preferences across builds and verify scaling visibility |
| M14 | M12, M13 | Port TelemetryLayout, tabs, filters and useChartData. Verify dates, cache reuse, cancellation, placeholders and live return and offline history access without a socket |
| M15 | M14 | Port grid and temperature tile. Match order, values, units, time buckets, alerts and tab transitions |
| M16 | M15 | Port compact view. Verify both tile orders, missing data, spectrum placements and sizing |
| M17 | M14 | Port list and legend. Compare multi-axis joins, latest values, scaling, saved legend filtering and zoom |
| M18 | M14 | Port SingleView and reusable chart interactions. Verify brushes, tooltips, domains, time ticks and reload behavior |
| M19 | M18 | Port NTU groups. Verify all six mappings, labels, units, grouped traces and ABS exclusion |
| M20 | M15, M16, M18 | Port spectrum tiles and views. Verify ABS/T90, UV gaps, channel changes, static ruler, normalization and NTU exclusion. Leave spectrum offset work open pending upstream sync |
| M21 | M15 | Port GeneralView and 3D details. Verify status, firmware, connectivity modal, model orientation and disposal |
| M22 | M19, M20, M21 | Port supported offsets, identify and priming for reachable devices. Enforce build and reachability at dispatch and timer completion. ABS contains no NTU-only commands. Defer spectrum offsets under Q04 without blocking other work |
| M23 | M14, M13 | Port telemetry exports and preserve backup settings only (D65). Verify file naming, status and permission handling with simulated files |
| M24 | M14 | Port labels and recording associations. Validate mocked edits, confirmations, sublabel limits and recording preservation (D66) |
| M25 | M24, M18 | Port recording and marker workflows. Verify range add, start/stop, edit, ZIP, drag/reposition, delete and refresh with mocks |
| M26 | M12 | Port device management reducer, tree and details. Verify drag, unassign, search, node forms, cancellation and reload. Hide unreachable device controls while retaining historical access. Record monitor disposition |
| M27 | M04, M12 | Apply D70 exclusions, retire obsolete paths, use canonical hash navigation and verify unbranded links on both brands |
| M28 | M16, M17, M19, M20, M21 | Compare chart screenshots across brand, theme and variant matrix. Document viewport and resolve or track diffs |
| M29 | M12, M15 | Port alerts, sets, highlights and notifications. Verify mock thresholds, copy, snooze, update and expiry |
| M30 | M22, M23, M25, M26, M27, M28, M29 | Extend fresh coverage and run mocked E2E, controller matrix and remaining visual checks. Report unresolved cases and prepare separate manual checklist |
| M31 | M03, M07 | Package Docker/Nginx. Both builds serve root, hashes, assets and HTTP/WS proxies against stubs |
| M32 | M30, M31 | Review parity and release readiness. Profile replay and memory, fix only proven bottlenecks, retest production bundles, report gaps and manual hardware status |

## Reassessment after M20

Twelve milestone IDs remain, M21–M32. Carry the partial M06 export and cancellation checks into M23. Keep Q04 deferred pending verified spectrum offset requirements.

On 2026-12-29 the validated M17, M19 and M20 commits landed at 12:29, 12:42 and 12:57 local time. The two optical increments took about 29 elapsed minutes together using an existing chart foundation. This single session includes tool and review time and excludes the prior M17 implementation. It gives little evidence about complex editing, commands or release work.

Allow roughly **12–20 focused Codex checkpoints, 6–15 active hours** for remaining implementation and local mocked checks, assuming 30–45 minutes per checkpoint and reuse of the existing infrastructure. Low confidence. Re-estimate after M21 and the first command or mutation workflow. The earlier independent engineer estimate for these rows totals 31–51 person-days. Neither estimate includes owner turnaround, upstream dependencies, original captures, live integration or hardware waits.

1. M21 next. Verify GeneralView, connectivity and model orientation and disposal. Then M22 needs controller eligibility and offset decisions. M23 needs Q09 export semantics.
2. M24–M27 depend on mocked mutation contracts, recording and marker behavior, device hierarchy and route disposition. Resolve destructive operation expectations separately.
3. M28 needs matched reference captures. M29 needs alert contracts. M30–M32 integrate the matrix, package Docker/Nginx and check release readiness. Schedule grid diagnosis independently.

## Reassessment after M13

Measured scope runs through M13 with 107 tests per product and 12 Chrome executions per build matrix. M06 export and cancellation acceptance remains partial. No reliable person-hour velocity or original runtime comparison exists. The inventory counts 18,204 telemetry and 10,169 management source lines before migration. Remaining tasks have more interaction and visual risk than the completed shell.

Estimate for one experienced engineer including validation, excluding waiting for hardware, decisions or captures. **53–86 person-days** across 19 remaining tasks, about 11–17 full-time weeks. Revisit after M20.

| Recommended order | Person-days | Main evidence needed |
|---|---:|---|
| M14 alone | 4–6 | Mock history, range boundaries, cancellation, board switching and offline return. Confirm query clock under Q13 |
| M15 + M16 | 4–6 | Share tile fixtures and compare grid and compact screenshots |
| M18 then M17 | 8–13 | Verify independent timestamps, visible zoom readings, grouped scales and per-variant legend persistence. Keep List scalar-only under D54 |
| M19 then M20 | 6–10 | Separate product checkpoints for grouped NTU traces and asynchronous spectra, UV, normalization and ruler. Q01, Q04, Q11 and Q13 |
| M21–M27 | 20–33 | Controller semantics, 3D, command safety, exports, recording mutations, hierarchy editing and direct routes |
| M28–M32 | 11–18 | Visual matrix, alerts, replay profiling, proxy packaging and release verification |

Proceed autonomously with source-backed UI, pure transformations, intercepted API tests, simulated failures and local packaging. Reserve owner decisions for the questions above, controller and command eligibility (Q05/Q15), legacy routes (Q06/Q07), destructive workflows (Q08), backup and export behavior (Q09), and server restart semantics (Q14). Keep live mutations and hardware separate. Original screenshots under Q10 are needed for M12–M13 comparison and M14–M29 visible screens, especially chart interactions, 3D, editors and alerts. Highest risks are synchronization across streams and query generations, visual accuracy, physical command safety and destructive workflow semantics.
