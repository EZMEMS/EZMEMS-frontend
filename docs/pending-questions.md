# Pending decisions

The [decision record](decisions.md) governs implementation. Capture evidence using the [owner checklist](manual-verification.md). Track server follow-up under [B01–B09](backend-todos.md).

| ID | Remaining evidence or owner choice | Recommended interim behavior |
|---|---|---|
| Q04 | Upstream spectrum offsets and baseline examples | Keep deferred under D13 and D61. |
| Q05, Q15 | Deployed controller and firmware set, insertion, masks, BOARD_STATUS veto, stale discoveries and directory removals | Keep D23/D63 checks and preserve offline history. Require model-specific evidence before adding vetoes. |
| Q10 | Original Chrome captures, scaling, viewport and acceptable differences | Compare the same data at 100% with the M28 gallery, then the actual panel settings. |
| Q11, Q22 | B03/B05/B09. Confirm nested fields, disabled rows, save response, delivery scope, event identity, timestamp, EC and flow units | Retain full definitions and top-level psid 2 only at serialization. Convert display values once. Keep the repaired property-based NTU offset control. |
| Q13, Q25 | B06. Export columns, range edges, resets, same-time conflicts, cross-channel alignment, aggregate overlaps and actual TEMP population field | D43–45 settle UT64, limit scope, processing ownership and multi-property reads. Keep originals, preserve both clocks and do not infer a count from missing TEMP_COUNT. |
| Q14 | B07. Terminal codes and session survival on restart | Keep bounded backoff and current explicit denial handling. No speculative session renewal. |
| Q16 | Confirm saved static mode and deliberately blank bounds on reload | Retain D24 mode restoration and current valid-bound fallback. TEMP identity is settled. |
| Q17 | FRQ scaling despite Hz label and compact spectrum navigation | Preserve reference scaling and navigation pending matched examples. D72 settles Grid-only highlighting. |
| Q31 | Alternate-unit command strings, positive acknowledgements, final timed writes, ABS completion and closing during priming | Retain D63–64 behavior. Stop scheduled work on close or ambiguity. No automatic retries. |

## Closed product choices

- Q01, Q28–30 follow D53–54 and D60–61. Q02–03, Q12, Q19–21 and Q26–27 follow D11–12, D18–20, D41 and D49–50. Numerical gap times remain provisional.
- Q06–07 and Q24 follow D70–71, including exclusion of SoftParams. Q08–09 and Q18 follow D65–69. Server preservation, label limits, recording scope, ZIP and export evidence remain [manual gates](manual-verification.md).
- Q23 is implemented. Labels, markers and Board alerts load with their consuming workflows. No additional global startup calls.
