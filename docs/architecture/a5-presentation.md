# A5 chart presentation

> Historical checkpoint. [Phase 7.13](../architecture/presentation.md) supersedes the earlier TEMP rendering, gap styles, optical age clock and pending Q19–Q21 decisions.

D38, D41 and D43–D46 govern the inputs. The reusable functions in src/utils/chartPresentation.ts work on sorted observations and explicit millisecond domains. The grid is the existing time plot. Compact has readings and optical slots. M17–M20 remain unimplemented.

## Coordinates and missing data

Clip to the selected inclusive interval in the display layer. This does not establish server endpoint inclusion. Preserve UT64, receipt ts, zeros and historical provenance. Single instants use the center of a zero-duration domain. Each isolated finite measurement has a dot. Keep labels at their measurement coordinates and omit a middle or first label when projected spacing is too tight. The first review capture showed overlapping times on partially occupied small tiles.

Split measured paths before drawing straight, visual-only solid or dashed bridges between finite endpoints. Missing rows, invalid rows and elapsed silence are distinct from measurements. The bridges have no measurement fields. They do not affect domain calculation, statistics, replay, alerts or exports. Bars leave unoccupied intervals blank. The settings in src/config/presentation.ts are typed build-wide defaults with per-metric overrides. Q19 tuning is provisional.

| Mode | Selected duration | Detect after | Maximum endpoint separation | Style |
|---|---|---|---|---|
| Live | 30, 60, 300, 600, 1200, 1800 s | 2, 2, 3, 6, 12, 18 s | 30, 60, 90, 90, 90, 90 s | Solid |
| History | Through 60 s | 2 s | 15 s | Dashed |
| History | Through 30 min | 15 s | 90 s | Dashed |
| History | Longer | Greater of 90 s and 0.5% of span | Greater of 180 s and detection | Dashed |

## Scale

Only visible finite main values participate. Area plots retain the unit-step lower margin and actual maximum. TEMP uses the existing 0.5 lower anchor for higher values, otherwise minimum minus one. Add one at the top for positive temperatures. Signed and flat data need no zero floor. Minimum span defaults to one display step with a numerical precision guard. Immediate expansion, 5% hysteresis, 2000 ms contraction wait and 200 ms transition are provisional Q21 choices. The wait does not restart on every packet. Empty windows clear automatic state. Board, session generation including sensor replacement, parameter, unit, duration, mode, static interval and manual limits scope each axis. Valid finite ordered manual limits win, including zero. Existing grid axes remain automatic. No new manual UI.

## Optical values

A2's independent raw channel holds are visible to grid and compact spectrum slots. Reusable channel data include original UT64, receipt time, age, held state, value and provenance. Live age is PC time minus UT64 even during freeze, so a device clock ahead can yield negative age. The presentation gate still applies. At 180000 ms by default the reading expires on maintenance even without traffic. Static readings use the selected end for age, without wall-clock expiry. Board history is a separate fallback and never updates live holds. UV contributes to ABS only on the existing tiles. Stale styling and the age basis remain Q20. No spectrum chart or offset calculation.

## Temperature evidence and review

Read-only reference 074105b TemperatureTile.jsx lines 51 onward divides the period by 32, groups by epoch interval and keeps the newest value. GridViewBarChart renders those values. Partial end buckets can yield 33 bars. This is a visual last-value selection, not an average. A2 also applied it to backfill. The H3 decision in A3 preserves every backend observation, explaining A4's roughly 994 bars after expiry in a 1000-row fixture. This changes the density relative to the reference. Keep original live buckets and all historical bars unless the owner explicitly chooses another representation. A future optional overview could combine a bucket-tail overlay with all original coordinates. It must not silently substitute the last value for the entire interval.

Run node bench/browser.mjs isolate after the default build. An initial empty CSS control failed and was corrected. A live trial still had React commits, so the controlled run uses fixed static history and verifies zero commits. Moving a cached SVG alone recorded 0 ms Paint. Changing each bar height by 0.01 viewBox units and back across 32 frames recorded 57 and 50 ms total Paint in two full passes, 4 ms hidden, 13 ms with 33 visible and 0 ms without TEMP. Layout was 16 and 13 ms full versus 4 ms at 33 visible. The 33-bar CSS selector added style cost, so total task time is not a bar cost estimate. These diagnostic exclusions never apply to production. Trace events are CPU paint records, not GPU time.

Review ignored review/a5 captures for both resolutions, partial domain, singleton, missing pressure interval, signed flow, zero EC and dense temperature. Confirm density, overlap, thresholds, transitions and optical appearance on the target.
