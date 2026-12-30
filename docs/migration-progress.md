# Migration checkpoint

## Phase 19 • final autonomous checkpoint • phase19

Autonomous migration and engineering are concluded. M01–32 have been addressed. Start with the [owner handover](owner-handover.md) for application use, comparison, manual acceptance and merge review. [Release readiness](release-readiness.md) records failures, retries, measurements and external gates. No automatic continuation. Main remains at the owner's Phase 18 merge 3a7c8d2.

Final application f3fb41b. Strict TypeScript, ESLint, formatting, 271 tests per variant, four builds and asset isolation passed. After the full 18/18 Chrome runs per default variant, the final denial guard passed targeted Chrome checks on all four combinations (5/5 default and 3/3 Renolit per variant). Cold install, launch profiles, accelerated cleanup, short Grid, List and 3D checks and Git whitespace passed. Evidence in review/phase19/run-1798625298008. No release, deployment, extended soak or live services. Owner-only mutations, hardware verification, matched original comparison, site performance, Docker and rollback remain unexecuted. B01 and intermittent Grid slowdown remain open.

## Phase 19 • terminal denial checkpoint

The c1a3c55 clean build passed 18/18 Chrome workflows per default variant after correcting the five clock fixtures. Renolit passed 3/3 per variant. A separate regression test reproduced a live socket moving from denied to connecting on Sensor replacement. M11 now rotates only an open live connection and preserves terminal denial and existing retry ownership. NTU check passed all 271 tests. Next confirm the ABS and production reruns, publish the handover and stop.

## Phase 19 • acceptance checkpoint • phase19

After 88223a3, corrected wavelength holds during rewind, rejected malformed recording and marker metadata and isolated failure to load the lazy model. Added intercepted startup and missing renderer coverage. Strict types, ESLint, formatting and 270 tests per variant passed. Four accelerated retention cycles reset to empty counters. The first Chrome matrix exposed synthetic Board receipts from the host clock paired with a fixed 2024 browser date. Corrected the fixtures without relaxing assertions. Recheck affected workflows. Discarded a single-pass chart gap experiment after paired production List p95 of 50.0 vs 50.2 ms. No extended soak or external tests. Next finish production validation and owner documentation.

## Phase 19 • reliability checkpoint • phase19

Branch from 583dced, identical to merged main 3a7c8d2. M05–06, M11, M13, M22–26 and M29 follow-up. Added explicit retry for failed startup resources with a 15 s timeout, rejection of conflicting envelopes, storage failure feedback and recovery after missed polls. A receipt a full offline interval ahead of the PC cannot authorize commands. Reopen apparently open channels after a polling gap of at least the offline interval and two poll periods, preserving explicit denial. No renewal or write retries. Typecheck and 90 focused tests passed before the wake changes, then 74 recovery, state and command tests passed. Offline clean install of 208 packages succeeded. Next verify final builds, performance and handover. No live or hardware checks.

## Phase 18 • final checkpoint and pause • phase18

Review of merged main 55d1e42 completed. [Engineering evidence](phase18-review.md), [owner comparison](owner-comparison.md), [release gates](release-readiness.md) and [117 local captures](../review/phase18/run-1798611458854/index.html). Full npm check, 246/246 tests per variant, 17/17 default Chrome workflows per variant and 2/2 per Renolit build. All four builds and asset checks passed. ABS six periods, dense List, four retention windows, 3D, short Grid, CSS and observer controls passed. Initial lazy gallery verification stalled, stopped its process and checked all 117 image loads eagerly in Chrome. The sustained Grid finding is still open. Offline npm metadata was insufficient for registry currency. No release, multihour soak, original execution, live backend or hardware. Next owner comparison on port 9203 and phase18 PR review. Keep external qualification separate.

## Phase 18 • Grid and owner workflow checkpoint

Corrected benchmark gaps across reports and refreshed connectivity at polls. A one-minute Grid run reported zero errors and no long tasks. No reproduction of the long slowdown. Added explicit 3D and instrumentation controls. Both Chrome usability tests failed first on focus loss and offscreen navigation at 1024×576, then passed after fixes. Unified Sensor ID validation, fixed a numeric dictionary type error and passed 39 targeted tests plus types. Both comparison modes served on isolated 9203 with the intended modules and closed cleanly. Next complete the matrix, technical review and readiness update.

## Phase 18 • data checkpoint • phase18

Removed test-only alert forwarding and named the two store times. Clipping 11 × 4000 points to 100 per trace fell from 0.129 to 0.003 ms median. Three refinement tests exposed a reversed fixture. Corrected its direction, added order assertions and fixed a TypeScript literal error. All 37 focused tests and types passed. Shared the live future-time check with General and command readings so one bad frame cannot pin them. Session, state and command 54/54 passed. Next benchmark fidelity, usability, tooling and final matrix.

## Phase 18 • review checkpoint • phase18

Fetched origin/main 55d1e42 (PR 11). Verified ancestry and identical tree to 4f476d8. Branch created from merged main. Baselines and Grid isolation in review/phase18/run-1798611458854. Scoped coalesced history reads to each request, retaining shared row references. Chart history and refinement 15/15 passed. Offline dependency tree clean, offline outdated lookup lacked cache. Next simplify session and chart work, benchmark and verify edge cases. No live service or hardware.

## Phase 17 • M32 checkpoint and pause • phase17

After 3a542d6 the bounded Grid run sent 11520 messages, zero reported errors, two long tasks and variable pacing. No running benchmark left. See [results and prioritized owner actions](release-readiness.md). Phase14–17 pushed cumulatively, main remained c37860b. Client work and local validation complete within available evidence. M28–32 external gates remain open. Resume with isolated Docker acceptance, sanitized contract examples, matched captures, controller verification and target-host profiling. No release, live operations or deployment.

## Phase 17 • M32 local handover • phase17

7434687 and this checkpoint. Final strict checks and both 244-test suites passed. Chrome 17/17 NTU and 17/17 ABS. All four production builds and isolation checks passed on the final application code. Accelerated memory rerun reset all counters at 19.25 MB. Loopback fixture passed. See [release readiness](release-readiness.md), [manual acceptance](manual-verification.md) and [deployment](deployment.md). Release remains on hold for external evidence. Next bounded Grid sample after push, verify remote synchronization and pause.

## Phase 17 • M32 review in progress • phase17

M31 pushed dd963cd. Reviewed implemented scope, retirement, contracts and resource cleanup. Consolidated external checks, closed resolved questions and added a partial Alarm sets failure assertion. Strict types, ESLint, formatting and NTU/ABS 244/244 each passed. Next finish both intercepted Chrome suites, retention and release-readiness handover. No container, backend or hardware use.

## Phase 17 • M31 deployment prep • phase17

From phase16 809e544. Included the imported averaging dictionary in Docker and exposed approved timings. Nginx now revalidates entry/model, handles GLB MIME and streams uncached API responses. Profile tests 24/24 and all four production builds and asset checks passed. Chrome used the same client at M30. Port 9202 was occupied, NTU and ABS Vite HTML passed on 49203 and servers closed. Loopback POST, missing path and three simulated WebSocket upgrades passed. No Docker daemon or infrastructure changes. Packaged proxy checks need an isolated Docker host. See [deployment](deployment.md) and review/phase17/run-1798585167425. Next M32 reliability review and final matrix.

## Phase 16 • M30 checkpoint • phase16

769f7ef, f4e9666, 5b72503 and this checkpoint. Fixed revoked storage access during notifications, 7 focused tests and types passed. Kept cleanup separate. Four production builds passed. Chrome 12/12 default per variant plus both Renolit shell checks passed after cleanup. Three reconnects, both six-period sweeps, dense history, navigation and retention passed with intercepted traffic. See [measurements and rejected optimization](performance/m30.md). Persistent Grid cause unknown. psid occurs only at alert serialization. [Owner checks](manual-verification.md) pending. Next phase17 M31 repair missing dictionary in Docker context, verify packaging and prepare isolated proxy tests. No external actions.

## Phase 16 • M30 regression checkpoint • phase16

Full check initially stopped at session test formatting. ABS passed 240/243 with two missing Settings providers and a stale startup request mock after the root redirect. Fixed fixtures, asserted the per-session startup paths and updated benchmark config and marker interception. Focused 13 passed, then npm run check and ABS 243/243 each passed. Grid, List, processing and four accelerated turnovers ran with production fixtures. Logs in review/phase16/run-1798584284337. Next verify both optical period sweeps, reconnects, production combinations, dense interactions and manual gates. No live operations.

## Phase 15 • M28 checkpoint • 2026-12-30

3cf9210 and this checkpoint. Local [offline gallery](../review/phase15/desktop-1798583802569/index.html) contains 290 distinct synthetic views, NTU/default and ABS/Renolit, both themes, 1920×1080, 1366×768 and 1280×720. Verified index filtering and image decoding. Compared source JSX, 94px header scaling, Settings layout, tile styles and Thresholds against destination structure and representative screenshots. Restored optical label colors and disabled threshold contrast. Separated first ABS wavelength value from axis labels in detail and Grid. Initial index flagged Grid at all three sizes. Final index has zero automated bounds or spectrum flags. Strict types and affected lint/format passed. Alerts, General, optical and tile reruns passed.

Original-runtime and controller parity remain open. Request matched Grid/Compact, dense List and zoomed spectrum, 3D, Settings and command dialogs, marker and alarm overlays, Device Manager and label forms at identical zoom and measurements. No backend or hardware. Next phase16 M30 comprehensive validation.

## Phase 15 • M28 capture pass • 2026-12-30

From phase14 6baaf17. Fresh intercepted Chrome screenshots and geometry checks in review/phase15/desktop-1798583802569. NTU 15/17 first run. Scoped Settings controls to the dialog after M27 default navigation, and waited for singleton detail (23 °C) before checking conversion instead of sampling preview during refinement. Both and the updated alert fixture passed on retry. ABS/Renolit 17/17. Original runtime comparison pending. Next verify styling fixes, finish local index and push.

## Phase 14 • M29 • 2026-12-30

phase14 from main plus verified Phase 13. c3afd0d and this checkpoint implement D72, Board thresholds, Alarm sets, global notifications and Grid expiry. Updated a second profile expectation and narrowed the telemetry policy type after initial fixture failures. Strict types, changed lint/format and 64 focused tests passed. Intercepted Chrome passed alerts on NTU/default and ABS/Renolit plus ABS shell. Production builds passed with existing 3D warning. Local review/phase14/ntu-1798583664920 and abs-1798583695734. B05/B09 and dormant history remain unverified. No live or hardware. Next create phase15 and run M28.

## Overnight • Phase 14 M29 in progress • 2026-12-30

Both fetched main and ls-remote showed c37860b without Phase 13. Created phase14 there and fast-forwarded only phase14 to origin/phase13 0401dcc. Reference 074105bd unchanged. Added alert adapter, socket notifications and highlight timing. Next editor, copy, popups and mocked checks. No live or hardware work.

## Phase 13 • 13.2 M27 and pause • 2026-12-29

M26 in d3419f2, M27 in this checkpoint on phase13. Reference 074105bd. Removed the geolocation placeholder, brand-dependent matching and empty routes. Old supported bookmarks redirect. Root, logo and retired paths open Telemetry. No exclusive packages to remove. D70–D71 dispositions in [architecture](architecture.md). Added the Docker root-name build argument and clarified deletion counts.

- Strict TypeScript, changed ESLint/Prettier and 48 focused foundation, profile, domain and session tests passed. The profile suite also ran at 13.1. No PSID or schema routing found. Production NTU/default and ABS/Renolit passed with the existing large renderer warning. Two intercepted Chrome workflows per build passed including direct entry, refresh, retired hashes, session, Device Manager, offline history and both themes. Corrected a PowerShell chaining syntax error before the final repeat with Root and Facility.
- Local screenshots under review/phase13/ in ntu-default-1798576421261, abs-renolit-1798576438595, routes-ntu-EZMEMS-1798576434243 and routes-abs-Renolit-1798576447039. Prior artifacts retained.
- Docker/Nginx reviewed statically. Runtime, proxy, full regression, benchmark and soak deferred. No live services or hardware. B01/B04/B08 and Phase 12 contracts still need evidence. Ready for owner review, no merge. Pause before M28 visual comparison with owner captures. M29 alerts and M30–M32 stabilization, packaging and release remain.

## Phase 13 • 13.1 M26 • 2026-12-29

phase13 from synchronized c37860b containing 7c1084c. Read-only rewrite-reference 074105bd unchanged. Implemented Device Manager, shared directory reads and guarded verified writes, configurable root and separate unassigned section. D68–D71 supersede prior scope. No Station delete, monitor or cloud Accounts. B04/B08 remain deployment checks.

- Local Node 26.15.1. Fixed initial dialog union narrowing and optional timestamp types. Corrected test expectations for nested unassignment order and scoped an ambiguous All selector. Strict TypeScript, changed ESLint/Prettier, 66 focused tests, NTU production and two intercepted Chrome workflows passed. Existing renderer chunk warning. Captures under review/phase13/ntu-default-1798576151271 and hierarchy-1798576146286.
- No live backend, hardware, exhaustive visuals or soak. ABS and branding follow in integration. Next M27.

## Phase 12 • 12.3 checkpoint and pause

M23 and remaining M06 download scope shipped on phase12 in 6490397 and 27e0f48. M24 in 458ecc9 and e86584e. M25 in e9a0223, dff5309, 2d2de75, 93e029c and this integration checkpoint. Corrected metadata validation, kept historical sublabel association in edit, and used .gz when only gzip compression is known. D65–D67 stand. No backup jobs or unrequested backend work.

- TypeScript initially flagged the all-missing path after the sparse fix. Explicit undefined resolved it. TypeScript, changed-source ESLint and Prettier passed. 24 focused Vitest tests passed across transport, metadata, List and Single.
- Default-brand production NTU and ABS builds passed with the existing chunk size warning. Intercepted Chrome passed all five Phase 12 scenarios on each build. Export, labels, recordings and marker captures are local under review/phase12/ntu-1798564396128/ and review/phase12/abs-1798564556431/. Earlier artifacts retained.
- No live calls, hardware, soak, unrelated benchmarks or exhaustive visual regression. See [backend evidence](known-issues.md) and [stabilization checks](deferred-validation.md). Review the mixed-device interval and deletion assumptions before deployment. Elapsed time uses days for long intervals. Confirmation, palette and device tree controls require visual comparison with owner screenshots.
- Ready for owner review on phase12. No merge. Pause before M26 device management, pending a new assignment.

## Phase 12.3 • sparse and live checks

After 2d2de75 the first sparse Chrome test snapped to a null reading. Now resolve the nearest finite visible trace, preserving earlier ties and independent List clocks. Intercepted NTU retry passed delayed device response, live period changes, historical return and cancelled sparse drag. Updated elapsed recording clocks and button spacing. Next final integration checks, limitations and push.

## Phase 12.3 • M25 markers

dff5309 pushed. Added marker panel and separate time-domain overlays in List and SingleChart (including turbidity). Owner marker label is the marker name and color on the verified API. TypeScript, scoped lint, three metadata tests and mocked NTU Chrome CRUD, drag, unit conversion, resize, brush zoom and List projection passed. Updated earlier route mocks for getMarkers, not replayed to protect existing artifacts. Next device-switch and sparse/live checks and both variants.

## Phase 12.3 • M25 recordings

After e9a0223, added provider keyed by device, catalog on demand, start/stop, history creation, edit, association and removal dialogs, filters, device intervals, history viewing and ZIP. Three metadata tests passed. TypeScript and component lint passed. Initial Chrome selector timed out, fixed to use accessible combobox role. Intercepted NTU recording workflow passed including double submission, reload, partial stop, ZIP, edit, deletion and historical add. Next marker management and chart overlays. Confirm optional sub_label_id support on start/add and delete board scope with backend later.

## Phase 12.3 • M25 in progress

12.2 pushed e86584e. Device interval helpers use explicit board bounds where present, fall back to recording bounds when absent, and treat null stop as active. Verify mixed server shapes in stabilization. Next integrate Recording panel, historical ranges, ZIP and marker overlays.

## Phase 12.2 • M24

After 458ecc9, implemented Label Management route, recording and sublabel usage, duplicate checks, confirmations, parent and child changes and failure reconciliation. Owner corrected sublabel rename body to {label_id, name}. No recording mutation on label removal. Initial unit file outside discovery moved to tests/unit. Initial Chrome retry exposed a stale draft after refresh, fixed by keying on returned label. TypeScript, scoped lint, 2 unit tests, NTU build and mocked labels Chrome retry passed. Server count limits and referential behavior unverified. M25 next.

## Phase 12.2 • M24 in progress

12.1 pushed as 27e0f48. Added authenticated catalog, label diffs and write reconciliation. Child rename uses owner-confirmed updateLabel with child ID and name pending payload verification. No count cap found. Next validate services and integrate label route and associations.

## Phase 12.1 • M23 and M06 downloads

After 6490397, integrated cancel during authorization and streaming, explicit retry, progress, completion and keyed device disposal. Fixed initial selector type and lint on test mock. Nine transport tests, TypeScript, focused lint, NTU build and intercepted Chrome export passed. ABS integration pending. No backup or live calls. Next M24.


## Phase 12 • 12.1 in progress

phase12 from f6e9d14, verified Phase 11 ancestry, reference 074105bd. D65–67 recorded. M06/M23 shared binary transport implemented, 7 transport tests passed. Initial typecheck found an obsolete hook selector, removed. Recheck with UI cancellation and Chrome next. No live or hardware operations. All new review output goes in fresh paths below review/phase12.


## Phase 11 • Integration checkpoint and pause

2026-12-29, phase11 from d7a1faf, reference rewrite-reference 074105bd. 11.1 89e03f7, M21 193fd1e, M22 7578a65. Reuse loaded finer data for nested covered zooms and accept an empty or sparse exact response without looping. Corrected a readonly test fixture after type checking. Four zoom tests pass. Final strict TypeScript, ESLint, formatting, default NTU and ABS production builds, command and model Chrome checks passed. See individual checks below. No full matrix, live, hardware or merge. See [deferred validation](deferred-validation.md) and Q31 before field use.

Local screenshots in review/phase11. Existing intercepted specs rewrote 37 ignored screenshots under m14–m20 and phase7-13. Ran eight isolated comparison workflows from d7a1faf. All 37 paths now match that regenerated set (19 already matched, 18 differing Phase 11 images saved under review/phase11/charts). Original ignored bytes cannot be verified. Logs unchanged. Automatic review blocked cleanup of the ignored .toolchain/phase10-views staging copy and ZIP, left in place.

Pause for owner review. Next recommended scope M23 exports and backup after Q09. No M23 work started.

## Phase 11.3 • M22

phase11 after 193fd1e. D63–64 implemented identification, scalar Apply and reset, priming, command guards and feedback. Reference 074105bd unchanged. Initial type checking caught UV unit indexing. After deadline handling changed, the cancellation test finished its immediate mock too soon in both variants. Corrected by holding the response until after cancellation. Passed TypeScript, lint, formatting, 17 mocked command tests per variant, production builds and intercepted Chrome commands and model workflows on both. ABS bundle checked for NTU-only step labels. Additional ABS tiles and offline history checks passed. No hardware or live endpoint operations. Q04, Q05, Q15 and Q31 remain. Next integration checkpoint only.

## Phase 11.2 • M21

phase11 after 89e03f7, same reference. GeneralView, diagnostics and lazy model implemented under D62. npm registry denial resolved with scoped install. Corrected sensor dictionary typing and decorative SVG role after initial failures. TypeScript, lint, 20 session/hierarchy tests and both production Chrome model runs passed including tilt, navigation, removal and switching. Added reconnect check on ABS. Screenshots under review/phase11. Vite flags the 626 kB lazy renderer, defer optimization. No hardware or live calls. Next M22.

## Phase 11.1 • 2026-12-29

phase11 from verified d7a1faf, reference 074105bd. D58–61 applied to history, zoom, individual scaling and spectrum. Initial types and tests caught ACC indexing, fixture clock/order and brush callback omissions. Corrected and passed TypeScript, lint, 32 focused tests, NTU and ABS production builds and 6 intercepted Chrome workflows. No live or hardware checks. See [deferred work](deferred-validation.md). Next M21.

## Phase 10 • Integrated checkpoint and pause

2026-12-29. M17 validated and published on phase9 at 9872b31. Phase10 starts there and includes M19 e028e3f and M20 b9797c0. [Integrated review](architecture/phase10-review.md) covers the cumulative Phase 8–10 changes, confirmed fixes, open questions and measurement limits. TypeScript, lint, formatting, 203/203 tests per variant, all four production builds and 18/18 planned Chrome workflows passed. See [List and overnight evidence](performance/m17.md) and [optical benchmarks](performance/phase10.md). Original visual comparisons, hardware and live backend checks remain outstanding. No new soak or merge. Both local logs remain ignored.

Pause on phase10. Recommended next assignment after review is M21 only, starting with GeneralView, status and connectivity evidence and 3D lifecycle requirements. See [remaining work](migration-plan.md#reassessment-after-m20). No M21 work started.

## Phase 10 • M20

2026-12-29. M19 published as e028e3f after explicit owner reconfirmation resolved the initial automatic review rejection. [M20](architecture/m20.md) implemented under D57. ABS and T90 spectrum and channel plots, grid and compact snapshots, independent optical expiry and historical selection. No offsets or assumed T90 UV mapping. Q01 beyond M17, Q04, Q10, Q13 and Q30 remain open.

Focused spectrum and telemetry tests passed 27/27. Fixed strict indexed-access checks on test fixtures. ABS optical and tile workflows passed including partial cycles, expiry, selected time, offline return and reconnect. Screenshot review identified crowded time labels and a selected point obscured by the card. Reduced tick count on the narrower plot, increased axis space and moved the selected card opposite the ruler. TypeScript, lint, formatting and both affected Chrome workflows passed on repeat. [M20 performance](performance/phase10.md) covers six periods and four navigation cycles. Five local captures in review/m20. Next finalize the integrated matrix record, combined review and remaining estimate.

## Phase 10 • M19

Created phase10 from validated phase9 9872b31. [M19 NTU charts](architecture/m19.md) implemented. Initial Chrome optical and tiles workflows exposed missing optical window publication. Included visible dedicated tabs and both passed on rerun. Adjusted hover positioning on short panels after screenshot inspection. TypeScript, lint, formatting, 28 focused tests and optical plus SingleView Chrome passed across the checkpoint. NTU captures in review/m19. [Six-period measurements](performance/phase10.md) informed geometry reuse. No backend, hardware or new soak. Next M20 and integrated matrix.

## Phase 9 • M17 validated

2026-12-29. Resumed 17c7c1d. Both owner soaks finished. D55 and [results](performance/m17.md) supersede the pauses below. Grid recovery confirmed, cause unverified, later investigation required. Logs preserved. No new soak, hardware or live backend. No merge.

TypeScript, lint and formatting passed. 196/196 tests per variant. Chrome List, Single and telemetry workflows passed 3/3 per production variant. Initial NTU List failed when Escape normalized a datetime string and replaced an unchanged date object, discarding zoom. Clear the cancelled input and compare epochs on blur. Added millisecond precision for fractional-second cursor times and a pointer brush regression. Static checks and both List workflows passed again. Six ignored review/m17 captures, including light live and legend and dark zoom. Inspected representative views. Short List benchmarks passed both variants. Dense brush latency remains a risk. Next create phase10 directly here and implement M19 then M20.

## Phase 9 • M17 owner approvals and pause

2026-12-29, phase9 after 919c4a7. The owner approved Q29 in full and Q01 for M17. [D53 and D54](decisions.md#phase-9--m17) settle the previously provisional List behavior. Legend changes persist per variant. TEMP is a line. Hover uses the latest actual observation at or before the selected time and shows its original timestamp. Zoom confines readings to visible observations. Legend edits clear the zoom and each axis group uses finite visible extrema. Both composite requests retain ABS, T90 and UV while List presents only scalar measurements.

Documentation only. Q28 and non-List Q01 remain open. The chart soak is still running. Preserve dist, both logs and all running processes. No builds, installations, benchmarks, browser tests or intensive validation. [M17 validation](architecture/m17.md#validation-after-the-soak) remains paused until the owner confirms completion.

## Phase 9 • M17 validation preparation and pause

2026-12-29, phase9 after source checkpoint 0a8ebdb. **M17 implementation checkpoint, validation pending.** Prepared unit, component, session, history and intercepted Chrome coverage and a short List workload. [Post-soak steps and review points](architecture/m17.md#validation-after-the-soak). Matched the custom selector color to its axis. Q01 and Q29 were pending at this checkpoint and subsequently approved for M17. No change to M18 Q28.

- Node 26.15.1 lightweight direct assertions passed for NTU and ABS. Checked scalar routing, persistence filtering, both clocks, real zero, missing readings, sparse partial windows, nearest time, identity, grouped extrema and saving one range. The initial in-memory Node loader lacked a JSON import attribute. Fixed that check harness and reran successfully. Targeted TypeScript syntax parsing, benchmark script syntax checks, formatting and diff checks passed. No type correctness or browser result inferred.
- Owner confirmation of M18 soak completion is still pending. Left dist, both logs and running processes alone. No builds, installations, full typecheck, lint, Vitest, browser tests, screenshots, benchmark runs or new soaks. No hardware or live backend work. Resume validation only after confirmation. No merge.

## Phase 9 • M17 source checkpoint

2026-12-29. Created phase9 directly from verified phase8 ee0195f. No merges. [Combined List](architecture/m17.md) implemented for review under D52. Includes per-stream timing, demand filtering, legend, readings, scale controls and static selection. Q01 and Q29 were provisional at this checkpoint. M18 choices unchanged. No M19 or M20.

Focused direct Node assertions passed on sparse, zero and temporal behavior and both registries. Targeted formatting corrected an EOF whitespace warning. Diff check clean. Prepare regressions next. Owner reports the four-hour M18 soak running. Preserve dist and logs. Defer builds, installations, browser work, benchmarks and heavy validation until explicit completion confirmation. No hardware or live backend.

## Phase 8 • M18 validation and pause

2026-12-28, phase8 after f118497. **M18 implemented and tested** for the five basic tabs. See [D51 and reference differences](architecture/m18.md), [measurements and separate soak commands](performance/m18.md) and Q28. No M17, M19 or M20 work. No merge of phase8.

- Node 26.15.1 NTU `npm.cmd run check` passed TypeScript, lint, Prettier and 188/188 tests. ABS Vitest 188/188 with two workers and 60000 ms test timeout. NTU `npm.cmd run test:e2e` and ABS production build plus Playwright passed 6/6 each in Chrome 159.0.8154.113 with one worker and 120000 ms test timeout. Both used default branding. Reused A6 evidence for unchanged branding. Final SingleView coverage includes averaging replay, gated recovery, board changes under zoom, offline history, empty and missing responses, manual bounds and clipping, static unit changes without refetch, pointer and keyboard selection, instant and partial windows and date-picker reload.
- Eight ignored captures in review/m18. Each product has pressure-live and temperature-hover-dark at 1920×1080 plus pressure-zoom-dark and offline-singleton at 1366×768. Visually inspected representative captures. Original runtime comparisons await Q10. Q17 Frq, Q25 populations, Q13 boundaries and conflicts and Q28 remain open.
- Matched short browser run, interactive benchmark and four accelerated Node retention turnovers passed. Both interactive bursts reached 17.1 ms p95 RAF spacing. Four 4000-point traces preserved temporal width, hover rewrote zero paths, static returns held 652 nodes and 232 listeners. Host variability, warmup delay and grid long task documented. No production qualification claim.
- Both extended soaks deferred and unexecuted. No live backend, reference execution or hardware tests. Next review Q28 and overnight results. M17 is a later assignment.

## Phase 8 • M18 review

2026-12-28. Clean destination, synchronized phase7-reconstruction ff12b36 and main 1ad8249. PR #6 already merged and pushed. Verified first parent 4347c7f is an ancestor of ff12b36, which is a parent of main with identical tree. Created phase8 from main. Reference rewrite-reference 074105b unchanged. Reviewed the active SingleView and recorded [D51](architecture/m18.md). Initial sandbox network and Git index operations failed, scoped retries succeeded. Implementation and validation pending. Soaks deferred, no hardware or backend.

M18 implementation checkpoint. Five SingleView tabs, moving display edge, static brush, reload and date preview, pressure and flow auxiliaries, gap paths, both cards, scale integration and full TEMP. Added unit and Chrome coverage. Node 26.15.1 typecheck and 58 focused tests passed. NTU default intercepted Chrome telemetry and tile workflows passed, followed by the new SingleView test. Replaced unsupported SVGRect.toJSON in the test and corrected its 84-slot assumption to 90 after verifying the gated recovery tail. Q28 records review choices. Next benchmark, ABS, wider verification and soak preparation. No soak or hardware.

## Phase 7.13 • Owner presentation decisions and pause

Verified clean phase7-reconstruction at d220935 against the destination remote. Completed [D49–D50](decisions.md) for both variants. See [TEMP weighting, Q19 thresholds, Q20 expiry and Q21 stabilization](architecture/presentation.md) and the [A6 controls and branch review](performance/phase7-13.md). Grid and full defaults are 30 and 90 slots respectively. No full-chart consumer was built.

- Node 26.15.1 TypeScript and ESLint passed. Formatted changed TypeScript and benchmark files. The first focused pass covered 87/87 tests across temperature, presentation, tiles, averaging, processing, state and sessions. After further configuration, signed geometry and backfill checks, 78/78 passed across presentation, tiles, state, sessions, replay, chart history and live chart data. The runs overlap. Both default-brand production builds and their intercepted Chrome tile workflows passed with two Vitest workers, one Chrome worker and 60000/120000 ms deadlines respectively. No failed assertions. Reused A6 evidence for unchanged branding and unrelated features.
- Eight local Chrome crops and a benchmark grid are in ignored review/phase7-13. Reviewed dense and sparse positioning and both themes. Matched final burst had 30 TEMP bars and 61 commits. The static 32-frame Paint passes dropped from 84/105 to 17/11 ms against the A6 rerun. Host variability and remaining frame delays limit conclusions.
- Recommended for development merge review. Confirm Q25 population metadata and historical overlap. Review provisional gap timings and visual results. Keep performance qualification separate. No live backend, hardware, reference changes, extended soak, M17–M20 or main merge. Pause after pushing this checkpoint.

## Phase 7.12 • A6 checkpoint and pause

Completed A6 on phase7-reconstruction following A5 at 5e5147a. See [D48](decisions.md) and the [reconstruction comparison and separate soak command](performance/a6-comparison.md). Removed obsolete history carry and placeholder transformations, consolidated unit steps and periods, eliminated per-mean queue slices and added cancellable preparation of subscribed projections. Tests retain the gap boundary checks and cover cancellation and publication of complete vectors.

- Node 26.15.1 TypeScript, ESLint and Prettier passed. Vitest passed 166/166 NTU and 166/166 ABS with two workers and a 60000 ms test timeout. All four production builds passed. Chrome 159.0.8154.113 passed 5/5 for each combination of NTU and ABS with default and Renolit branding, 20/20 total with one worker and a 120000 ms timeout.
- Integrated A1–A5 coverage included discovery, hierarchy, polling and recovery, Board and Sensor changes, delayed publication, history continuity, missing coverage, cache expiry and cancellation, period and mode transitions, averaging, units, hidden inputs, gap rendering, axes and independent optical expiry. Synthetic inputs, intercepted HTTP and mocked sockets only. Live backend and hardware tests excluded.
- Ran processing, history, matched replay, Chrome production and profiling controls, isolated bar paint, cache expiry and four accelerated memory turnovers. Identical projected outputs on matched replay. Standard replay p95 was 18.09 ms. Adjacent A4 and A6 burst frame spacing both measured 17.1 ms p95. Earlier A4 stalls did not reproduce consistently. Fourth-cycle Node heap was 72.56 MB. Browser recovery heap remained above A2. Dense paint, cumulative vector copies and synchronous work outside the replay slices remain costs.
- Ready for branch review. Before merge review the seven local review/a5 captures, Q19–Q21 and historical TEMP density. Confirm endpoint and aggregate assumptions when evidence is available. Target-host qualification and extended soak remain separate. M18 can use the shared primitives once authorized. No merge, soak or M17–M20 work. Pause here.

## Phase 7.12 • A5

Verified clean phase7-reconstruction at fbbedbe matching origin. Completed [A5](architecture/a5-presentation.md) including reusable coordinates, gap styling, scale stabilization, optical age and TEMP review. The sandbox Git ownership check on the reference required the documented process-only path exception. Verified rewrite-reference 074105b with read-only Git. No legacy execution.

Node 26.15.1 TypeScript, lint, formatting, 68/68 focused tests and the intercepted NTU Chrome tile workflow passed after correcting an unused test parameter. Reviewed the history capture and corrected overlapping labels. Recaptured review/a5 for 1920×1080 and 1366×768. Recorded the corrected controlled rendering experiment and provisional decisions in A5. No hardware or live backend. A6 follows independently.

## Phase 7.11 • A4 checkpoint and pause

On phase7-reconstruction after **4e03323** (A3). Completed [demand-driven computation and subscriptions](architecture/a4-demand.md) with [comparisons to Phase 7.7 and A2](performance/a4-comparison.md). See D46 for the implementation choices. The live channel still admits hidden inputs. Preserve group cuts and optical holds, project selected metrics, isolate per-metric settings and reuse stable chart geometry.

- Node 26.15.1 TypeScript, ESLint and Prettier passed. All 148 NTU tests passed with two workers and a 60000 ms test deadline. Focused Absorbance registry, tiles and chart data passed 24/24. Default NTU production Chrome passed 5/5 with one worker, intercepted HTTP and sockets and a 120000 ms deadline. No timeout configuration changes.
- During integration TypeScript caught an unknown spy receiver in the demand test. Narrowed it explicitly. Chrome initially passed 4/5 because switching between equivalent static tile views retried missing metrics. Restored shared query identity and retained the exact request assertions. The full rerun passed. The grid test compares cubic control coordinates across redraw strategies. Incremental snapshots match retained groups through clipping, late input and unit changes.
- Ran the Node 24.11.0 processing, four-turnover exposed-GC memory and short Chrome workloads locally. Demand reduces projection counts. Grid scripting improved in the measured burst. Worst-case synchronous rebuilds, full-vector copies, dense rendering costs and variable host load remain concerns. No target machine qualification or long soak.
- Ready for A5 review and authorization. Check gap styles, signed and constant ranges, optical persistence and Q20. Confirm historical endpoint inclusion and aggregate overlap support. No A5, A6, M17–M20, exhaustive brand matrix, live backend or hardware work. No merge to main.

## Phase 7.11 • A3

Verified clean phase7-reconstruction at 51192d2 matching origin. Implemented [historical reconciliation, cache ownership and measurements](architecture/a3-history.md) under D43–D45. Updated AGENTS risk-based validation. Preserved A2 live source safeguards and the original request fields. Changed Board history continuity including backfill, per-metric reuse, idle release and partial time geometry.

Node 26.15.1 TypeScript, lint, Prettier and 64/64 focused tests passed. Default NTU intercepted Chrome passed 2/2 including offline history and live return. The first tiles run expected a redundant sixth request. Updated the assertion to the exact five Board reads after confirming the pH subset cache hit. Node 24.11.0 historical measurements include 2501 rows per metric, shared reads and idle expiry. Shared brands and exhaustive validation deferred. No live backend, hardware or soak. A4 next on this branch. Endpoint inclusion, aggregate support, selection-to-socket gaps and Q20 remain open.

## Phase 7.10 • A2 checkpoint and pause

Remained on phase7-reconstruction from the verified clean 85712f1 checkpoint. **865eab9** defines the build policy and time queue. Completed [A2 retention and replay](architecture/a2-retention.md) and recorded the [Phase 7.7 comparison](performance/a2-comparison.md).

- D41 resolves Q27. Continuous PC time minus 3000 ms by default or freeze on device measurements. All six periods, independent deviceTime and receivedAt, queued early readings, quiet publication, inactive expiry, bounded raw inputs, compact shared messages, provisional means and independent 180 s wavelength slots. The existing live grid uses UT64 positions and reuses paths between data changes. Static chart geometry is unchanged.
- Kept A1 polling independent. Board selections and confirmed Sensor replacements invalidate older generations. Explicitly mismatched valid sensor IDs are rejected in live frames and live backfill. Unlabeled history remains unverified. Live history and raw queues are separate. A3 can use per-metric extents and missing prefixes, subject to Q13. A2 does not infer full coverage.
- Validation on local Node 26.15.1 included npm run check (TypeScript, ESLint, Prettier and NTU), the Absorbance suite, four production builds and intercepted Chrome tests across NTU/ABS and default/Renolit (5/5 each). The independent reference verifies values and exact contributor populations. A deterministic four-cycle 64/s turnover case exercises 460800 messages.
- During integration fixed strict optional property types, Vite config formatting and a stale Chrome pH fixture outside the delayed interval. One ABS run observed React's subscription state before the update (132/133). Kept immediate session assertions and awaited the React snapshot. The latest default NTU run passed 130/133 with three UI tests timing out after five seconds (foundation, settings and tiles). Both full suites then passed 133/133 each using two workers and a 60000 ms per-test timeout on the command line. No project timeout changes.
- Repeated the Node 24.11.0 processing, exposed-GC memory and short Chrome workloads. Four-turnover counts stabilized, per-mean contributor arrays were eliminated and quiet release was observed. Grid script, vector rebuilds, scheduled stream checks and synchronous replay remain performance concerns. No low-power target qualification. No multi-hour soak, hardware operations, live backend, reference execution, package changes, merge or new endpoint.
- Paused for authorization before A3. Resolve historical clock and inclusion rules, resolution and overlap semantics, Sensor attribution and cache lifetime. Confirm Q20 age clock and review forward-skew and conflict handling. Demand work, visualization policies and later features remain deferred. No A3–A6 or M17–M20 implementation.

## Phase 7.10 • A2 clock and queue foundations

Verified clean phase7-reconstruction at 85712f1 tracking origin. D41 resolves Q27 and D42 records A2 boundaries. Added build policy, pure window calculation and chronological queue. TypeScript and 26/26 targeted profile and window tests passed with local Node 26.15.1. Pre-change Node 24.11.0 processing and memory workloads reproduced the 7.7 logical counts. Runtime integration, both full suites, Chrome and comparisons remain for the next checkpoint. No hardware or live backend.

## 2026-12-27 • Phase 7.9 A1 checkpoint and pause

On phase7-reconstruction after **ca6ae7d** (A0). Completed the authorized A1 corrections to M11/M12. See [current behavior](architecture.md#a1-connectivity-and-station-tree), [build overrides](build-variants.md#destination-profiles) and [remaining names](design/naming-review.md#phase-79-status).

- Immediate [] on every connectivity open, one configurable 10 s interval, independent selected live subscription and 120 s default ts expiry. Full offline discovery, separate insertion, command revocation and history access. Removed the ID poll and seven-day discovery cutoff. No active destination getAllAccounts usage existed. Added Chrome request checks. No other operation retired.
- Validated assetHierarchy, canonical parentPlaceId, real root and exact getMyBoards membership. Invalid refresh preserves the last good display. Pending Q15/Q18, require validated membership for commands and keep snapshot-only stations viewable. No Place editor or writes added.
- Node 26.15.1. Initial NTU Chrome settings test rejected the newly required poll (4/5). Initial unit run matched both filter and status labels (119/120). Corrected these assertions. Final npm run check passed TypeScript, ESLint, Prettier and 120/120 NTU tests. APP_VARIANT=Absorbance passed 120/120. npm run test:e2e with one worker built NTU and ABS with default and Renolit branding. All four builds passed and Chrome passed 5/5 each, including recovery, tree, settings, tiles and offline historical requests. Intercepted HTTP and mocked sockets only. Whitespace and change scope reviewed.
- Hardware skipped. No live backend, reference execution, dependency changes or new profiling measurements. Updated only the browser benchmark hierarchy fixture for real root compatibility. No performance claims.
- Pause here. A2 can start with synthetic replay fixtures for all six periods when authorized. Q13/Q27 clock reset, anchor and query boundaries need confirmation. A3 requires backend coverage and resolution evidence. A4 depends on validated replay, demand and dependency cases. Q19 thresholds, Q20 age clock, Q21 contraction details, Q22 units and Q23/Q24 feature work remain deferred. No A2–A6 or M17–M20 implementation or merge.

## 2026-12-27 • Phase 7.9 A0

Verified clean phase7-architecture 460ece1 and branched phase7-reconstruction. Recorded D39–D40 under D38 and [owner decisions](architecture/requirements.md#decision-register-for-review). Checked documentation scope and whitespace. No runtime changes or hardware tests for A0. Next is A1 only. Clock anchoring, historical coverage evidence and gap thresholds remain open.

## 2026-12-27 • Phase 7.8 architecture review and pause

Created phase7-architecture from clean phase7-profiling 69d628f. Completed the design and documentation assignment. D38 records the owner's independent reconstruction principle. P04 remains under review. Start with [requirements](architecture/requirements.md), [alternatives](architecture/alternatives.md) and [recommended design](architecture/recommended-design.md). See also [ownership](architecture/data-ownership.md), [module boundaries](architecture/module-structure.md), [performance targets](architecture/performance-targets.md) and [checkpoint plan](architecture/reconstruction-plan.md).

- Proposed bounded local replay and demand-based presentation. Exact recalculation for opaque historical aggregates remains unresolved under Q13/Q25. Q18–Q24 retain their prior status. No Q26/Q27 text was found in the checkpoint. Obtain owner wording and review before implementing significant decisions.
- Documentation-only validation covers links, table structure, numerical examples, required artifacts, whitespace and change scope. Prior measurements reused. No performance gains claimed. No application tests, builds, profiling, dependency changes, live services or reference execution. Hardware skipped separately. No production changes, M17–M20 work or merge.
- Paused for owner review. A0–A6 are future proposals only. No implementation assignment has been granted.

## 2026-12-27 • Phase 7.7 runtime baseline and pause

Created phase7-profiling from clean phase7-design c786c7d. Completed A–H within [workload limits](performance/workload-definition.md). Added four npm commands and test-only Node and Chrome runners. See [runtime](performance/runtime-baseline.md), [retention](performance/memory-baseline.md) and [requirements gaps](performance/requirements-gaps.md). NTU/default only, synthetic optical inputs. No production code, dependency or contract changes.

- Four accelerated 30 min turnovers at 64/s reached stable logical counts. Long-window unit rebuild median 10.30 ms. Grid had more script and layout time than compact at the same burst rate. Confirmed partial history stretched across the entire EC plot, retained prior averaging output, hidden projections and a quiet pending tail. Q19, Q20, Q21 and Q25 remain relevant.
- CIM unavailable, recorded host via Node os. Corrected runner import resolution, console lint and a formatting check during edits. Node 24 npm run check passed types, lint and formatting but six Vitest worker starts timed out after 92 passes. Local Node 26.15.1 npm test passed all 116. npm consumed the attempted maxWorkers option, normal Vitest concurrency remained. npm run test:e2e production build passed, two Chrome tests passed and three exceeded 30 s under five workers. Console color warning only during startup.
- Serial rerun on the same production build passed all five Chrome tests with --workers=1 --timeout=120000. Individual tests took 7.5–20.1 s. No repository timeout changes. Documentation link and table checks passed. Git line ending normalization warning on this file.
- No extended soak, target i5, real backend, reference execution or hardware trials. Hardware skipped separately. No M17–M20, fixes, optimization or merge. Next work after authorization should verify target-host performance and resolve the documented correctness and policy gaps.

## 2026-12-24 • Phase 7.6 domain design and API audit, checkpoint and pause

Created phase7-design at clean phase7 fd51e2a (origin/phase7 locally matched, following 811c874 and M16 e985894). Read-only rewrite-reference 074105b unchanged. Completed the documentation assignment, sections 1–18. See D30–D37, [glossary and hierarchy](design/domain-glossary.md), [naming](design/naming-review.md), [API review](design/api-review.md), [gaps and cycles](design/gap-handling.md), [autoscaling](design/autoscaling.md), [units](design/units.md), [SoftParams](design/soft-parameters.md), [configuration](design/system-configuration.md), [owner choices](design/owner-decisions.md) and [backend register](backend-todos.md). Reused Phase 7.5 evidence.

- M11/M12 still require [] every 10 s independent of membership, complete discovery and a real root with canonical parentPlaceId. Retain getMyBoards. Only getAllAccounts is approved for later removal from active operation. Q15 polling resolved. Q18–Q25 added. B01 blocks switching to places. No server or hardware assumptions verified by execution.
- Later changes must address full-window recalculation, time positioning, gap isolation, cyclic age, stale extrema and alert unit ambiguity. The earlier 180 s retention floor does not demonstrate per-wavelength persistence. No naming or implementation changes. M17–M20 remain unstarted.
- Static checks compared 71 distinct literal reference HTTP paths including comments and six destination literals with the inventory, plus separate configured history, socket and dormant SSE review. Checked local links and anchors, table widths, cited source basenames, decision IDs, all 25 question IDs and 22 outstanding/deferred entries. Initial source scan misread dotted test filenames and a proposed module. Corrected and reran. Git whitespace check passed with line-ending normalization warning. Branch creation initially hit a protected Git lock and succeeded with the scoped Git switch.
- Documentation only. Application tests, builds, browser runs, profiling, installations and live API operations skipped by scope. Hardware separately skipped. No merge. Next eligible work requires a new assignment. Ready to baseline the current destination with sanitized replay under [profiling requirements](performance/profiling-requirements.md). Resolve design questions before relying on new semantics or implementing optimizations.

## 2026-12-24 • Phase 7.5 telemetry audit and pause

[Audit overview](performance/data-flow-overview.md) compares reference 074105b with phase7 e985894 through M16. Ten documents cover L001–L200 and D001–D120, seven synthetic traces, ownership, rendering, debt classifications, static cost estimates and outstanding profiling needs. Stage counts include conditional and diagnostic work. No optimization or design decision was made.

- Verified inventory IDs, table widths, source paths and line bounds across 134 files, plus local document targets. Existing Phase 7 measurements are cited with their limits. No new tests, runtime profiling, reference execution, backend or hardware runs.
- Q01, Q04, Q05, Q09, Q11, Q13–Q17 remain relevant. In particular, history range clocks, resets, asynchronous channel alignment and array display still need domain evidence. No changes to application code, contracts or dependencies. M18, M17, M19 and M20 remain unstarted. Paused on phase7 without merge or push.

## 2026-12-24 • Phase 7 M16 checkpoint and pause

M15 01d348c and M16 implemented on phase7. D29 records compact order, lock states, spectrum placement and interaction differences. Shared Tile components, number formatting, tick indices, formatted history reuse and fixtures are available for future charts. Separated shared CSS after screenshot review found compact type and subtitle overrides losing precedence. Exclude null gap coordinates from the SVG paths.

- Node 26.15.1 npm run check passed strict types, ESLint, Prettier and 116 NTU tests. ABS/Renolit passed 116. Unchanged three-worker isolation, no termination warnings in sequential suites. jsdom took 71% and 74% of tracked time. Playwright reported a NO_COLOR/FORCE_COLOR console setting warning only.
- All four production builds passed five intercepted Chrome tests each, including npm run test:e2e on NTU/default. Checked width at 1366×768. Verified 6 ignored PNGs under review/m15 and 5 under review/m16 at 1920×1080. Inspected representative screens. No original runtime captures available for parity checks. Q10 includes SVG geometry, typography, native selectors and date-time inputs.
- One local NTU jsdom run of 100 TEMP updates on a rolling 31-point fixture took 134 ms grid and 21 ms compact. Each rendered exactly 100 changed readings and zero unrelated readings. These are component timings, not browser frame rates. Chrome used one live backfill through 110 multi-property frames, navigation, resizing and unit change. Static pH and grid added two queries, compact added none. Switching board, querying its pH and returning live brought the total to six. No unexpected traffic.
- No live backend, legacy suite or hardware runs. Hardware skipped. Q17 remains open along with Q13 range clock, Q16 preferences and Q05 controller evidence. Spectrum plot bodies, model panel, offset actions and alert management remain deferred. Q04 unchanged. Ready for M18 then M17. Neither started. No merge or push.

## 2026-12-24 • Phase 7 M15

Created phase7 from clean main 4347c7f containing 28c3a42, already tracked at origin/phase6. Read-only rewrite-reference 074105b. Implemented grid, TEMP buckets and bars, scalar area plots, statistics, indicators, unit precision, property alerts and tab navigation. ABS spectrum slots accept latest points. Chart bodies, model panel and offset operations remain M20–M22. No controller branch in these tiles. See D28 and Q17.

Node 26.15.1 npm run check passed types, lint, formatting and 115 NTU tests. Intercepted Chrome tile test passed both default builds after correcting the history switch selector, duplicate aside spacing and clipped statistics ticks. 100 TEMP updates rendered 100 TEMP readings and zero others. 110 two-property frames, unit and tab changes used one backfill. Ignored review/m15 at 1920×1080. SVG geometry and text metrics need Q10 runtime comparison. No live services or legacy tests. Hardware skipped. Next M16.

## 2026-12-23 • Phase 6 checkpoint and pause

M14 implementation 1dc2685 on phase6. Isolated ABS/Renolit rerun passed 111/111 without worker warnings. All four NTU/ABS × default/Renolit production builds passed four intercepted Chrome tests each. Confirmed 36 ignored 1920×1080 PNGs under review/m14 and inspected representative NTU and ABS states. No original runtime comparison, live backend, legacy tests or hardware. Hardware skipped separately.

Next assignment M15 + M16 together with shared tile fixtures and distinct checkpoints. Follow with M18 then M17, M19 then M20. Preserve Q13 boundary uncertainty, Q16 mode and blank-bound questions, Q04 spectrum deferral and Q10 visual review. Pause before M15. No merge or push.

## 2026-12-23 • Phase 6 M14 implementation

Created phase6 from clean local main 2a3f7df containing Phase 5 a3142ba. Targeted read-only inspection of rewrite-reference 074105bd0a1c98f140e4fec5f3e2ef138e671e4c. No merge, push or reference changes.

- [M14](architecture.md#m14-telemetry-and-history) implements TelemetryLayout, variant tabs, filters, live backfill, static ranges, cache, cancellation and offline history. D26 closes TEMP precedence in Q16. D27 preserves Q13. Chart, model, legend, recording and offset work remains in later phases. Native selectors and date-time editor differ visually. No original runtime or visual parity claim.
- Node 26.15.1. Corrected initial TypeScript narrowing, status and DOM title errors. First Chrome telemetry test missed the wrapped Period select, fixed with role-based lookup. npm run check passed strict types, ESLint, Prettier and 111 NTU tests in 15 files. ABS passed 111 with three worker termination warnings during concurrent browser validation. Three-worker configuration unchanged.
- 2,000 mock frames across 20 batches caused zero extra renders of the connections, hierarchy data and period probe and zero extra HTTP requests. Repeated reads of an unchanged 151-point series went from 100 new arrays per 100 reads to zero. Duplicate static readers shared one request. No live services or hardware tests. Next finish production matrix and isolated ABS rerun.

## 2026-12-23 • Phase 5 checkpoint and pause

M13 implemented in 4238615 on phase5 from clean merged main 8b80969, containing phase4 906250a with identical tree. Verified origin and pushed the requested phase4 backup, already up to date. No phase5 push or main merge. Reference rewrite-reference 074105bd0a1c98f140e4fec5f3e2ef138e671e4c inspected through read-only Git.

- [Settings mapping](architecture.md#m13-settings-compatibility) covers the active defaults dialog, typed store, session integration, hidden date and mode controls, variant visibility and isolated M10 preferences. D24–D25 and Q16 describe conflicts. Backup execution remains M23/Q09.
- Node 26.15.1. npm run check passed strict TypeScript, ESLint, Prettier and 107 NTU tests. ABS/Renolit also passed 107 tests across 13 files. No test failures or timeouts in M13. A later README formatting check flagged mixed line endings, corrected with Prettier. Prior M12 timeout occurred before assertions during concurrent isolated worker startup. Capped Vitest at three workers, retaining isolation and timeouts. Environment setup accounted for 76% and 72% of tracked test time respectively. Live replay of 2,000 frames recorded zero storage reads or writes.
- All four NTU/ABS × default/Renolit production builds passed three intercepted Chrome tests each. Reviewed light, dark and period states. Fourteen ignored PNGs in review/m13/. No verified visual parity pending Q10. Synthetic directory picker only. No live API, original runtime, legacy suite or hardware tests. Hardware skipped.
- [Reassessment](migration-plan.md#reassessment-after-m13) estimates 53–86 remaining person-days. Next assignment M14 only. Paused before implementation.

## 2026-12-23 • Phase 4 checkpoint and pause

M12 implemented and mock-validated in 8d901d3 on phase4 from clean phase3 a6efd90. Verified destination fetch and push URL. First sandboxed push could not connect, approved phase3 backup push returned Everything up-to-date. Protected destination index required scoped Git permission. No phase4 push or main merge. Targeted read-only reference review at rewrite-reference 074105bd0a1c98f140e4fec5f3e2ef138e671e4c.

- [Hierarchy and connectivity](architecture.md#phase-4-hierarchy-and-connectivity) covers asset and station loading, filters, group indicators, sensor identity and lifespan, expansion, selection, recovery, polling, stale receipt handling and offline history. D22 and D23 document deliberate differences and conservative command gating. Controls and delayed dispatch use the same eligibility checks. History tested through store integration. No future screens, device operations, marker requests, recording or alert badges implemented.
- Node 26.15.1. An early test helper used Promise.withResolvers outside ES2023 and was replaced. One npm run check invocation timed out starting all 12 Vitest workers before tests ran. Separate final npm run check passed type checking, ESLint, formatting and 91/91 NTU tests. APP_VARIANT=Absorbance npm test with three workers passed 91/91. Both used all 12 files.
- npm run test:e2e across NTU and ABS × default and Renolit passed four production builds and eight Chrome test executions. HTTP and WebSockets intercepted. Includes reconnect, switching to a board without a report, filtering and scrolling to station 250. Sixteen ignored screenshots under review/m12/ with populated, selected, disconnected and empty states per build. Reviewed light and dark captures. No runtime reference screenshot, so visual equivalence remains unverified. See [owner review](known-issues.md#m12-owner-review).
- StrictMode React Profiler fixture with one station measured zero hierarchy commits for 200 live frames and 20 commits for 20 alternating insertion updates. Neither stream triggered hierarchy reconstruction or additional requests beyond the two initial hierarchy calls. Separate 5,000-station, 50-group fixture checked counts only. No production speed or hardware claims.
- No live services, legacy tests or hardware. Hardware skipped. Outstanding Q05 controller details, Q14 recovery semantics and Q15 policy. Next assignment M13 settings, storage and static/live defaults. M14 will connect history UI. Paused before M13.

## 2026-12-23 • Phase 3 checkpoint and pause

M11 implemented and validated with mocks on local phase3 from 452694b, identical tree to main merge c1ec306. Read-only reference rewrite-reference 074105bd0a1c98f140e4fec5f3e2ef138e671e4c. No merge or push.

- 14cc2e0 owns individual socket attempts. 67e10b6 integrates WSMgr with the app and Phase 2 telemetry. f2c440c guards adapter changes and resume, and records [recovery behavior](architecture.md#socket-recovery-and-device-access).
- Each channel retries independently with 1–30 s exponential delays and up to 20% downward jitter. A 15 s deadline bounds establishment and 30 s stable open resets retry delay. Restore one immediate and five-second poll for supplied IDs and only the current live selection. Completed readings survive. No command replay or UI change.
- Node 26.15.1. npm run check passed strict types, ESLint, Prettier and 85 tests in 11 files. ABS rerun passed 85. A deterministic 250-cycle simultaneous restart test verified 502 total mocked sockets, only two current owners after recovery, one polling interval when open, and zero active sockets, handlers or timers after disposal. Mounted StrictMode and adapter replacement tests passed.
- All four NTU/ABS × default/Renolit production builds and Chrome smoke checks passed with intercepted bootstrap, malformed and valid connectivity frames, live restart and reload. No live requests, legacy suite or physical hardware tests. Hardware skipped. No claims about deployed network recovery.
- [Q14](pending-questions.md) covers terminal codes and UUID survival. Silent half-open sockets rely on browser detection. The shell has no hierarchy IDs or selection until M12. M11 exposes these inputs and alert delivery without adding M12 or M29 UI. Next assignment M12 hierarchy and connectivity with offline history access and command gating.

## 2026-12-23 • Phase 2 checkpoint and pause

Local phase2 from 95089a3. Read-only reference rewrite-reference 074105bd0a1c98f140e4fec5f3e2ef138e671e4c. No push or merge.

- M08 registries implemented in 9c5bf0f. All 15 properties, variant graphs, legend defaults, units, channels and tab queries tested. Q01 preserves existing list membership.
- M06 transport implemented in 5f185a3 with string board IDs finalized in 7559789. Full Q09 acceptance remains partial pending export, cancellation and backup decisions. Stop changes UI status only. A file can still arrive.
- M09 processing in 0da60f5 and M10 preferences in 25fb605, both finalized in 7559789 with reducer, retention and owner-confirmed D18–D21. Foundation behavior tested with synthetic inputs. Integration parity remains unverified. Q12 resolved. Q13 resolved for Unix milliseconds, UT64 chart time and ts freshness. No automatic device-clock reset, cross-channel synchronization or latency inference.
- Node 26.15.1. npm run check passed strict types, lint, formatting and 65 tests in 8 files. ABS rerun passed the same 65. npm run test:e2e built NTU and ABS with default and Renolit logos and passed one intercepted Chrome shell test per combination. Optical labels were exclusive to the expected bundles. Earlier failures and corrections below. No legacy tests or live requests. Hardware skipped separately. No UI parity claim for unmounted telemetry modules.
- Next assignment M11 socket lifecycle with mocked replay, then M12. Before resolving remaining contract questions request sanitized range requests paired with responses around a boundary, example export headers and rows, and a sequence spanning device clock reset and asynchronous spectra. Keep spectrum offsets deferred.

## 2026-12-23 • Phase 1 foundation

Local main started from b56716a. Foundation commit bc87ede plus the deployment and documentation checkpoint. Reference unchanged at 074105bd0a1c98f140e4fec5f3e2ef138e671e4c. No push.

- M01–M05 and M07 implemented for the on-premises shell. M06 covers general GET/POST transport and bootstrap. History, blobs and download state remain for the next phase. M08 has build capabilities only. M31 files are prepared. Docker engine unavailable, so container startup and proxy upgrades remain unverified.
- Node 26.15.1 LTS used project-locally, npm 11.11.0 and lockfile v3. System Node 24.11.0 also served the panel PC dev profile. React 19.3.1, Vite 8.4.5 and TypeScript 6.0.3. TypeScript 7.1.2 falls outside typescript-eslint 8.77.0's peer range below 6.1.
- Validation covered strict type checking, ESLint, Prettier, 27 fresh tests, both production variants with both brands, original asset hashes and Chrome shell checks with intercepted requests. No live backend or hardware operations. See [setup](../README.md).
- Next assignment should complete M06, then tackle M08–M10 using Q12 and Q13 for wire evidence. Keep spectrum offsets deferred. No feature screens or live socket manager in Phase 1.

## Earlier audit checkpoints

2026-12-21 • Initialization and static audit complete. **0 of 32 implementation tasks completed.** No scaffold, dependency installation or application code. Stopped at assignment boundary.

- Verified [baseline](source-baseline.md) and recorded the [inventory](source-inventory.md), [architecture](architecture.md), [API contracts](api-contracts.md) and [build variants](build-variants.md).
- [Decisions](decisions.md), [questions](pending-questions.md), [known issues](known-issues.md) and [testing strategy](testing-strategy.md) guide the [plan](migration-plan.md). Permanent instructions in [AGENTS](../AGENTS.md).
- Last reviewed reference is rewrite-reference at `074105bd0a1c98f140e4fec5f3e2ef138e671e4c`. No source changes. No backend, external services or remote Git used. Destination started on unborn main with unrelated .vscode/ and protected Git metadata. Documentation left in working tree.
- Validation scope covers static call paths, counts, document links, task dependencies and baseline consistency. No source tests executed. Runtime, screenshots, server responses, exact target versions and hardware remain unverified. No hardware passes.
- Next assignment after authorization is M01, then M02. Verify toolchain compatibility and destination history before scaffolding. Continue independent tasks around open Q01–Q10. Use Sync reference if HEAD differs. No need to repeat inventory.

## 2026-12-23 • Targeted audit extension

Same branch and source SHA. **0 of 32 implementation tasks completed.** Added [domain knowledge](domain-knowledge.md), [PSID and clock audit](telemetry-audit.md), technical debt register, build-time feature selection, D06–D09, I13–I16, Q11–Q13 and additional acceptance gates within existing tasks. The original estimate remains provisional pending wire and controller evidence.

Static review accounted for 1,732 PSID matches across 29 files, including 1,600 fixture keys. No mandatory backend PSID field verified. Preserve current save compatibility. Clock units beyond documented expectations and actual runtime behavior remain unverified. No application, source execution, installation, remote access or hardware testing. Documentation remains in the working tree. Next authorized implementation assignment starts at M01. Review Q01–Q13 without repeating the baseline audit.

Validation on 2026-12-23 checked all 14 Markdown files, 72 local links including anchors, 32 ordered task IDs and their dependencies. Classified PSID counts matched the source scan. Reference Git status was clean at the recorded HEAD. No runtime results claimed.

## 2026-12-23 • Follow-up decisions D10–D14

Recorded [15-property averaging defaults](averaging-defaults.json) and [storage policy](architecture.md#parameter-specific-averaging). Legacy tests are ignored. New tests deferred. Q02 and Q03 resolved, Q04 deferred until spectrum offset work is ready for Sync reference. M11 must repair socket handling. M12, M14, M22 and M26 preserve history without offline commands. ABS excludes NTU-only commands.

This remains a documentation and data checkpoint, 0/32 implementation tasks complete. Browser persistence and runtime changes await implementation. No tests run. Next authorized implementation task remains M01.

## Next checkpoint format

Record date, destination branch and revision if available, reference SHA, completed and partial IDs, files changed, checks and outcomes, skips/blockers, new decisions, outstanding questions and next eligible ID. Keep prior meaningful checkpoints.

## 2026-12-23 • Phase 2 on phase2

Base 95089a3, reference rewrite-reference 074105bd unchanged. M06 transport implemented. History retains the envelope and browser range inputs. Recording POST and telemetry GET preserve opaque bytes. Q09 remains open. Stop clears UI activity only, stale completions cannot overwrite stop status. Failure retains the source active flag until stop or retry. No backup or export format changes. Initial npm run check passed 31 tests. No live or hardware tests. Next M08.

M06 commit 5f185a3. M08 implemented ordered variant registries, flags, units, precision, channels, inverse and static lists. Q01 preserved as coded. npm run check passed 34 tests. Builds pending final matrix. Next M09.

M08 commit 9c5bf0f. M09 processing implemented against reference formatting, gap and ordering paths. npm run check passed 42 tests. Synthetic clock and identity assumptions only. Q12/Q13 wire verification pending. Next M10.

M09 commit 0da60f5. M10 partial. Dictionary validation, sparse preferences, averaging and TEMP buckets passed npm run check (48 tests) after correcting the initial registry type error. Positive/nonnegative settings capped at signed 32-bit maximum as an implementation bound. Next reducer, retention and replay.

M10 preferences commit 25fb605. Added typed reducer, per-board property windows, storage-event handling, live/history merge and unit replay. Two early retention assertions incorrectly counted pending samples. Corrected expectations and verified the next arrival flushes them. A separate pending/history overlap defect was fixed and regression tested. Initial replay suite reached 59 passes.

Applied owner captures and D18–D21 before committing the reducer. Removed provisional source-ID subdivision and singular live handling. Confirmed chart and freshness clocks, history key routing and variant flow policy. npm run check passed 65 tests. ABS rerun passed 65. All four production builds and intercepted Chrome shell tests passed. No live or hardware tests. Next record the final checkpoint.

## 2026-12-23 • Phase 3 transport milestone

phase3 from 452694b (identical tree to merged main c1ec306). Reference rewrite-reference 074105bd unchanged. M11 partial. Added channel ownership, token reacquisition with optional cancellation, attempt deadlines, retry and cleanup. First typecheck flagged ES2024 test helper on ES2023 target. Replaced helper, then npm run check passed 74 tests. Next session subscriptions, polling, React lifecycle, stress and production validation. No live services or hardware.

M11 channel milestone 14cc2e0. Wired WSMgr to the authenticated app and Phase 2 store. Added selection, polling, receipt expiry and isolated alert delivery. npm run check passed 82 tests including mounted StrictMode replay and 250 dual-channel recovery cycles. NTU default production Chrome smoke passed with intercepted restart and reload. Next validate auth replacement, final variant matrix and documentation.

M11 application milestone 67e10b6. Fixed auth adapter replacement, overdue handshakes on wake and unchanged polling snapshots. npm run check passed 85 tests. ABS passed 85. All four production Chrome runs passed intercepted restart and reload. Q14 covers terminal private codes and UUID lifetime. No real backend or hardware validation. Next checkpoint and pause.
