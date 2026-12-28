# SoftParams and calculations

Owner term **SoftParams** means user-defined calculated parameters. Externally configurable formulas are preferred where appropriate. No formula engine or new service is approved.

## What exists

- Reference cfg/common.env sets SHOW_SOFT_PARAMS false. Telemetry, DefSettingsMenu and tab, grid, compact and legend filters use flags and component dependencies. The eval calls read build expressions. No active user-expression evaluator, persisted formula service or confirmed customer-specific production formula found in the reviewed paths. Brand assets and backup branches do not establish a calculation rule.
- DeviceManager → DvcMngrRightSide shows SoftDocStCreationModal from monitoring mode. The normal edit trigger is commented and monitoring starts off. An older details component can toggle it. Reachability remains Q07.
- The wizard selects boards and a name, edits local SoftParams with name, unit from vCalc keys, REAL_PARAMS, FORMULA (initially R1), alarms and fixed scale options. It maps RP_KEY to BOARD_ID and PROP_NAME and logs SOFT_DS_NAME and SOFT_PARAMS with a request TODO. No completion request found.
- FormulaEditor and utils/softParamFormulaValidator.js check R1–R3 against selected inputs, decimals, spaces, parentheses and binary +, −, ×, ÷ (ASCII operators). Balance and adjacency checks reject unary minus. Syntax checks do not compute results, validate dimensions or prevent zero division. Multi-board live inputs conflict with one active board.
- Destination registry carries unit names for TDS, ORP and FC. No corresponding active metric subscriptions, wizard or formula processing found. The [averaging dictionary](../averaging-defaults.json) controls named fields and mean/raw policy, with no arbitrary expressions. Arithmetic means, latest TEMP bucket and incoming PRS_MEAN/FLW_MEAN have distinct semantics.

## Legacy candidates, unvalidated

Reference utils/converters.js vCalc mixes conversions with derived estimates. Preserve as evidence only.

| Key | Inputs and expression | Concern |
|---|---|---|
| ppm / TDS | EC × 1000 × (0.6 + 0.1 × ln(EC)), inner expression uses JS falsy fallback 0 | Zero can produce 0 × −Infinity. Negative EC is outside log domain. |
| mV / ORP | 1450 − 59 × PH − 1000 × C, C starts at 0.2, adds .05 below EC 500, subtracts .05 above 2000 | EC scale undocumented for these breakpoints. |
| mg/L | Clamp 0.01 × (EC−850) / (1 + 10^(PH−7.5)) to [0.1,5] | Comment refers to total chlorine and µS baseline. FC/TC labels and scale disagree. |

convertMeasure calls derived functions with unary-plus scalar input while mV and mg/L expect an object containing EC and PH. This cannot supply both operands. Do not promote these helpers into verified unit conversions or infer a calibration from their constants.

## Design option Q24

Reuse input binding and editor concepts. Keep approved calculation definitions versioned and build-selected by customer, independent of branding. Distinguish user saved expressions from system defaults. Before adoption require validated input units, output quantity, sensor and board scope, device-time alignment, maximum age, missing input behavior, calculation order relative to averaging and reference outputs. Averaging a nonlinear result and evaluating averaged inputs can differ.

A future shared mechanism could validate a bounded expression grammar, allowed functions and typed dependencies, reject cycles and unknown names, limit depth and work, and propagate missing or invalid results with provenance. No dynamic JavaScript, side effects or implicit access to other streams. Test nonfinite math, denominator zero, reset, skew, visibility changes and reproducibility between live and history. Keep a hidden source active only while needed. Do not wire formulas into thresholds, commands or exports without separate evidence.
