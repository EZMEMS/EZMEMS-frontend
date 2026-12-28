# Module boundaries for review

Preserve recognizable directory and feature organization. Names below illustrate responsibilities, not a proposed bulk rename. Use the [domain glossary](../design/domain-glossary.md) and [naming review](../design/naming-review.md). Start with functions and one session owner. Split files only where responsibilities actually separate.

| Proposed location | Responsibility | Boundary |
|---|---|---|
| config | Build profile, metric definitions, units, customer policy and capability selection | APP_VARIANT omitted for NTU or Absorbance for ABS. Independent brand. No runtime config service. |
| svc/session, svc/placeApi, svc/boardApi | Bootstrap, Places and Board membership adapters | Existing endpoints, placeholder authorization, response envelopes and ID casing. Separate directory from discovery. |
| svc/socketSession | Two socket lifecycles, status and command guard, selected source and alert events | Session owns callbacks and cancellation. No UI or chart work. |
| svc/history | Query serialization, range validation, shared requests and bounded reuse | Preserve get and download contracts. Downloads bypass plotted data. |
| utils/telemetry | Decode Message, validate and route Samples, retain observed windows, compute requested numerical results | Pure operations where possible. Clock and timer supplied by session. No React, SVG or chart dependencies. |
| utils/presentation | Time domain, visual sampling, gaps, unit projection, precision and scales | Accept explicit evidence and policies. No HTTP or subscriptions. |
| utils/hooks and context | useSeries, useReading, settings and session ownership | Reuse stable snapshots. Avoid passing the entire telemetry state through context. |
| components/Telemetry and HierarchyTree | Existing layouts, controls, chart adapters and StationTree | React owns interaction. No second copy of numerical history. |

### External to internal

Adapters unwrap HTTP data where applicable. Connectivity sends `[]` and receives boardInfo. Live selection sends `{boardId}` and receives BOARD_ID, propNames, UT64, ts and metric fields. History routes by results keys even when a row contains other values. Keep exact original field names on the wire. Preserve any required legacy fields only within their transport adapter. Read TMP solely for legacy preferences.

### Illustrative TypeScript

These declarations show a possible public surface. Metric would derive from the verified API dictionary. An admitted Sample refers to evidence with a valid device time. A Message can also be a non-sample status or alert. A missing scalar is explicit. Optical channels are separate fields. A Point carries provenance without retaining its entire source object graph.

```ts
type BoardId = string
type Metric = keyof typeof metricDefinitions
type Mode = "live" | "history"
type Message = Readonly<Record<string, unknown>>
type Interval = Readonly<{ from: number, to: number }>
type Source = Readonly<{ boardId: BoardId, generation: number }>
type Sample = Readonly<{
  source: Source
  metric: Metric
  deviceTime: number
  receivedAt?: number
  msg: Message
}>

type Evidence =
  | { kind: "observed" }
  | { kind: "mean", support: Interval, count: number }
  | { kind: "server", resolution: "unknown" | "raw" | "reduced", support?: Interval }

type Point = Readonly<{
  deviceTime: number
  receivedAt?: number
  value: number | null
  evidence: Evidence
}>
type Series = Readonly<{
  source: Source
  metric: Metric
  field: string
  points: readonly Point[]
}>
type Request = Readonly<{
  source: Source
  mode: Mode
  metric: Metric
  field: string
  window: Interval
  output: "latest" | "statistics" | "series"
  ruleRevision: number
}>
type Snapshot<T> = Readonly<{
  revision: number
  coverage: "loading" | "complete" | "partial" | "unknown" | "failed"
  value?: T
}>
interface Subscription<T> {
  read(): Snapshot<T>
  subscribe(changed: () => void): () => void
}
interface Telemetry {
  select(boardId: BoardId | null): Source | null
  receive(source: Source, msg: Message): void
  series(request: Request & { output: "series" }): Subscription<Series>
  latest(request: Request & { output: "latest" }): Subscription<Point>
  statistics(request: Request & { output: "statistics" }): Subscription<Statistics>
  dispose(): void
}
interface History {
  load(query: Query, signal: AbortSignal): Promise<HistoryResult>
  dispose(): void
}
type Bridge = Readonly<{ fromIndex: number, toIndex: number, style: "solid" | "dashed" }>
type HeldChannel = Readonly<{ channel: string, lastValid: Point, ageMs: number }>
declare function bounds(series: readonly Series[], window: Interval, policy: ScalePolicy): Bounds
declare function bridges(series: Series, policy: GapPolicy): readonly Bridge[]
```

Query, HistoryResult, Statistics, Bounds, policy types and metricDefinitions stand for the relevant typed contracts. Query uses only existing wire selectors. HistoryResult records coverage and resolution separately. Series holds numeric observations in one defined unit. For a mean the time pair belongs to the representative Sample, with separate support. The renderer alone combines geometry with Bridge and held-state annotations. No statistical method accepts a bridge.

Construct stable requests outside hot render paths. Read returns the same snapshot identity until its result changes. Subscribe acquires demand and its cleanup releases it. Use a separate status subscription for the tree and synchronous checks at command execution. Retain existing session recovery and generation safeguards after contract tests. No framework-wide event bus or separate service per Metric is required.
