import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { post, type RequestContext } from "../../svc/metadata";
import { markers, persistMarker, type Marker } from "../../svc/markers";
import { useMetadata } from "../../utils/hooks/useMetadata";
import { display, inside, localTime } from "../../utils/intervals";
import { Feedback, Modal, Palette } from "../Metadata";
import { timePercent, type Domain } from "../../utils/chartPresentation";
import "./Markers.css";

const palette: Record<string, string> = {
  Blue: "#5A9DFF",
  Green: "#0FA041",
  Orange: "#FE9F2E",
  Gray: "#7B7B7B",
  Red: "#F84141",
};
function colorFor(m: Marker) {
  return palette[
    Object.keys(palette).find((c) => c.toLowerCase() === m.color.toLowerCase()) ?? "Gray"
  ];
}
type Action =
  | { kind: "create" }
  | { kind: "edit" | "delete"; marker: Marker }
  | { kind: "move"; marker: Marker; ts: number };
type State = ReturnType<typeof useMetadata<Marker[]>>;
const Context = createContext<{
  state: State;
  enable: (enabled: boolean) => void;
  open: (action: Action) => void;
} | null>(null);
export function MarkerProvider({ board, children }: { board: string; children: ReactNode }) {
  const [enabled, enable] = useState(false);
  const [action, open] = useState<Action>();
  const load = useCallback((ctx: RequestContext) => markers(ctx, board), [board]);
  const state = useMetadata(load, enabled);
  const close = () => open(undefined);
  return (
    <Context.Provider value={{ state, enable, open }}>
      {children}
      {action && (
        <Modal
          title={
            {
              create: "Add marker",
              edit: "Edit marker",
              delete: "Delete marker",
              move: "Change marker position",
            }[action.kind]
          }
          close={() => {
            if (!state.busy) close();
          }}
        >
          <Feedback state={state} />
          <MarkerForm {...{ action, board, state, close }} />
        </Modal>
      )}
    </Context.Provider>
  );
}
function MarkerForm({
  action,
  board,
  state,
  close,
}: {
  action: Action;
  board: string;
  state: State;
  close: () => void;
}) {
  const original = "marker" in action ? action.marker : undefined;
  const [date, setDate] = useState(() => localTime(original?.ts ?? Date.now()));
  const [name, setName] = useState(
    () => original?.name ?? "Marker_" + date.slice(0, 16).replace("T", "_").replace(":", "-"),
  );
  const [color, change] = useState(original?.color ?? "Blue");
  const [description, set] = useState(original?.description ?? "");
  const ts = original && date === localTime(original.ts) ? original.ts : Date.parse(date);
  function save() {
    void state.save((ctx) => {
      if (action.kind === "delete")
        return post(ctx, "/api/markers/deleteMarker", { markerId: action.marker.id });
      return persistMarker(
        ctx,
        board,
        { name, color, description, ts: action.kind === "move" ? action.ts : ts },
        original?.id,
      );
    }, close);
  }
  const confirm = action.kind === "delete" || action.kind === "move";
  return (
    <fieldset disabled={state.busy || !state.data}>
      {confirm ? (
        <p>
          {action.kind === "move" ? "Move " + name + " to " + display(action.ts) : "Delete " + name}
          ?
        </p>
      ) : (
        <>
          <label>
            Marker name
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <b>Marker color</b>
          <Palette options={palette} value={color} change={change} />
          <label>
            Description
            <textarea maxLength={150} value={description} onChange={(e) => set(e.target.value)} />
          </label>
          <small>{description.length} / 150</small>
          <label>
            Marker time
            <input
              type="datetime-local"
              step="0.001"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </>
      )}
      <footer>
        <button onClick={close}>Cancel</button>
        <button
          className={action.kind === "delete" ? "danger" : "primary"}
          disabled={!confirm && (!name.trim() || !Number.isFinite(ts))}
          onClick={save}
        >
          {confirm ? "Confirm" : "Save"}
        </button>
      </footer>
    </fieldset>
  );
}
function useMarkers() {
  const ctx = useContext(Context);
  const enable = ctx?.enable;
  useEffect(() => enable?.(true), [enable]);
  return ctx;
}
export function Markers() {
  const { state, open } = useMarkers()!;
  const [color, change] = useState("");
  const [from, start] = useState(""),
    [to, end] = useState("");
  const rows = state.data?.filter(
    (m) => (!color || m.color.toLowerCase() === color.toLowerCase()) && inside(m.ts, from, to),
  );
  return (
    <div className="metadata">
      <Feedback state={state} />
      <fieldset disabled={!rows || state.busy} className="entries">
        <button className="primary" onClick={() => open({ kind: "create" })}>
          + Add marker
        </button>
        <footer>
          <select aria-label="Marker colors" value={color} onChange={(e) => change(e.target.value)}>
            <option value="">All colors</option>
            {Object.keys(palette).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button onClick={state.refresh} aria-label="Refresh markers">
            ↻
          </button>
        </footer>
        <footer>
          <input
            type="date"
            aria-label="Markers from"
            value={from}
            onChange={(e) => start(e.target.value)}
          />
          <input
            type="date"
            aria-label="Markers to"
            value={to}
            onChange={(e) => end(e.target.value)}
          />
        </footer>
        {rows?.length === 0 && <p>No markers</p>}
        {rows?.map((marker) => (
          <details key={marker.id}>
            <summary>
              <span style={{ color: colorFor(marker) }}>●</span> {marker.name}
              <p>{display(marker.ts)}</p>
            </summary>
            <p>{marker.description}</p>
            <footer>
              <button onClick={() => open({ kind: "edit", marker })}>Edit</button>
              <button className="danger" onClick={() => open({ kind: "delete", marker })}>
                Delete
              </button>
            </footer>
          </details>
        ))}
      </fieldset>
    </div>
  );
}

export function MarkerLayer({
  domain,
  snap,
}: {
  domain: Domain;
  snap: (ts: number) => number | undefined;
}) {
  const ctx = useMarkers();
  const [drag, set] = useState<{ marker: Marker; ts: number }>();
  if (!ctx?.state.data?.length) return null;
  const stack = new Map<number, number>();
  return (
    <div className="marker-layer">
      {ctx.state.data.map((marker) => {
        const active = drag?.marker === marker;
        const ts = active ? drag.ts : marker.ts;
        if (ts < domain.from || ts > domain.to) return null;
        const count = stack.get(ts) ?? 0;
        stack.set(ts, count + 1);
        const left = timePercent(ts, domain);
        return (
          <button
            key={marker.id}
            aria-label={"Marker " + marker.name}
            disabled={ctx.state.busy}
            style={{ left: left + "%", color: colorFor(marker), marginLeft: count * 4 }}
            data-time={ts}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              set({ marker, ts });
            }}
            onPointerMove={(e) => {
              if (!active || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const box = e.currentTarget.parentElement!.getBoundingClientRect();
              if (!box.width) return;
              const fraction = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
              const next = snap(domain.from + fraction * (domain.to - domain.from));
              if (next !== undefined && next >= domain.from && next <= domain.to)
                set({ marker, ts: next });
            }}
            onPointerUp={() => {
              set(undefined);
              if (active && ts !== marker.ts) ctx.open({ kind: "move", marker, ts });
            }}
            onLostPointerCapture={() => set(undefined)}
            onClick={(e) => {
              if (e.detail === 0) ctx.open({ kind: "edit", marker });
            }}
          >
            <span role="tooltip" style={left > 50 ? { right: 0 } : { left: 0 }}>
              <b>{marker.name}</b>
              <br />
              {display(ts)}
              <br />
              {marker.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
