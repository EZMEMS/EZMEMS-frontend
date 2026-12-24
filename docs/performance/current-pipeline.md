# Phase 7 destination pipeline

[Inventory](transformation-inventory.md) · D identifiers refer to e985894. This describes production call sites separately from test and adapter surfaces.

```mermaid
flowchart TD
  Init["D001–22 profile, bootstrap and settings"] --> Session["D031 session and selected-board store"]
  Session --> Channels["D026–30 generation-guarded channels"]
  Directory["D051–58 hierarchy"] --> Poll["D034 D040 ID polls"]
  Poll --> Channels
  Channels --> Reports["D042–48 receipt merge and expiry"]
  Reports --> Directory
  Directory --> Select["D037 reset and subscribe"]
  Select --> Channels
  Channels --> Live["D036 live branch"]
  Live -->|alert| Highlight["D049 pair timer"]
  Live -->|subscribed board| Gate["D075 D059 mode, generation, names and clocks"]
  Gate --> Append["D066–68 pending then raw and display"]
  Append --> Format["D023–24 D078–81 means and Point"]
  Select --> Back["D095 live backfill"]
  Back --> Merge["D060–61 D069–71 combine and sort"]
  Merge --> Format
  Format --> Windows["D062–65 per-property windows"]
  Windows --> Notify["D033 changed snapshot"]
  Highlight --> Notify
  Notify --> Area["D093–98 React selectors and ChartArea"]
  Windows -->|D076 reference arrays| Area
  Static["D094 range lease"] --> Cache["D085–91 sorted and formatted cache"]
  Cache --> Area
  Area --> Tiles["D101–114 grid or compact"]
```

## Initialization and status

Vite selects one variant and a separate brand. Module evaluation constructs graph order, parameter inverses, units, tabs and dictionary defaults. This work is distinct from build configuration (D118–120). The application bootstrap obtains session and sensor-type data. WSMgr owns settings and creates a session for the current authentication adapter and session ID. Each session owns one telemetry store with board-scoped retention and two channel machines.

D026–041 guard async completions, decode text frames, reject malformed/error payloads and reattach callbacks on replacement. A 15 s handshake deadline, jittered retries starting from a 1 s base capped at 30 s, stable-open reset after 30 s, network changes and visibility checks affect frequency. No per-sample retry. An active subscription is restored on open. Losing it clears pending batches. Deselecting a subscribed board restarts the live channel because there is no unsubscribe frame.

D051–058 load assets and stations concurrently and project a tree. Directory IDs include unassigned boards. IDs from fresh-enough reports within one week can become extra stations unless previously listed. Valid polling IDs are compared in order and sent on open/change and every 5 s while eligible. D042–048 merge fragments by exact board ID, skip older finite receipt times, preserve the original wire when possible and separate sensor insertion, status and server freshness. Invalid nonempty frames with no valid rows are ignored. An empty valid snapshot clears current rows. A new snapshot can omit a previously known board. The nearest 120 s receipt deadline drives a rescan independent of incoming traffic.

A changed SENSOR_ID cancels pending commands for the requested board. It does not partition history or clear the stream on the same board. Loss of eligibility never removes the history selector. The command gate also checks polling membership, two open channels, identity validity and authorization. Command infrastructure is present, with no Phase 7 offset dispatch from tiles.

## From selected board to displayed point

1. **Selection D037, D072.** Exact changed string ID clears the stream map, increments generation and resets update metadata. The session sends or remembers a board request. ChartArea independently starts one rolling backfill per live descriptor. A later frame for the same ID has no server-echoed selection generation.
2. **Admission D028, D036, D059, D075.** A decoded frame with a truthy propNames goes through the subscribed-board test. The reducer requires live mode, selection and matching generation. A Set removes duplicate names. Each known property becomes a distinct Sample referencing one parsed wire. A finite numeric UT64 within safe magnitude is required for ordering. ts is retained as received, including absence. Neither clock is substituted.
3. **Pending D023, D063–067.** Enforce board cutoff, stream high water and increasing pending device times. Latch a rule when the batch starts. Compute interval = periodMs / targetPoints. Mean mode applies only if interval exceeds bufferMs. Otherwise flush all raw points when span reaches bufferMs. The first-to-current UT64 span controls release. No wall timer drains a quiet tail.
4. **Flush D024, D068, D078–081.** Filter contributors before the cutoff if needed. Append every retained raw sample. Emit one display wrapper per raw sample or one for a completed mean. Mean fields must exist on the newest wire and have finite numeric inputs throughout. Missing contributors produce null, leading to NaN for invalid scalar projections. An absent newest field is omitted. The newest sample supplies identifiers, both clocks and indicator. The measurement dictionary stays in base units. Projection converts once per output field. ACC bypasses scalar conversion.
5. **Prune D062–065.** Every flushed property scans all streams using the board maximum and each stream's period or minimum retention. Clear expired slots, occasionally compact backing arrays, trim old pending members and invalidate the point vector when display changes. High water can outlive an empty window. Normal appends do not rerun historical gap annotation.
6. **Publish D033, D076, D096.** Fold all listed properties before comparing the final state identity. One live action yields at most one store notification. Pending-only mutation can produce none. Arrays are materialized lazily from display wrappers then shared until invalidated. A missing stream returns a newly allocated empty array that the hook omits.

## History, overlap and controls

| Trigger | Observed work |
|---|---|
| Live start, board, period, return from history | D093–095 take wall-clock end and start = end − period in ms. Request all 15 telemetry keys with configured limit 1000. Active descriptor depends on session, generation, owner, board and rolling period. Tab switching alone does not change that live descriptor. Cleanup cancels pending transport and guards completion. |
| Live response | D085–087 validate envelope and project requested arrays. D060–061 wrap rows by dictionary key, reject mismatched board/time, descending sort, compact equal times keeping first. D069–071 index existing raw, reformat shown points, close overlapping pending prefix unaveraged, skip history times already present in raw, rebuild sorted windows, annotate gaps, prune and publish. No history mean pass. |
| Static mode | D019 and D072 clear live streams on mode change. The subscription may remain open and frames still parse. Reducer skips live mutation. Static history uses hook-owned leases, not the store's alternate static history action. There is no live stream accumulation for later resume. |
| Static range, property or board | The lease key includes board, explicit epoch bounds, limit and property names. D088–090 check equal non-property range plus coverage. Pending jobs share exact keys. Last release aborts unfinished work. Cache eligibility requires every requested property nonempty and no input rows lost. At most eight entries with 30 s freshness checked during subsequent acquisition. |
| Static render | D091 and D096 use a WeakMap keyed by sorted row-array identity, with unit object and rule reference checks. A miss formats chronologically and annotates gaps. A hit returns the same Point array. It does not bypass the hook's property loop on memo invalidation. Grid and compact share one selection reference. |
| Date edits | D099 transforms local date strings and epoch bounds. A changed dates object while static triggers refresh and clears pending state, advancing generation. Cleanup suppresses obsolete results. D092 selects longer labels for a local-adjusted span of at least two days. |
| Unit or scale edits | D008–019 separate application settings, temporary values and stored defaults. Conversions and truncation for edited range bounds are independent of sample values. A new units object causes D074 to rebuild all retained display points from original or averaged values and reapply gaps. Static formats miss on new units identity. Unit changes alone do not change HTTP keys. |
| Period edits | Convert seconds to milliseconds, prune existing windows and change live request bounds. Period changes alone do not reset generation or every pending batch. The next policy calculation uses the current period. The three spectrum properties have a 180 s retention floor. |
| Averaging edits | D020–022 compile the [dictionary](../averaging-defaults.json) with validated sparse localStorage overrides. The session exposes rule reads. No mounted editor/setter call found. A matching storage event replaces the rules without directly notifying React. In-flight pending rules remain latched, future batches use current rules, past means are not recomputed. Tile bucket settings become visible on a subsequent hook read. |

## Final consumers and boundaries

D097 calls the chart hook before gating offline, loading, failure or empty output. A selected disconnected board can therefore cause query work behind a placeholder. The tile History action selects static list. A connected grid or compact view can consume selected static history. Grid maps streams to memoized items and separately selects temporary board/property alerts. Compact passes tail objects and omits plot and alert subscriptions. D105–114 handle readings and chart generation, detailed in [rendering](render-pipeline.md).

Single, list, grouped and spectrum tabs already select data, transform rows and render controls, but their main chart bodies are empty. ABS slots receive points and expose channel counts only. No range join, interactive brush, marker management, threshold editor, model rendering, recording UI or full spectrum rendering consumes those datasets here. D049 records alert presence for 15 s and forwards the event to optional listeners. It does not compare telemetry against limits.

D115–117 request server-produced files separately, without reusing plotted arrays. Generation guards affect download status. No abort signal is passed through this download service. Recording download is an adapter surface. Directory preferences persist a handle separately, without a telemetry backup schedule.
