# Dispatch, render and redraw

[Inventory](transformation-inventory.md) · Each boundary below can change the count. A frame, completed batch, dispatch, listener invocation, selector read, React render attempt, committed DOM update and browser paint are different events.

## Reference

1. WSMgr calls dispatch inside the property loop when a batch is returned (L029–035). With four ready properties this permits four reducer calls from one event. Processing in the reducer changes refs and spreads context state. React batching cannot be used to subtract that work.
2. The provider passes a newly constructed state/dispatch object (L005, L053). Consumers include WSMgr itself, the tab, hierarchy nodes, headers, graph hooks and other mounted context readers. A selected-sensor or board change can trigger another status dispatch. A temporary alert mutates a map and returns the same state. Expiry just deletes an entry. Neither guarantees an immediate visual update.
3. Context renders can evaluate useRef initializer expressions again, including the new buffer candidate in L008. useInitialTelemetryFilters checks and parses storage during calls from tab, settings and applicable controls. Default-effect dependency expressions also read keys. Controls are not the only callers.
4. Grid and compact rebuild tile descriptors from the current registry. Grid hands the complete arrays to Recharts. TEMP runs a post-render reduction effect and sets data and ticks. An unrelated flush can replace the TEMP array and update the shared timestamp. The visible temperature value is based on reduced state, which may update on a subsequent render. Compact does no scalar path generation.
5. L071–076 can set chart state and a wall-clock revision after an existing context update. L102–108 additionally watch live timestamp/property, serialized legend and static markers and hook revision. A single event can invalidate the join on more than one render. L126 instead guards full spectrum rebuilding using the last property, which is a single key even after multiple dispatches.
6. Memo comparisons are work. SingleViewGraph and SingleViewLineChart serialize scaling and zoom. TurbidityList serializes hidden flags and ranges. ListViewLineChart serializes ranges and marker tooltip. ListViewGraph lines 136–143 can stringify entire tabProps, including downloadedState, and units **on both sides** if earlier equality tests pass. A stable result can require reading a large history. Functions and Set members are not fully represented by ordinary JSON serialization.
7. Recharts receives data, key selectors, custom domain/tick callbacks, gradients, shape, tooltip and brush elements. Main telemetry traces disable chart animation where configured. The application constructs marker and ruler SVG overlays. Exact internal scales, copied arrays, callback counts, reconciliation and paint work remain unknown.

## Destination

| Boundary | Trigger | Work even when a reading stays the same |
|---|---|---|
| Socket and store D028, D036, D059, D075 | Every eligible frame | Decode, dispatch, allocate distinct-name Set and wrappers, test times and partial batches. Pending-only work can preserve state identity. |
| Publication D033, D049–050 | Changed store snapshot, selection, board map, channel state or alert lifecycle | Run shared listeners, including those whose snapshot did not change. Pending command checks can scan IDs. A board-map or alert change need not change telemetry state. |
| React D007, D019, D093–098 | Snapshot change or parent render | useSyncExternalStore reads references. useChartData subscribes to whole telemetry metadata. Hierarchy reads board and connection snapshots. Units, mode, period and dates are separately selected. The number of reads per notification is React-dependent. |
| History and selectors D076, D091, D096 | Dependency change | Loop selected property names, read arrays, build a dictionary. Missing streams allocate empty arrays. Cached vectors share elements. Static identity hits skip conversion, but emptiness checks and time-format computation still run. |
| Grid D101–102 | Parent render or individual alert | Parent maps all graphs to elements. Memo props include graph, board, stream vector, unit, callback, TEMP interval and relevant UV tail. Every mounted grid alert selector can serialize a pair on a store notification. Alert changes can rerender a tile and its plot without a new measurement. |
| Compact D103–104 | Parent render | Same parent map, but children receive the latest Point rather than the whole stream. Pruning an older row alone may leave the tail identity unchanged. No compact highlight selector. |
| Plot D109–114 | Affected grid item render | TEMP walks all N points and replaces references within each device-time bucket, then scans and emits D bars. Other scalars scan extrema, project coordinates, scan finite runs, calculate bounded slopes and construct cubic stroke and closed fill strings. Another scan tests _NULL, optionally repeating the path pass. Latest valid dot and local time labels become elements. |
| Commit | Accepted render | React reconciles keyed items and SVG attributes. A new path string may replace the path's d attribute. JSX generation alone does not establish a DOM mutation, layout or rasterization. CSS theme variables may change painted colors without new data. |

### Hidden and timer-driven work

- Reference WSMgr remains mounted across route branches. Global backfill and selected live processing are separate from visible static effects. The list scans original eligible streams before applying legend selection. ModelDetails actually gates its contents when collapsed. Inactive tab families are conditionally mounted. L193–199 include independent timers or render consumers.
- Destination sockets outlive a chart mount. A selected board can remain requested until explicitly cleared. ChartArea invokes the hook before returning a disconnected placeholder. A tab with an empty chart body still reads and prepares data. The collapsed hierarchy hides controls but still renders the tree component. Hidden NTU optics in ABS do not prevent all-property backfill processing.
- D034 polls every 5 s while eligible. D047–048 expire reports at the earliest receipt deadline and on wake. D049 renews a 15 s alert timer. D115 resets download status after 2750 ms. None of these timers flush measurement batches.

## Existing measurements and limits

The [Phase 7 checkpoint](../migration-progress.md) reports a single NTU jsdom run of 100 TEMP updates, 134 ms grid and 21 ms compact. In `tests/unit/tiles.test.tsx:42–70` the fixture is already formatted. Each iteration slices the rolling 31-point TEMP array, adds one new tail and rerenders the parent. The spy counts Reading calls after mount. Each view recorded 100 TEMP readings and zero other readings. This includes test harness work and excludes an actual socket, full session notifications, browser paint and real acquisition cadence. It does not count every React component, discarded render, unchanged selector, prop comparison, memory allocation or SVG paint.

The intercepted Chrome test in `tests/e2e/tiles.spec.ts` replays 110 two-property frames, checks final values and counts requests. One initial live backfill covered those frames, navigation and unit change. The complete scenario reached six queries across static changes, board switch and live return. These are scenario assertions, not latency, throughput or per-observation rendering guarantees. No timing was rerun for this audit.
