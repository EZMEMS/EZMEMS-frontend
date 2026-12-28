# Phase 7.10 A2 performance comparison

See the [Phase 7.7 workload](workload-definition.md), [runtime baseline](runtime-baseline.md), [memory baseline](memory-baseline.md) and [A2 architecture](../architecture/a2-retention.md). Same repository host, Node 24.11.0, NTU/default production build, Chrome 159.0.8154.113, mocked traffic. Run npm run bench:processing, npm run bench:memory and npm run bench:browser individually. No extended soak or target i5 measurement. Host load, GC, instrumentation and warmup vary. Results are individual runs.

## Four accelerated 1800 s turnovers at 64 messages/s

One selected Board, 12 mixed-frequency streams, 115200 frames per cycle. Synthetic PC follows the fixture. Drive the 100 ms maintenance tick on the first message at or past each deadline. Demand all vectors on publications. Memory counters use loader probes only. Heap is decimal MB after forced GC including the loader.

| Run | Raw | Display | Distinct messages | Pending | Contributor array references | Heap MB |
|---|---:|---:|---:|---:|---:|---:|
| 7.7 cycle 4 | 121487 | 8431 | 115230 | 14 | 121516 | 77.95 |
| A1 rerun before storage changes, cycle 4 | 121487 | 8431 | 115230 | 14 | 121516 | 77.94 |
| A2 cycle 1 | 121500 | 8421 | 115200 | 3 | 0 | 70.74 |
| A2 cycle 2 | 121710 | 8439 | 115398 | 3 | 0 | 72.08 |
| A2 cycle 3 | 121710 | 8439 | 115398 | 3 | 0 | 71.95 |
| A2 cycle 4 | 121710 | 8439 | 115398 | 3 | 0 | 71.98 |

A2 raw includes pending and delay. Previously pending was separate and 29 contributors survived outside raw. A2 stores contributor index ranges and one representative per group. The harness checks that all ranges address retained observations. Deselect cleared all counted entries. Heap fell to 36.77 MB (7.7 35.78). Logical counts stabilized after warmup. Array lengths including cleared prefixes reached 258492 in cycle 2 and 251813 in cycle 4 versus 131860 in the A1 rerun. Compaction copied 267887 slots across 61 operations versus 387657 across 70. The timing of compactions differs with delay. These measurements cannot establish indefinite stability.

**Costs increased for some workloads.** Cycle 4 A1 elapsed 834 ms, per-frame dispatch p50/p95 0.4/5.2 µs. A2 elapsed 1360 ms, mixed dispatch 1.3/31.5 µs including a clock probe separating admission (1.0/3.0 µs) from scheduled publication and expiry (21.3/56.4 µs per tick). At the end of a separate 30 s mixed window, 300 silent 100 ms ticks after the delay drained took 3.5/5.3 µs with a maximum of 143.1 µs. This includes maintenance overhead. No isolated 7.7 expiry-only timing exists.

Ordinary A2 admission visits routed metrics only. Cycle 4 had 216000 scheduled metric checks and 142200 projections or expiry visits past the early return. Phase 7.7 had 101160 prune visits on completed batches. Total checks across four cycles rose from 404621 to 863957, with 547854 passing the guard. The old cadence could stall. A2 published 18000 times in cycle 4 versus 8430. Provisional tails and active left edges increased rebuilt vectors from 16860 to 142200, copying 125683770 point references cumulatively versus 14320230. A4 should measure consumer-specific publication and vector costs, especially for hidden metrics. No all-metric scan is done by a live append.

## Processing

At 32/s with the new delay, final displayed rows trail raw input. 900 s is a retained benchmark case outside the six UI selections. Dispatch p95 includes scheduled work but excludes vector reads. Unit updates are timed separately. For reproducibility the A1 baseline rerun took 420 ms at 1800 s versus 966 ms in Phase 7.7, illustrating run variability.

| Seconds | A2 raw / display | A2 elapsed ms | 7.7 / A2 dispatch p95 µs | A2 unit switch p95 ms |
|---|---:|---:|---:|---:|
| 30 | 1005 / 901 | 27 | 145.1 / 85.9 | 0.86 |
| 60 | 2010 / 1906 | 23 | — / 18.2 | 0.93 |
| 300 | 10050 / 3415 | 91 | 44.6 / 18.6 | 1.76 |
| 600 | 20100 / 5274 | 145 | — / 11.2 | 2.89 |
| 900 | 30150 / 6472 | 207 | 37.2 / 10.1 | 3.57 |
| 1200 | 40200 / 7143 | 208 | — / 7.7 | 4.46 |
| 1800 | 60300 / 7422 | 310 | 17.6 / 8.0 | 3.73 |

Full 1800 s replay p50/p95 was 12.65/21.82 ms (10 timed repetitions after warmup). Synchronous work can exceed the proposed 8 ms slice. Units p95 was 16.04 ms in 7.7 and 7.45 in the A1 rerun. These timings do not include React. For 30 s after 540 s at 64/s, A2 held 2235 raw and 2026 display versus 2101/2101 before. Optical series retained five chart points each instead of 30, with separate last-valid channel state. A lone TEMP originally stayed pending at 500 ms. A2 had one original, zero pending and no visible point at 500 ms, then one point at 3000 ms without a new arrival.

## Chrome responsiveness

The same short [browser runner](../../bench/browser.mjs) now sets synthetic live UT64 from each block's PC origin with a nominal 100 ms lag and uses the queried history bounds. Bursts preserve individual nominal sampling positions. Ten connectivity Boards after warmup. The viewport moves in silence. Rendering, sample populations and publication counts differ from the earlier indexed chart. CDP task/script totals overlap. RAF p95 is callback spacing, not paint time.

| Workload | 7.7 task / script ms | A2 task / script ms | 7.7 / A2 RAF p95 ms | 7.7 / A2 path updates |
|---|---:|---:|---:|---:|
| Grid 16/s | 338 / 79 | 467 / 79 | 33.3 / 17.0 | 140 / 196 |
| Grid 32/s | 585 / 213 | 930 / 404 | 33.0 / 33.3 | 84 / 262 |
| Grid 64/s bursts | 680 / 288 | 1274 / 631 | 33.2 / 33.6 | 120 / 504 |
| Compact bursts | 341 / 59 | 299 / 61 | 17.1 / 17.0 | 0 / 0 |
| Single TEMP bursts | 557 / 73 | 226 / 38 | 17.3 / 17.0 | 0 / 0 |
| History | 125 / 12 | 68 / 7 | 17.1 / 17.1 | 0 / 0 |
| Recovered grid 32/s | 324 / 121 | 256 / 73 | 17.1 / 17.1 | 32 / 50 |

The first A2 burst run rebuilt 1220 paths with 870 ms script. Translating unchanged curves reduced those counts in the rerun. The final burst grid still used more script than 7.7 and committed 61 times versus 30. No long tasks were reported in the final short blocks. A 650 ms RAF maximum in warmup merits investigation. Three forced-GC recovery samples were 13.94, 17.29 and 17.73 MB, 913 nodes and 254/232/233 listeners. Samples vary and do not establish a leak or its absence. No network or application errors observed. A sub-millisecond timer warning in the Node driver led to computing the remaining wait once. The measured production build preceded the additional explicit Sensor ID check on backfill. The fixture uses unlabeled history. A3 cache expiry is unchanged and still occurs on access. The partial historical EC benchmark still spans the full indexed width, outside this live-only correction.
