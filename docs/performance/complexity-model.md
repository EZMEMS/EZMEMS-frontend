# Analytical cost model

[Inventory and units](transformation-inventory.md) · This model counts work implied by code. It does not predict milliseconds, FPS, bytes or GC pauses. Conditional stages are charged only when reached. Rows with overlapping scopes must not be added twice.

## Parameters

| Symbol | Unit |
|---|---|
| R | Incoming live frames/s across the subscribed connection. Includes rejected frames unless explicitly qualified. |
| P | Property names/frame. Destination fan-out uses distinct known names, at most P. |
| N | Representative retained observations/property. Use raw and display N separately when averaging. |
| B | Boards in a report or poll. Live telemetry follows one selected board. |
| C | Visible chart series, or tile count when modeling the tile parent. |
| K, S | Known or populated streams as applicable, and their summed retained rows. S ≈ K·N for uniform windows. |
| F, W | Fields per envelope/row and serialized length of the relevant message, request, file or cached structure. |
| q, Q, E | Rows in a released batch, pending rows across streams and expired rows per pass. |
| M, U, L, D | Total history rows, distinct device timestamps, spectrum channels (up to 12), reduced temperature points. |
| H, X, J, A, Y, Z, V | Directory nodes, discovered extras, related metadata including associations, listeners, cache entries, settings size, model size. |
| f, a, r, b | Completed property batches/s, state-changing live actions/s, actual render invocations/s for the component in question, connectivity frames/s. |

Use expected constant Map/Set access, linear iteration and serialization in input length, conventional linear front insertion/copying, comparison sorting budget n log(n+1), and bounded primitive and ID widths. These are static estimates. Engine-specific representation and sort behavior may differ. String costs refer to logical output size. GC may defer reclaiming prior results. Additional space is live scratch or newly retained data, not total allocation over time.

## Frequency and multiplication

- Build profile evaluation L190, D118–119 runs per build. Registries and templates run per module initialization. Session setup and preference reads recur on owner replacement. Socket connection attempts are per channel and retry. Directory hydration follows route dependencies. Selection resets and live requests are conditional on changed identities.
- A frame can cost one JSON parse, P name visits and up to P flushes. With stable rates, no rejection or loss and similar batches, f ≈ R·P/q. For regular device spacing Δ and positive span h, the smallest regular batch is 1 + ceil(h/Δ) observations when started empty. Release empties it. It is not a sliding overlap. Bursts, history, skew, lost frames and pending tails invalidate a simple wall-time ratio.
- Reference reducer dispatch opportunities are up to f/s. Destination dispatch can occur per admitted frame, but 0 ≤ a ≤ min(R,f) in steady state for live-only updates, because flushes within a frame share the final notification. Listener calls scale with A·a plus other state notifications. Neither f nor a determines React commit count.
- Polling cadence is independent of R. If R already includes all messages, multiplying by B again overcounts traffic. With H nodes and B unique merged keys, the legacy nested loop is sensitive to B even with no measurements arriving.
- Visible charts control some rendering work. Ingestion, retention and list joins can include more than C streams. Hidden data costs persist even if a subtree is unmounted. A mounted but visually hidden consumer can still run according to its subscriptions.

## Principal stages

| Stage | Time budget | Allocation and retained effects |
|---|---|---|
| Transport L013/L029, D028 | O(R·W) live, O(b·W) reports with their own sizes | One decoded graph per accepted JSON parse. |
| Connectivity L014–019 | O(B·F + B·H + B²·H) per snapshot, plus downstream actions | Repeated hierarchy filters and key/value arrays O(B·(H+B)) cumulative, up to B² decorations. Ghost creation may add O(H) per insertion attempt. |
| Destination D042–058 | O(B·F) report merge/equality, O(B) expiry scan, O(H) tree pass, O(X·B) reconcile on directory reload | O(B·F) worst candidate snapshot, sharing unchanged rows. One nearest deadline can still cause many scans for staggered reports. |
| Reference pending L030–033 | O(R·P·(F+q)) with shifting, up to O(q²) moves per stream batch | P row spreads/frame, shared nested values. |
| Destination D059, D066 | O(R·P·K) registry membership with bounded K, amortized append | O(P) wrappers and distinct-name bookkeeping per admitted frame, shared envelope. |
| Reference flush L036–045 | O(q·K + q log(q+1) + q·F + N + S + Z) each under stable units | Filter and copy O(S+N) refs even for one property. New points proportional to emitted rows. Changed units additionally reproject S points. |
| Destination D023–024, D062–068 | O(q·F + K + E) typical release with bounded channel width, plus pending cleanup and compaction | Raw refs O(q), one mean dictionary and contributor vector or q points. Occasional O(S+Q) compaction/filter work. Slicing at half consumed amortizes copies across removals. |
| Destination read D076, D096 | O(K + sum of invalidated display lengths) per data memo | O(K) dictionary plus fresh reference vectors for invalidated streams. Unchanged hits reuse arrays. |
| Whole history L060–063, D060–061, D082–084 | Upper O(M·(F+L+log(M+1))) | Linear data plus projections. Legacy copies full rows. Destination wraps originals. Gap passes are linear per channel including finite runs. |
| Live merge D069–071 | For affected stream size n including retained, pending prefix and history, O(n·(F+L+log(n+1))) beyond history normalization | Raw Map, shown clones, ordered scratch arrays, two new windows and gap references O(n·(F+L)). |
| Static replay L073, D088–091 | L reprocesses cached M. D scans up to Y·K coverage and keys, then one lookup per property on identity hits | L repeats normalized and projected graphs. D allocates lookup arrays and dictionaries, reprojects miss streams. Y ≤ 8 completed entries. |
| Units L064, D074 | L whole normalization and possible next-flush full conversion. D O(S·(F+L)) plus invalidated vectors | Both replace projected point objects even where the changed unit is irrelevant to a particular property. |
| Grid TEMP L084, D109 | O(N+D²) reference using unshift, O(N+D) destination | L reversed copy, Set and reduced array. D reduced vector. Epoch alignment can yield 33 occupied indices across a closed 32-bucket window. |
| Other tiles D101–114 | Parent O(C) per invocation, affected scalar path O(N), compact reading bounded | Up to two coordinate vectors, strokes and fills per changed scalar tile. O(N) generated geometry, not necessarily N DOM nodes. |
| Reference list L102–112 | O(S·(K+F) + U log(U+1) + U·K·(K+F) + C·S) upper bound | Equal-time merges and per-key carry spreads can allocate many short-lived objects. Peak merged rows O(U·(K+F)) plus value sets. Legend filtering comes later. |
| Reference spectra L120–138 | O(L·N log(N+1) + U log(U+1)) on full static rebuild. Live lacks sorted union. Exact recombination O(L). Drag O(U+N) per move | O(L·N+U) slots, Map entries and references. Sorting duplicates entry vectors. |
| Overlay and metadata L139–164 | Marker stacking O(J²), snap O(N) plus update, settings joins O(J²), record sorting O(J log(J+1)) | Array prefixes and maps, date objects in comparisons, serialized dependencies. |
| Export L166–169, D115–117 | O(W) response data, browser internals unknown | Blob and URL lifetime, independent of retained chart N. |

## Illustrations, not benchmarks

1. **Live.** Assume R=100, P=4, 10 ms device spacing, K=10 populated streams with N=1000 displayed rows at the instant considered, stable units, a 30 s period and this subset flushing together. Hold N fixed to illustrate the local rate. Under continued arrivals the four streams could approach 3000 rows each. With q=11 and f≈36.4 property flushes/s, L043 alone visits about 364,000 formatted positions/s plus touched-array copies. D065 checks about 364 stream headers/s before trim work. D076 could copy about 36,400 point references/s if each touched stream is read once per batch at that length. Extra invalidation from expiry is excluded. Approximately 9.1 destination live state publications/s would follow synchronized flushes. These are different units of work.
2. **Connectivity.** With B=100 merged board IDs and H=150 hierarchy nodes, L017 makes 10,000 primary searches per snapshot with up to 1.5 million node comparisons, excluding secondary searches. If one snapshot actually arrives every five seconds, divide by five for the rate. Poll requests do not prove response frequency.
3. **List.** With K=8, N=1000 and C=3 selected scalar lines, equal timestamps give U=1000 and staggered timestamps can give U=8000. Carry checks range from 8000 to 64,000 per rebuild before accounting for spreads. Reducing C alone does not establish fewer checks.
4. **Spectrum.** For 1000 UV and 1000 numeric rows with distinct times within each source, three UV and nine numeric keys yield up to 12,000 channel slots and 1000–2000 union coordinates. The selected channel can show only 1000 of those slots while all maps were populated.

No evidence establishes which stage dominates actual latency. See [profiling requirements](profiling-requirements.md).
