# Reference pipeline

[Inventory](transformation-inventory.md) · L identifiers refer exclusively to rewrite-reference 074105b. This is static source evidence for the on-premises branch. Arrows show possible paths, not synchronization guarantees.

```mermaid
flowchart TD
  Boot["L001 L192 session"] --> WS["L009–12 socket pair"]
  Dir["L006–07 directory"] --> Poll["L011–12 polls"]
  WS --> Poll --> Reports["L013–19 board merge and nested scans"]
  Reports --> Tree["L020–25 hierarchy and selected refs"]
  Tree --> Sub["L026–28 subscription and reset"]
  WS --> Sub --> Live["L029 JSON and selected ID"]
  Live -->|alert| Alerts["L144–48 maps and toast"]
  Live -->|propNames| Fan["L030–33 spread and prepend per property"]
  Fan -->|elapsed UT64| Batch["L034–41 filter sort and optional mean"]
  Batch --> Raw["sensorDataRef newest first"]
  Raw --> Format["L042–52 trim copy and convert"]
  Tree --> Back["L054–59 all-property backfill"]
  Raw --> Back
  Back --> Whole["L060–63 whole history and gaps"]
  Whole --> Raw
  Whole --> F["formattedSensorDataRef oldest first"]
  Format --> F
  F --> Tiles["L078–89 grid or compact"]
  F --> Hook["L071–77 chart hook"]
  Static["Selected range and tab cache"] --> Hook
  Hook --> Charts["L090–117 single list or NTU"]
  F --> Spectra["L118–138 spectrum"]
  Static --> Spectra
  Raw --> ACC["L174–76 model"]
```

## Startup, reports and selection

Webpack supplies variant and environment constants. App initialization constructs alias and graph registries and reads defaults. L190–192, L001–005 and L185 distinguish build, module and render work. WSMgr is outside the selected route. Telemetry hydration depends on token and location. The seven sequential reads in L006 include recording metadata, assets, boards, types, alert definitions, accounts and labels. A separate hierarchy list excludes unassigned stations. Its nodes are decorated with parent, permission and child information by repeated searches.

A configured 5 s poll serializes filtered IDs when eligible. Report IDs lose a leading sn, become uppercase and replace hyphens with underscores. Two passes merge fields by ID then raise or initialize aggregate UT64 from receipt ts. This is a **connectivity-only mixed clock**. The tree evaluates ts while the status effect in L053 tests the merged UT64 for the selected ref, then insertion and sensor data. A report can produce inconsistent statuses. The outer loop in L016 ignores its key, redoing the complete inner pass, including resets, ghost checks, GPS/sensor objects and revision publication. With zero keys the loop body never runs. A report updates the hierarchy and last-message ref. Selection holds a separately looked-up report, so freshness of every field on that ref cannot be assumed.

Clicking a new ID changes refs before marker and threshold reads resolve. L024–026 then publish the selected group and metadata. No selection generation is checked there. A changed board clears arrays, watermark map and sensor pointer. A same-ID descriptor change does not. Sensor replacement in a report is not an independent stream reset. The socket subscription effect depends on board ID and refresh, independently resets the pending map, and waits in 5 s increments if necessary. A qualifying unclean 1006 close reinstalls the live message handler and refreshes selection. The corresponding new connectivity socket has lifecycle handlers but no visible replacement message handler (L028).

## Live and backfill

1. L029–033 parses one envelope and selects telemetry ahead of alerts. A normalized selected-board match is required. Each name creates a shallow full-row spread `{propName, ...data, BOARD_ID}`. An unexpected singular key could overwrite the first field by spread order. The buffer receives the previous stored time but does not use that argument. Unknown names can enter pending storage before L037 filters them.
2. Each pair has a newest-first pending array. Reject nonfinite device times, absent boards and nonincreasing pending times. A later arrival releases a batch after at least max(100 ms, periodMs/1000) with the reviewed common defaults. No elapsed wall-clock flush exists. When the period exceeds 100 s, the handler passes an averaging flag. No independent per-property averaging preference path was found.
3. L034–045 sets the update time from the first batch row, regroups rows, checks the stored head and independent high-water mark, rejects old, expired or repeated device times and sorts survivors descending. The optional mean uses **every numeric key on the first survivor**, including timestamps, metadata and measurements of other properties. Only the result enters storage. High water still references the actual newest accepted time. The update timestamp is taken before this filtering.
4. Each batch trims all stored tails against its update time. ABS, T90 and UV have a three-minute minimum. Every formatted array is filtered, then the dictionary is copied. A changed serialized units key rebuilds all streams from reversed copies. Otherwise each touched filtered array is copied again before chronological appends. L046–052 supplies presentation fields. No incremental scalar gap builder here.
5. Independently L054–063 gets all properties using the selected group ID and rolling bounds or global static dates. The response guard compares normalized board IDs. Live history concatenates existing rows before downloaded ones, so first-by-UT64 retains stored rows. Global static mode uses only the response. The whole-data processor copies and tags rows, sorts, trims against the greatest head with a wall-clock fallback, reverses and formats. It replaces refs and publishes dictionaries in state. The separate pending map is not reconciled at merge. An averaged stored time may differ from the original observation in history.

## Controls and historical requests

- **Two mode flags.** UserContext starts global staticMode false. TelemetryTab has local isStaticTime initialized from storage. Filter buttons update both. History from AllParams changes the tab to list and local mode. The global request effect depends on selected board, query bounds and period, not mode alone. Returning to live clears applicable zoom and reconnects the chart hook to formatted refs. No unconditional backfill on that toggle or static-mode rejection in the live handler is visible.
- **Period and units.** L065–070 and L186 update refs, global bounds and display defaults. A period change can start backfill while pending rows survive. L064 runs the entire processor without retention on a units action. This does not update the processor's private serialized key, so a later live flush can reformat again. Bounds and display-unit changes are distinct from wire-level conversion.
- **Selected history.** Single, list and NTU groups pass an sn-prefixed selected report ID, local dates as epoch milliseconds, tab properties and the shared download state. L071–077 skips an open date picker. An exact board/range hit covering every name reprocesses the whole cached dictionary. A miss requests the tab names, shallow-merges equal-range properties, and unions requested names. Coverage records requests, including potentially empty properties. Units, markers, conversion revision and tab changes can rerun the effect. Cleanup suppresses publication without aborting fetch. Day difference selects the time format.
- **Whole-data gaps.** For missing scalar values L062–063 marks the preceding, missing and following points for a dashed line, adding placeholder values only between finite endpoints up to 90 s apart. An absent timestamp by itself produces no row. Channel gaps are a separate computation.

## Visual consumers

| Family | Actual data path |
|---|---|
| Grid and compact L078–089 | Both read formatted refs, including when local history controls elsewhere have selected a range. Neither invokes the selected-range hook directly. Both require connected status and present a list history action otherwise. Grid scalar tiles remain allowed even without rows. TEMP and compact scalar locks depend on data presence. Lock content may include synthetic display text. TEMP reverses the series, keeps newest per epoch bucket and unshifts into display order. Other areas receive full retained arrays. |
| Single L090–099 | Hook series, selectable margins and cached domain, numeric live axis vs historical categories. Pressure/flow add MAX, MIN and UNFILTERED. Hover and constant tooltips differ. Brush end supplies visible primary value and time but the additional-data payload still uses the series tail. Reload turns selected indices into Moment bounds. |
| List L100–112, L188, L200 | Filter by variant parameter list, merge points by time before legend filtering, sort, carry absent keys and seed from shifted values. Equal-time spreads overwrite shared metadata. Build finite value sets before live clipping. Group by tab and retain axis widths. Legend availability requires original rows. The constant tooltip uses original latest values with a possibly zoomed timestamp. |
| NTU L113–117 | Two 90° properties, one backscatter and three direct properties receive separate graphs with per-trace tooltip state, live or static axis, dotted and placeholder series, independent domains and markers. No active group brush established. |
| Spectrum L118–138 | Grid and compact concatenate latest UV and numeric arrays with null templates. Compact hides labels and its changeTab argument is unused. Full view has a separate download path described below. |

### Spectrum detail

Live effects check the last updated property and current mode. They normalize by **channel position and null padding**, without numerical rescaling of intensities. Independent latest UV and numeric observations can have different times. Full histories are also walked into channel → timestamp → measured/reference/placeholder objects. Each channel belongs to one source array. Map values are sorted by time, with placeholder carry between finite readings at most 180 s apart. Repeated timestamps overwrite measured values within a channel. The reference slot starts null.

Static coverage checks the primary property only. A miss requests primary plus UV. The hook maps raw result arrays directly through the formatter, bypassing the generic history normalizer. It sorts the union of timestamps and chooses the latest timestamp of the prior or first nonempty channel. Empty-valued slots can exist even when the selected property is missing. Exact-time lookup uses placeholder before measured. Selecting a time recomposes the snapshot without sorting again. Channel buttons and area clicks select a series. Static line clicks and ruler movement update time. Drag scans projected union times and searches the selected series. See [Q01 trace](measurement-traces.md).

## Other consumers

L139–143 transform marker ISO dates, stack coincident markers, snap drag locations and refetch after confirmation. L144–152 consume alerts supplied by the server. Threshold controls join definitions by prop and valueType. No client raw-stream threshold comparator was located. Alert persistence and temporary highlight lifetime differ. L153–171 and L194–195 distinguish recording metadata, range links, server exports and local test-text backups. Recording selection can set list dates. The recording list sorts the supplied array in place. Its query and station filter block is commented out.

L172–184 cover the conditionally mounted detail panel, raw ACC orientation, offset inputs, geo popup and independent 60-point device diagnostics. L196–199 include countdown and offset timers and alternate tree badges. These branches are described from source only. No device action or file generation was exercised.
