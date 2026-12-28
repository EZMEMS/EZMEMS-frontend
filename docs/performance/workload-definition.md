# Phase 7.7 workload definition

Production sources at c786c7d, NTU/default. Windows 11 Pro 10.0.26300, Intel Core i7-12700H, 20 logical processors, 34,029,125,632 bytes visible RAM (Node os). Node 24.11.0, npm 11.11.0, Vite 8.4.5, headless Chrome 159.0.8154.113 at 1920×1080. This host exceeds the [i5 and 16 GB target](../design/system-configuration.md). Container competition, thermal state, power profile and system background load were uncontrolled. No extrapolation to a panel PC.

## Reproduce in PowerShell

Use installed repository dependencies and Chrome with default build environment. Run individually from the repository root. Browser commands rebuild dist. All HTTP requests are fulfilled locally or aborted, WebSockets simulated, service workers blocked. No preview server required. No benchmark imports from production. Output goes to stdout. Use ignored *.log files or review/ for captures.

```powershell
npm run bench:processing
npm run bench:memory
npm run bench:browser
```

Optional extended run **not started**. Default four hours. This repeats paced 64/s grid acquisition with 10 status boards, one selected live board and a 30-minute period, in 30 s blocks with sampling pauses. Check logs for task time, heap, commits, points, errors and growing delays. Keep the machine awake. Timing is approximate to a block.

```powershell
$env:SOAK_HOURS = '6'
npm run bench:soak *> telemetry-soak.log
```

## Inputs and boundaries

- A–C. [Fixture](../../bench/fixture.mjs) cycles TEMP, PRS, FLW, EC, PH, ACC, T90IR and TDIR, adding TDBK to some TEMP messages. ABS, T90 and UV replace slots every six seconds each. At 64/s regular scalar slots are 125 ms apart. UT64 is synthetic epoch ms with ts eight ms later. Status uses current receipt time. No clock latency inference.
- A–D. [Chrome](../../bench/browser.mjs) starts with two reporting boards among ten directory rows, 30 s and 60 observations per metric. Switch to ten reports, 1800 s and prefill via 1000 already spaced rows per metric. Subsequent paced runs reuse the session. Bursts deliver 16 messages every 250 ms with quiet intervals and uniformly advancing device time. Timers can catch up. Counts are sends, not receipt acknowledgments.
- D–E. [Node](../../bench/processing.mjs) runs accelerated full windows at 32/s and four turnovers at 64/s. History fixtures have 0, 1000 or 2000 spaced rows **per metric** for TEMP, EC and PH across the first sixth of a 30 min window with periodic nulls. Browser partial probe uses finite rows for geometry. Simulation aligns backfill with synthetic time independently of actual server filtering.
- F–G. Change period and temperature units, switch grid/compact/TEMP, enter and leave history, switch boards and close live three times. TEMP tab isolates demand with no full plot implemented. No OS-level tab hiding. Separate Node run delays all reads then requests TEMP alone.
- H. Nine accelerated minutes at 64/s with a 30 s period. Alternate 415 and 445 nm every 90 s, omit other numeric wavelengths and supply only UV-A. Three synthetic cycles test persistence, not physical acquisition fidelity.

See [timings](runtime-baseline.md), [retention](memory-baseline.md) and [requirements](requirements-gaps.md). Phase 7.5 [stage identifiers](transformation-inventory.md) locate the measured work.
