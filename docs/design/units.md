# Measurement units

Reference (R) src/utils/converters.js, formatTelemetry.js and telemetryHelpers/{unitsMap,maxDecimals,scalingSteps,scalingParams,scalingMargins}.js compared with destination (D) [registry](../../src/utils/registry.ts), [settings](../../src/utils/settings.ts), [projection](../../src/utils/formatTelemetry.ts) and [tile formatting](../../src/components/Telemetry/Tile.tsx). Base means assumed input for the client converter, also the default display unit. This does not establish alert or export units.

## Presentation inventory

Numbers in each column follow unit order. R margins are for full charts. R and D ranges are initial editable scale bounds in base units, transformed for each display unit. They do not filter measurements.

| Metric / aliases | Base first, then supported units | Conversion from base x | Registry decimals | Edit step | Base range | R margins |
|---|---|---|---|---|---|---|
| PRS | mBar, Bar, PSI | x, x/1000, x×0.0145038 | 0, 3, 0 | 1, .01, .01 | −400…5000 | 50, .05, .72519 |
| FLW | L/min, mL/min, gpm | x, x×1000, x×0.26417205 | 3, missing → 0, 3 | .001, 1 in D, .001 | 0…70 | .05, 50, .0132086025 |
| TEMP (R TMP) | °C, °F | x, x×9/5+32 | 1, 1 | .1, .1 | 0…60 | 2, 3.6 |
| EC | mS/cm, S/cm, µS/cm | x, x/1000, x×1000 | 2, 2, 0 | .01, .01, 1 | 0…200 | .05, .00005, 50 |
| PH / pH | pH | x | 2 | .1 | 1…14 | .5 |
| T90IR, T90VS, TDBK / TURB1–3, turb90, turb180 | NTU | x | 2 | .1 | 0…4000 | 50 |
| TDIR, TDVS, TDUV / TURB4–6, turbD | AU | x | 2 | .01 | 0…4000 | .1 |
| ABS, T90 | AU, NTU respectively | finite wavelength values unchanged | 2 each | .01, .1 | 0…4000 each | Separate chart padding |
| UV, ACC | No independent selector | UV-C/B/A ABS values feed ABS, ACC_X/Y/Z passed through | No independent rule | — | — | — |
| TDS, ORP, FC | ppm, mV, mg/L respectively | R [formulas](soft-parameters.md), D registry only | 0, 0, 1 | R 1, 1, .1 | R 0…200000, −1000…1000, 0…1 | — |

UV ranges 240–280, 280–315 and 315–410 nm and numeric wavelength labels 415, 445, 480, 515, 555, 590, 630, 680, 880 are channel identifiers. R also lists TC scale 0…1 mg/L while AllParamsView labels TC ppm and ListViewGraphs labels FC ppm. Keep these dormant inconsistencies open. Monitor readouts such as CPU °C, humidity %, current mA, mV, mSec and µSec are diagnostic labels outside the selector.

## Precision, storage and validation

R SingleViewLineChart and TurbidityGraph use registry digits with truncation. SingleViewTooltip and ListViewTooltip opt into halfExpand for pH. SpectrumAreaChart and ChannelGraph opt in for all their units. GridViewBarChart uses one digit and AllParamsAreaGraph uses three for its hidden axis.

- R getNumFormatter and D tileNumber use en-US fixed digits without grouping, truncating toward zero except pH tiles use halfExpand. NTU tile uses 1 decimal, Hz 3. R list axis uses registry precision. Separate ListViewGraphs uses toFixed branches (1 for NTU/AU/temperature/pH/mg/L, 2 for Bar/L/min/gpm/mS/cm/S/cm). Do not generalize this to every chart. Keep full precision until formatting.
- R vCalc has pairwise functions. D baseValue reverses the multiplier or divisor, °F uses (x−32)×5/9, then convertMeasure applies the destination formula. Multi-unit bound edits truncate to registry precision except Bar and PSI use 2, mL/min 0. Single-unit values retain entered precision. R scalingSteps lacks mL/min. D settings adds 1, TilePlot uses fallback 1. Shared coefficients recur in settings initial bounds, inverse conversion and projection, plus R margins. Consider one verified definition per unit with separate precision by use. Compare round trips, negative values and offset vs absolute conversions first.
- INIT_UNITS, INIT_IS_CUST_SC and INIT_SC_RANGES store unit selection, manual flags and per-tab per-unit limits. TEMP overrides legacy TMP, pH/PH aliases coexist. Empty bound → null, invalid fields fall back individually on D reload (Q16). D inputs use steps, no universal hard physical limits. See [settings record](../architecture.md) and [autoscaling](autoscaling.md).
- R setZeroHandlers.offsetStructureByParamId defines **different command bounds/defaults**. TMP 0…60/20, PRS −200…4000/0, FLW 0…60/0, EC 0…200/1, PH 2…12/6, TURB1–3 0…6000/0, TURB4–6 0…3/0. These values do not establish validated hardware limits. No offset change authorized.
- PRS_MEAN and FLW_MEAN drive primary readings. Preserve original, compensated and statistics fields independently. Both implementations convert FRQ using the pressure/flow choice despite Hz labeling (Q17). Keep indicators unscaled.

## Alerts and exports

R AlertsPage matches prop and valueType, copies definition units and default value. AlertsDetailsThresholds reads `units[0]` with step fallback 1. It does not apply the commented scale limits. A string instead of an array would expose its first character. Save uses numeric input, copy forwards values. ThresholdAlert passes **both** threshold value and payload[prop] through the display converter as though in the same base unit. AlertsView also converts thresholds. D has highlights, no M29 unit adapter.

**Q22** The EC path assumes mS/cm. A µS/cm threshold passed as mS/cm would differ by 1000. Flow assumes L/min and offers only L/min, mL/min and gpm. A different rate unit on the definition has no supported mapping. Actual server labels, the unit of saved numbers and event payloads are unavailable here. Preserve all values and request sanitized matching examples before any correction. No conversion based on PSID.

Telemetry and recording downloads save server blobs, with no selected display unit in the query or local rounding. File extensions do not establish content. Older CSV helpers are separate. See [API review](api-review.md) and Q09/Q13.
