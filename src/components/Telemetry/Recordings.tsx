import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useMetadata } from "../../utils/hooks/useMetadata";
import { post, catalog, type Recording, type Id, type Label } from "../../svc/metadata";
import { activeBoards, display, inside, interval, localTime } from "../../utils/intervals";
import type { Domain } from "../../utils/chartPresentation";
import type { PlaceNode } from "../../utils/hierarchy";
import { Feedback, Modal, colors } from "../Metadata";
import useTelemetryDownloader from "../../utils/hooks/useTelemetryDownloader";
import { DownloadStatus } from "./DownloadStatus";

type Action =
  | { kind: "start" }
  | { kind: "add"; dates: Domain }
  | { kind: "stop" | "delete" | "edit"; record: Recording };
type State = ReturnType<typeof useMetadata<Awaited<ReturnType<typeof catalog>>>>;
type Props = {
  board: string;
  root: PlaceNode | null | undefined;
  extra: string[];
  view: (board: string, dates: Domain) => void;
  children: ReactNode;
};
const Context = createContext<{
  state: State;
  board: string;
  enable: (enabled: boolean) => void;
  open: (action: Action) => void;
  view: Props["view"];
} | null>(null);
export function RecordingProvider({ board, root, extra, view, children }: Props) {
  const [enabled, enable] = useState(false);
  const [action, set] = useState<Action>();
  const state = useMetadata(catalog, enabled);
  function open(next: Action) {
    enable(true);
    set(next);
  }
  const close = () => {
    if (!state.busy) set(undefined);
  };
  return (
    <Context.Provider value={{ board, state, open, view, enable }}>
      {children}
      {action && (
        <Modal
          title={
            {
              start: "Start recording",
              add: "Add to recordings",
              stop: "Choose type of recordings you want to stop",
              edit: "Edit recording",
              delete: "Delete recording",
            }[action.kind]
          }
          close={close}
        >
          <Feedback state={state} />
          {state.data && (
            <RecordingForm
              key={state.revision}
              {...{ board, root, extra, state, action }}
              close={() => set(undefined)}
              labels={state.data.labels}
            />
          )}
        </Modal>
      )}
    </Context.Provider>
  );
}
export function AddRecording({ dates, disabled }: { dates: Domain; disabled: boolean }) {
  const ctx = useContext(Context);
  return (
    <button
      aria-label="Add recording"
      disabled={disabled || !ctx || (ctx.state.busy && !!ctx.state.data)}
      onClick={() => ctx?.open({ kind: "add", dates })}
    >
      <TelemetryIcon name="recording" />
    </button>
  );
}
function RecordingForm({
  action,
  state,
  labels,
  board,
  root,
  extra,
  close,
}: Pick<Props, "board" | "root" | "extra"> & {
  action: Action;
  state: State;
  labels: Label[];
  close: () => void;
}) {
  const rec = "record" in action ? action.record : undefined;
  const [devices, choose] = useState([board]);
  const [name, setName] = useState(
    () =>
      rec?.name ?? "Rec_" + localTime(Date.now()).slice(0, 16).replace("T", "_").replace(":", "-"),
  );
  const [text, setText] = useState(rec?.description ?? "");
  const [label, select] = useState<Id | null>(rec?.label?.labelId ?? null);
  const [child, pick] = useState<Id | null>(rec?.label?.sublabelId ?? null);
  const options = labels.find((l) => l.id === label)?.subLabels ?? [];
  function submit(body: object) {
    void state.save((ctx) => post(ctx, `/api/recordings/${action.kind}Recording`, body), close);
  }
  const range = action.kind === "add" ? action.dates : null;
  function save() {
    const description =
      text ||
      (rec
        ? ""
        : range
          ? "Recording for " + board + ". From " + display(range.from) + ", to " + display(range.to)
          : "Recording for devices: " +
            devices.join(", ") +
            ". From " +
            display(Date.now()).slice(0, -3));
    const fields = { name, description };
    if (rec)
      return submit({
        recordingId: rec.id,
        ...fields,
        ...(label !== (rec.label?.labelId ?? null) ? { label_id: label } : {}),
        ...(child !== (rec.label?.sublabelId ?? null) ? { sub_label_id: child } : {}),
      });
    submit({
      boardIds: devices,
      ...fields,
      ...(label !== null ? { label_id: label } : {}),
      ...(child !== null ? { sub_label_id: child } : {}),
      ...(range
        ? {
            startedAt: new Date(range.from).toISOString(),
            stoppedAt: new Date(range.to).toISOString(),
          }
        : {}),
    });
  }
  const checkbox = (id: string) => (
    <label key={id}>
      <input
        type="checkbox"
        checked={devices.includes(id)}
        disabled={id === board}
        onChange={(e) =>
          choose(e.target.checked ? [...devices, id] : devices.filter((d) => d !== id))
        }
      />{" "}
      {id}
    </label>
  );
  const tree = (node: PlaceNode): ReactNode => (
    <details open key={node.id}>
      <summary>{node.name}</summary>
      {node.children.map((n) => ("children" in n ? tree(n) : checkbox(n.id)))}
    </details>
  );
  return (
    <fieldset disabled={state.busy}>
      {action.kind === "delete" ? (
        <>
          <p>
            Delete {action.record.name} for{" "}
            {action.record.boardId ?? action.record.boards.map((b) => b.boardId).join(", ")}?
          </p>
          <footer>
            <button onClick={close}>Cancel</button>
            <button
              className="danger"
              onClick={() =>
                submit({
                  recordingId: action.record.id,
                  boardIds: action.record.boardId
                    ? [action.record.boardId]
                    : action.record.boards.map((b) => b.boardId),
                })
              }
            >
              Confirm deletion
            </button>
          </footer>
        </>
      ) : action.kind === "stop" ? (
        <>
          <p>{action.record.name}</p>
          <footer>
            <button
              onClick={() =>
                submit({ recordingId: action.record.id, boardIds: activeBoards(action.record) })
              }
            >
              The whole bundle
            </button>
            <button onClick={() => submit({ recordingId: action.record.id, boardIds: [board] })}>
              Currently selected
            </button>
          </footer>
        </>
      ) : (
        <>
          {range && (
            <p>
              {board} · {display(range.from)} – {display(range.to)}
            </p>
          )}
          <label>
            Recording name
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Description
            <textarea value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <label>
            Label
            <select
              value={label ?? ""}
              onChange={(e) => {
                select(labels.find((l) => String(l.id) === e.target.value)?.id ?? null);
                pick(null);
              }}
            >
              <option value="">No label</option>
              {labels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          {options.length > 0 && (
            <label>
              Sub-label
              <select
                value={child ?? ""}
                onChange={(e) =>
                  pick(options.find((c) => String(c.id) === e.target.value)?.id ?? null)
                }
              >
                <option value="">No sub-label</option>
                {options.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {action.kind === "start" && (
            <div className="participants">
              {root && tree(root)}
              {extra.map(checkbox)}
            </div>
          )}
          <footer>
            <button onClick={close}>Cancel</button>
            <button className="primary" disabled={!name.trim()} onClick={save}>
              {action.kind === "start" ? "Start" : "Save"}
            </button>
          </footer>
        </>
      )}
    </fieldset>
  );
}

function Elapsed({ from, to }: { from: number; to: number | null }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (to !== null) return;
    const timer = window.setInterval(() => tick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [to]);
  const seconds = Math.floor(((to ?? now) - from) / 1000);
  if (!Number.isFinite(seconds) || seconds < 0) return <>—</>;
  const days = Math.floor(seconds / 86400);
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return (
    <>
      {days > 0 ? days + (days === 1 ? " day " : " days ") : ""}
      {clock
        .slice(clock[0] ? 0 : 1)
        .map((n) => String(n).padStart(2, "0"))
        .join(":")}
    </>
  );
}
export function Recordings() {
  const { board, state, enable, open, view } = useContext(Context)!;
  useEffect(() => enable(true), [enable]);
  const [current, toggle] = useState(false);
  const [search, query] = useState("");
  const [sort, order] = useState("Newest");
  const [label, filter] = useState("");
  const [from, start] = useState(""),
    [to, end] = useState("");
  const transfer = useTelemetryDownloader();
  const { recordings = [], labels = [] } = state.data ?? {};
  const active = recordings.filter((r) => activeBoards(r).includes(board));
  const tag = (r: Recording) => labels.find((l) => l.id === r.label?.labelId) ?? r.label?.label;
  const name = (r: Recording) => tag(r)?.name ?? r.label?.name ?? "No label";
  const rows = recordings
    .filter(
      (r) =>
        (!current || r.boards.some((b) => b.boardId === board)) &&
        (!label || label === String(r.label?.labelId ?? "none")) &&
        inside(Date.parse(r.startedAt), from, to) &&
        [r.name, r.description, name(r)].join(" ").toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => {
      const delta = Date.parse(b.startedAt) - Date.parse(a.startedAt);
      return sort === "Newest"
        ? delta
        : sort === "Oldest"
          ? -delta
          : sort === "A to Z"
            ? name(a).localeCompare(name(b))
            : name(b).localeCompare(name(a));
    });
  return (
    <div className="metadata">
      <Feedback state={state} />
      <DownloadStatus transfer={transfer} />
      {state.data && (
        <fieldset className="entries" disabled={state.busy}>
          {active.length ? (
            active.map((r) => (
              <button
                key={r.id}
                className="danger"
                onClick={() => open({ kind: "stop", record: r })}
              >
                ■ Stop recording{active.length > 1 ? " " + r.name : ""}
              </button>
            ))
          ) : (
            <button className="primary" onClick={() => open({ kind: "start" })}>
              ▶ Start recording
            </button>
          )}
          <footer>
            <input
              type="search"
              aria-label="Search recordings"
              placeholder="Search recordings"
              value={search}
              onChange={(e) => query(e.target.value)}
            />
            <button onClick={state.refresh} aria-label="Refresh recordings">
              ↻
            </button>
          </footer>
          <label>
            <input type="checkbox" checked={current} onChange={() => toggle(!current)} /> Only
            current station
          </label>
          <footer>
            <select
              aria-label="Filter label"
              onChange={(e) => filter(e.target.value)}
              value={label}
            >
              <option value="">All labels</option>
              <option value="none">No label</option>
              {labels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort recordings"
              onChange={(e) => order(e.target.value)}
              value={sort}
            >
              {["Newest", "Oldest", "A to Z", "Z to A"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </footer>
          <footer>
            <input
              type="date"
              aria-label="Recordings from"
              value={from}
              onChange={(e) => start(e.target.value)}
            />
            <input
              type="date"
              aria-label="Recordings to"
              value={to}
              onChange={(e) => end(e.target.value)}
            />
          </footer>
          {!rows.length && <p>No recordings</p>}
          {rows.map((r) => {
            const child =
              labels
                .find((l) => l.id === r.label?.labelId)
                ?.subLabels?.find((c) => c.id === r.label?.sublabelId) ?? r.label?.sublabel;
            const color = tag(r)?.color ?? "";
            return (
              <details key={r.id}>
                <summary>
                  <span style={{ color: colors[color.toLowerCase()] ?? color }}>
                    ⚑ {name(r)} {child?.name}
                  </span>{" "}
                  · {activeBoards(r).length ? "🔴 Active" : "Completed"}
                  <p>{r.name}</p>
                </summary>
                <p>{r.description}</p>
                {r.boards.map((b) => {
                  const { from, to } = interval(r, b);
                  const stop = to ?? Date.now();
                  return (
                    <p key={b.boardId}>
                      {b.boardId} · {display(from)} – {to === null ? "Active" : display(to)}
                      <br />
                      <button
                        onClick={() => view(b.boardId, { from, to: to ?? Date.now() })}
                        disabled={stop < from}
                      >
                        View
                      </button>{" "}
                      <Elapsed from={from} to={to} />
                    </p>
                  );
                })}
                <footer>
                  <button onClick={() => open({ kind: "edit", record: r })}>Edit</button>
                  <button
                    disabled={transfer.isDownloading}
                    onClick={() => void transfer.downloadRecording(r.id, r.name)}
                  >
                    Download
                  </button>
                  <button className="danger" onClick={() => open({ kind: "delete", record: r })}>
                    Remove
                  </button>
                </footer>
              </details>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
