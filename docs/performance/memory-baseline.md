# Phase 7.7 memory baseline

[Commands and workload](workload-definition.md) · [Ownership model](memory-ownership.md). D023–024, D062–076. Node with exposed GC. Four contiguous accelerated 1800 s intervals at 64 messages/s, 115200 frames per interval. One store. Explicit vector demand after each state change. In-memory loader exposes private storage and adds visit, compaction and pending counters for memory runs only. No production probes. Counts are reachable entries, not V8 capacity estimates.

| Cycle | Raw samples | Display | Distinct wires | Pending | Contributor refs / outside raw | Raw + display array lengths | Post-GC heap bytes |
|---|---|---|---|---|---|---|---|
| 1 | 121486 | 8429 | 115200 | 14 | 121486 / 0 | 129915 | 77803432 |
| 2 | 121487 | 8431 | 115230 | 14 | 121516 / 29 | 131734 | 77837832 |
| 3 | 121487 | 8431 | 115230 | 14 | 121516 / 29 | 131838 | 77923552 |
| 4 | 121487 | 8431 | 115230 | 14 | 121516 / 29 | 131860 | 77948160 |

- Multi-metric samples share a wire object. The Set spans raw, pending, displayed and contributor sources. Contributor references share sample objects with raw entries except for expired inputs still referenced by a visible mean. Do not add these counts as separate payloads. Cycle 4 also held 8431 point-vector references. Array lengths include cleared prefixes and exclude vector, pending and contributor arrays.
- Peak pre-release depth 16 and device-time span 6000 ms are independent maxima. Cycle 4 had 8430 changed dispatches, 101160 stream visits (12 per change), 24 compactions copying 129831 remaining slots and 16860 rebuilt vectors totalling 14320230 point references. Entire run 404621 visits, 70 compactions, 387657 slots copied. Expiry can invalidate a different stream from the one producing a new point.
- From cycles 2 to 4 heap rose 110328 bytes with stable logical counts. Deselect cleared all counted entries and post-GC heap fell to 35776472 bytes including the TS loader and test process. These results neither prove a leak nor establish indefinite stability. Forced collection changes execution. No natural collection frequency or pause time measured.
- D088–091. Nine distinct mocked acquisitions of three complete 1000-row streams retained eight entries. Repeating the latest made no tenth request. Advancing Date.now by 31 s without a read left eight expired entries (24000 row slots). Next acquisition swept them and fetched again, leaving one entry. No idle eviction observed. This measures the strong cache, not WeakMap liveness.
- Chrome used JS heap snapshots from CDP counters, not heap dumps. End-of-block values in [runtime order](runtime-baseline.md) were 7.35, 31.26, 42.82, 47.97, 13.27, 14.33 and 21.16 decimal MB. These unforced values include transient allocations. After each board round trip and simulated live reconnect, forced GC yielded 13643208, 13703096 and 13743148 bytes. Each sample showed 903 DOM nodes and 232 JS event listeners. Successful reconnects brought live opens from one to four. No growth in those two counts. Socket resource disposal beyond these observations requires lifecycle tests and longer monitoring.

Runner output order for replay is messages, rate, elapsed and process CPU ms, dispatch µs triple, changed dispatches, vector builds, cumulative vector entries, then census. Census order is raw, display, wires, pending, contributor references, contributors outside raw, backing lengths and vector entries. Probe counters are cumulative.
