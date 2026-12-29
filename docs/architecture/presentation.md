# Phase 7.13 • Chart presentation

[D49–D50](../decisions.md) apply to NTU and Absorbance. Edit [system presentation defaults](../../src/config/presentation.ts) at build time. [A5](a5-presentation.md) records the earlier behavior and reference findings.

## Temperature

[M17 List](m17.md#approved-list-behavior) renders TEMP as a line at the original projected observation times in both variants. D53 limits hover and latest readings to the visible interval. Bar aggregation applies to Grid and SingleView only.

[temperatureBars](../../src/utils/temperatureBars.ts) takes ascending projected measurements, explicit UT64 bounds and a grid or full-chart policy. Use 30 equal-duration slots for the grid and 90 for the [M18 full chart](m18.md). Both use average by default. Latest selects the newest finite value in the slot, minimum and maximum select the observed extrema. Conversion and live measurement rules run before presentation. The tile header remains the original latest reading.

Anchor slot zero at the requested start. Use half-open intervals, with the requested end included in the final slot. Render the central 80% of each occupied slot and leave other slots empty. A zero-duration selection centers a single bar. Negative readings and genuine zeros are valid. Null and invalid values contribute nothing. The average is accumulated in one pass with one object per occupied slot. Labels use observation times. Slot positions never become sample timestamps. Changing the displayed interval requires regrouping even if the data vector stays unchanged.

Use actual contributor counts for valid live means. For history, accept a positive safe integer TEMP_COUNT as a TEMP-specific population when supplied. This field is an explicit adapter assumption tested with synthetic rows. No verified backend example establishes its availability or semantics. Do not infer population from generic counters, timestamp spacing or receipt time. Other rows have weight one. Means 10 and 20 with counts 1 and 9 give 19, or 15 with no counts. Exact reconstruction needs compatible, disjoint populations. Unknown counts, overlapping reductions and groups spanning slot boundaries can bias the result. Assign each projected value by its representative UT64. Minima and maxima of means cannot recover raw extrema. See Q13 and Q25.

Raw observations, history responses, live groups, units, exports, alerts and statistics remain independent of these bars. The removed tileBuckets preference cannot override system settings. Other averaging preferences retain their existing semantics. Phase 8 adds the full chart and tracks the first and last contributor UT64 for hover. The full chart uses symmetric SingleView margins and the grid keeps its existing anchor.

## Q19 • Gap thresholds

All times below are seconds. Compare the UT64 separation between valid endpoints. At or below the first limit keep continuity, including a solid visual bridge across explicit missing or invalid rows. Above that limit through the second limit use a dotted bridge. Beyond the second limit leave a blank. Mode-wide metric overrides apply first, followed by duration-specific metric overrides. Numerical defaults remain provisional.

| Mode | Displayed duration | Continuous through | Dotted through |
|---|---:|---:|---:|
| Live | 30 | 2 | 30 |
| Live | 60 | 2 | 60 |
| Live | 300 | 3 | 90 |
| Live | 600 | 6 | 90 |
| Live | 1200 | 12 | 90 |
| Live | 1800 | 18 | 90 |
| History | ≤ 60 | 2 | 15 |
| History | > 60 through 1800 | 15 | 90 |
| History | > 1800 | max(90, 0.005 × duration) | max(180, continuous limit) |

For histories of ten hours or longer the provisional limits coincide, leaving no intermediate band. This preserves A5's proportional silence threshold on sparse backend reductions. Connectors reference endpoint indices only. No synthetic observations enter data processing, autoscaling or tooltips. TEMP bars never bridge empty slots.

## Q20 • Wavelengths

Use the display edge minus the last valid UT64 independently per field. In continuous mode the edge is PC epoch minus display delay, in freeze it is the measurement head, and in history it is the selected end. Exclude future observations. Suppress each channel when age reaches [OPTICAL_PERSISTENCE_MS](../build-variants.md#a2-build-settings), initially 180000. Continuous maintenance advances without messages. Idle freeze and static views keep their age until their edge moves.

Separate live and backfill holds retain value, UT64, receipt ts and source beyond short plot windows. Use the newest available valid reading with live precedence on ties. A replacement reduction replaces its own history holds. Static mode searches the supplied history only. Missing values never clear valid peers or synthesize zero. [M20](m20.md) uses the selected historical ruler time as the snapshot edge. Spectrum offsets remain deferred.

## Q21 • Scale

Use finite visible measurements before bar aggregation, preserving unit margins and metric-specific spans. Valid manual bounds take precedence. Expand immediately. Ignore contraction below 5% of the current span, otherwise wait 2000 ms and transition over 200 ms. Reset on source, metric, unit, mode, interval or manual-bound changes. The grid stays automatic. See the [branch review](../performance/phase7-13.md).
