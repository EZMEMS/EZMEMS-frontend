# Runtime evidence against owner requirements

[Phase 7.6 requirements](../design/system-configuration.md) · [Timings](runtime-baseline.md) · [Memory](memory-baseline.md). Findings describe the current rewrite only. No fixes applied.

| Requirement | Observed | Assessment |
|---|---|---|
| D35 fixed horizontal domain | After live/history switches, 2000 finite EC history rows covering the first five minutes of a 30-minute interval produced 2000 M/C commands on the first plot path with getBBox width 100 in a 100-unit viewBox. | Confirmed stretch. Expected roughly 16.7 units. This fixture has no holes, so the defect is independent of missing-to-zero behavior. |
| D37 approximately 1000 points | Counted M/C commands per scalar path, excluding duplicated fill/stroke pairs. Typical 52–60, full 1046–1056, burst 1042–1055, recovered 998–999. TEMP 32 then 33 occupied epoch buckets. Partial history rendered all 2000 EC points. | Target is approximate. No hard cap observed. Period change preserved some earlier high-density points. Store-wide totals are not per-chart counts. |
| D34 full recalculation | Replaced compiled TEMP rule from mean to raw after the 1800 s Node fill. Same cached vector of 780 was returned immediately. | No retroactive recalculation observed. Direct rule replacement tests store behavior, not a settings UI. Q25 remains open. |
| D34 invisible metrics | After 540 s at 64/s with no reads, 2101 raw and 2101 display entries, zero materialized vector slots. TEMP-only read produced 225 slots. ACC still had 240 display points spanning 29875 ms. | Projection remains eager even when vectors are lazy. Chrome TEMP tab still committed 30 times during bursts. History mode had zero commits during its sample. No conclusion about future ACC or SoftParams consumers. |
| D35 cyclic persistence | At 30 s period ABS, T90 and UV retained 30 points each spanning 174 s. Latest numeric rows contained only 415 despite previous 445 cycles. UV held UV-A. | Retention exceeds the viewport, but last valid wavelength hold is absent from the latest projection. Q20 open. No M20 chart body tested. |
| Quiet tail | A lone TEMP sample remained pending after 500 ms wall time with no raw or display release. Maximum-window cycles also ended with pending samples. | Waiting exceeded the 100 ms buffer setting. No deadline established. Finite silence cannot demonstrate infinite delay. |
| D33 connectivity | Chrome counted 11 polls by the final recovery block. Fixtures supplied complete snapshots independently. Existing ID polling remains unchanged. | Protocol correction still pending. This benchmark does not certify poll payload or cadence. |

## Repeated work for later assessment

D074 reprojection includes unchanged metrics. D062–065 scan every stream on flush. D076 demand can rebuild full vectors on expiry as well as append. D093–098 requested all 15 metrics on live return from single-metric history. D109–114 grid produced 120 path mutations in the 384-frame burst. Cache hits avoided repeated HTTP, while expired strong entries survived until another acquisition. No isolated per-stage CPU attribution for those counters. Prioritize full-window work and grid rendering for controlled follow-up, retaining consumer dependencies and checking measurement parity.

No determination of backend interpolation, zero provenance, physical sensor cycles or legacy autoscaling behavior from these mocks. The single, list, grouped and spectrum chart bodies remain outside scope. No i5, ClickHouse contention, extended soak, real backend, reference runtime or hardware measurements.
