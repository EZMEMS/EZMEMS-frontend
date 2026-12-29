# Integrated chart review • 2026-12-29

Reviewed the cumulative changes from main 1ad8249 through M20 b9797c0. The branch includes [M18](m18.md) ee0195f, [M17](m17.md) 9872b31, [M19](m19.md) e028e3f and [M20](m20.md) b9797c0 in order. No merges. Reference evidence comes from read-only inspection of rewrite-reference 074105b. The original application was never executed.

## Shared contracts

The socket session still owns acquisition. The List legend checks stream presence without asking for hidden projections. Charts consume selected vectors and share timeline and scale policies. Static List and NTU brushes select observed times, while the ABS ruler looks up the individual wavelengths at that time. Neither requires a live joined table. Scalar conversion, TEMP aggregation and optical selection remain outside SVG rendering. Display coordinates use UT64. Receipt time remains separate. Gaps and connecting lines supply no values.

## Validation

Windows, Node 26.15.1, Chrome 159.0.8154.113, intercepted HTTP and WebSockets. TypeScript, ESLint and formatting passed. The NTU check and ABS test run each passed all 203 tests in 23 files.

| Production build | Chrome workflows passed |
|---|---|
| NTU default | 8/8 |
| ABS default | 8/8 |
| NTU Renolit | 1/1 shell |
| ABS Renolit | 1/1 shell |

Both default suites covered hierarchy, settings, shell, telemetry, tiles, List, single and optical workflows. These include navigation, live and historical changes, sparse data, board selection, reconnect and offline history. All four builds passed. Checked emitted logo assets, the ABS ruler and NTU backscatter labels for build separation. Shared workflows ran on the default brand. After the last ABS layout adjustments, repeated static checks, both ABS builds, optical and tile workflows and Renolit shell. No live backend, hardware, new soak or release qualification.

Confirmed fixes during validation included a cancelled date edit losing List zoom, missing rolling windows on dedicated optical tabs and crowded labels and selected-point occlusion on narrow spectra. See [checkpoint details](../migration-progress.md). No remaining reproducible failure in this matrix.

## Review before integration

Local captures under review/m17, review/m18, review/m19 and review/m20 are ignored. Inspect the List legend and zoom, grouped NTU heights and brush, spectrum labels, held points and ruler in both themes. Recommend 1920×1080 and 1366×768 at 100% for owner reference captures under Q10. Visual parity still needs matched original screenshots and M28.

- Q28. Keep statistics tied to the visible reading, include all displayed PRS and FLW traces in bounds, use automatic scaling during invalid edits and retain the TEMP contributor span.
- Q01 outside List and Q30. Preserve both wire requests, show UV only for ABS, keep physical wavelength spacing and UV ranges, and show original observations for incomplete cycles. Keep the baseline unavailable pending a verified source. Clarify that three minutes describes persistence on shorter live windows.
- Q13, Q17 and Q25. Obtain examples for same-time conflicts, range boundaries, reduced TEMP populations and frequency units before changing those contracts. Q04 and Q11 leave device offsets outside this checkpoint.

## Performance and debt

[Overnight and List results](../performance/m17.md) and [optical measurements](../performance/phase10.md) show 16.8–16.9 ms live p95 frame intervals on the short 64/s chart bursts. Four repeated spectrum navigation cycles ended with stable DOM and listener counts. Dense List brush updates still rebuild visible paths. Two-frame p95 reached 100.1 ms NTU and 70.4 ms ABS versus 34.3 ms for [M18 pressure](../performance/m18.md) with fewer traces. Profile dense selection separately before changing geometry or caching. Keep every historical observation. Watch retained projection memory on larger channel sweeps. The independent grid slowdown recovered and remains unexplained. D55 keeps that investigation non-blocking.

Recommend one cumulative phase10 review after owner sign-off on the display choices and representative screens. Preserve the earlier branches as checkpoints. Release still depends on the [remaining migration](../migration-plan.md#reassessment-after-m20), product comparisons, packaging and separate field verification.
