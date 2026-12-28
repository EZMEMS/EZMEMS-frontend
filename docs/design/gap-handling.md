# Time domains, gaps and cyclic spectra

> This is a pre-reconstruction comparison. D43 confirms UT64 for queries. [A5](../architecture/a5-presentation.md) implements the current independent gap policies and optical age. A6 retired carried placeholder values from historical formatting. Original rows, including numeric zeros, remain separate from visual connectors.

Owner rules override reproduction of known defects. [Phase 7.5 traces F and G](../performance/measurement-traces.md) cover asynchronous and overlapping data. [Autoscaling](autoscaling.md) covers bounds. R = reference, D = destination.

## Horizontal domain

Use the selected interval on a numeric UT64 millisecond axis for every time chart, including tiles, ticks, markers, brush, tooltip and ruler. For example, observations in minutes 10–15 of a 30-minute interval occupy one sixth of the width starting one third across. Keep blank edges. Zoom defines a new visible interval. A spectrum across wavelengths has a separate channel axis. Preserve ts independently. Q13 covers query filtering, alignment, clock resets and the live right edge.

R SingleViewLineChart, ListViewLineChart and TurbidityGraph request numeric time axes in live mode but use dataMin/dataMax, and omit numeric type for history. ChannelLinearChart uses first and last available timestamps for numeric history. R tile categories and D TilePlot use observation positions, including only occupied TEMP buckets. D calculates x from index and count, so irregularly spaced samples stretch even with correct tick labels. Full charts are pending.

## Where connectors come from

| Path | Verified source behavior | Implication |
|---|---|---|
| R utils/processSensorData.js createPayloadWithGapsProcessor | Whole-series pass sees null, undefined or NaN. On missing rows copies last value to `*_NULL` and tags prior and next real endpoints. For bounded holes ≤90000 ms also populates `*_PLACEHOLDER` with carried values and endpoints. | The 90 s check limits placeholders only. Dashed values can persist across longer gaps and trailing missing rows. Leading gaps lack a previous value. |
| R chart components | SingleViewLineChart, ListViewLineChart and TurbidityGraph render separate `_NULL` series with strokeDasharray. TurbidityGraph also consumes `_PLACEHOLDER`. AllParamsAreaGraph uses an extra area. useListViewGraphData carries prior values for absent keys at other metrics’ timestamps. | Explicit frontend construction. List carry can look real even with connectNulls false. Do not treat it as synchronized sampling. |
| R live | Incremental append lacks the full gap pass. With two adjacent finite points the normal chart line has no intervening break. Rebuilds can use the whole-series path. | Continuous lines across time silence are expected in current live UX. A missing row and an explicit missing field differ. |
| D utils/formatTelemetry.ts bridgeGaps, telemetryState.ts, TilePlot.tsx | Historical formatting, merge and rebuild annotate points. Scalar nonfinite values produce analogous keys. Spectrum uses per-channel placeholder. ACC bypasses this. Incremental append projects directly. SVG splits nonfinite runs and draws `_NULL` with the same solid stroke as measurements. | No general elapsed-silence detector or independent mode styles. Overlay attributes remain on chart points. A null coordinate is skipped, but adjacent valid points still connect. |

**Confirmed symptom, unresolved origin.** Owner observes historical zeros and dotted drops to zero. R converters.js rejects null and undefined but numeric coercion accepts empty string and false as zero. D convertMeasure rejects blank strings and booleans. Both accept a finite wire zero. Neither gap annotator universally inserts numeric zero. Coercion, returned rows, carry and chart domain handling need separate evidence. No server capture or library execution establishes which produced a given drop. Compare sanitized raw response, metric projection, overlay, domain inputs and rendered paths later. Never discard zero by truthiness or infer a sentinel from magnitude.

**Proposal Q19.** Configure live and history independently for empty, solid or dashed bridges. Distinguish an explicit missing observation from elapsed silence using a metric-specific expected interval policy. Set maximum endpoint separation independently of detection. Require two finite endpoints, no extrapolation. Choose straight or held geometry explicitly. Break the real path first. Project connectors separately and exclude them from observation counts, tooltips claiming measured values, statistics, averaging, exports, alerts, calculated metrics and automatic axes. Test leading, trailing, all missing, true zero, negative, sparse and duplicate times, both sides of each limit and unit/range switches.

## Cyclic acquisition

Owner confirms alternating sets of optical readings with intentional persistence, estimates 3–3.5 minutes. No confirmed exact lifetime.

| Layer | R and D evidence |
|---|---|
| Raw and display retention | R utils/telemetryHelpers/telemetryRetention.js and processSensorData.js apply max(period, 180000 ms) to ABS, T90 and UV. R retained rows may already be averaged. D [dictionary](../averaging-defaults.json) and telemetryState prune raw, pending and displayed stream data around board device time in the active session. D retains contributors. These are per metric floors, advanced by processing, no wall-clock expiry guarantee during silence. |
| Latest display | R SpectrumTile and useSpectrumData take the last numeric row and last UV row independently. normalizeLatest fills a channel template by index. D GridView and CompactView take stream tails and pass UV only to ABS. Tile exposes channel counts pending M20. A later partial row can replace valid wavelengths with null. No universal last-valid-per-wavelength hold or atomic complete scan was found. |
| Channel gaps | R useSpectrumData segregates maps by channel and exact timestamp, bridging intervening missing entries between finite endpoints ≤180000 ms apart, even on sorted live data. Static ruler can read placeholder before measured and mark a hollow point. D bridgeGaps has a distinct spectrumGapMs of 180000 per metric, applies per channel on formatted series. Neither rule supplies a future endpoint during a quiet tail. |
| Age and viewport | Neither a 30 s viewport nor a 180 s storage floor establishes observation age. R queries UV for both spectra but formatTelemetry projects UV into ABS only. No verified common generation or simultaneous clock. |

Propose retaining a separate last valid observation per board, sensor session, metric and channel with original deviceTime, receivedAt where present and an explicit held indication. Never copy it to now or widen the time axis. Exclude stale values from current readings on expiry and clear across source changes. Q01, Q13 and Q20 govern UV participation, age basis, lifetime, stale appearance and alignment. Test disjoint wavelengths, partial and all-null frames, board idle, reconnect, late return and sensor swap before accepting a policy.
