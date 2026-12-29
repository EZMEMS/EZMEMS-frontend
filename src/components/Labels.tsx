import { useState } from "react";
import { useMetadata } from "../utils/hooks/useMetadata";
import {
  catalog,
  deleteLabel,
  saveLabel,
  type Label,
  type Id,
  type Recording,
  type Draft,
} from "../svc/metadata";
import { colors, Modal, Feedback, Palette } from "./Metadata";

type State = ReturnType<typeof useMetadata<Awaited<ReturnType<typeof catalog>>>>;
export function Labels() {
  const state = useMetadata(catalog);
  const [id, select] = useState<Id>();
  const { labels = [], recordings = [] } = state.data ?? {};
  const selected = labels.find((l) => l.id === id);
  const usage = (label: Label) => recordings.filter((r) => r.label?.labelId === label.id);
  return (
    <main className="metadata labels-page">
      <h1>Label Management System</h1>
      <p>
        Manage your recording labels and sub-labels. These labels help categorize your data in the
        Telemetry module and make recordings easier to identify.
      </p>
      <Feedback state={state} />
      {state.data && (
        <fieldset disabled={state.busy} className="labels-panels">
          <section>
            <button className="primary" onClick={() => select(undefined)}>
              + Create Label
            </button>
            <h2>Label Names</h2>
            {!selected && <strong>New Label</strong>}
            {!labels.length && <p>No labels yet</p>}
            {labels.map((l) => (
              <button key={l.id} aria-pressed={selected === l} onClick={() => select(l.id)}>
                <span style={{ color: colors[l.color.toLowerCase()] ?? l.color }}>⚑</span> {l.name}{" "}
                {usage(l).length > 0 && <small>Already used</small>}
              </button>
            ))}
          </section>
          <Editor
            key={JSON.stringify([id, state.revision, selected])}
            label={selected}
            records={selected ? usage(selected) : []}
            state={state}
            select={select}
          />
        </fieldset>
      )}
    </main>
  );
}
function Editor({
  label,
  records,
  state,
  select,
}: {
  label: Label | undefined;
  records: Recording[];
  state: State;
  select: (id?: Id) => void;
}) {
  const [name, setName] = useState(label?.name ?? "");
  const [color, setColor] = useState(label?.color ?? "");
  const [subs, setSubs] = useState<Draft["subLabels"]>(label?.subLabels ?? []);
  const [next, setNext] = useState("");
  const [remove, confirm] = useState<number | "label">();
  const duplicate = state.data?.labels.some((l) => l.id !== label?.id && l.name === name);
  const unchanged =
    label?.name === name &&
    label.color === color &&
    JSON.stringify(label.subLabels ?? []) === JSON.stringify(subs);
  const invalid =
    subs.some((s) => !s.name.trim()) || new Set(subs.map((s) => s.name)).size !== subs.length;
  function save() {
    void state.save((ctx) => saveLabel(ctx, label, { name, color, subLabels: subs }), select);
  }
  return (
    <section>
      <h2>{label ? "Edit" : "Create"} Label</h2>
      <label>
        Label Name
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {duplicate && <p role="alert">Label name already exists</p>}
      <b>Icon Color</b>
      <Palette value={color} change={setColor} />
      <b>Sub-labels</b>
      {subs.map((s, i) => (
        <footer key={s.id === undefined ? "draft-" + i : "saved-" + s.id}>
          <input
            aria-label={"Sub-label " + (i + 1)}
            value={s.name}
            onChange={(e) =>
              setSubs(subs.map((v, j) => (i === j ? { ...v, name: e.target.value } : v)))
            }
          />
          {s.id !== undefined && records.some((r) => r.label?.sublabelId === s.id) && (
            <small>Already used</small>
          )}
          <button aria-label={"Remove " + s.name} onClick={() => confirm(i)}>
            ×
          </button>
        </footer>
      ))}
      {invalid && <p role="alert">Enter a unique name for each sub-label.</p>}
      <footer>
        <input aria-label="New sub-label" value={next} onChange={(e) => setNext(e.target.value)} />
        <button
          disabled={!next.trim() || subs.some((s) => s.name === next)}
          onClick={() => {
            setSubs([...subs, { name: next }]);
            setNext("");
          }}
        >
          Add
        </button>
      </footer>
      <footer>
        {label && (
          <button className="danger" onClick={() => confirm("label")}>
            Delete
          </button>
        )}
        <button
          className="primary"
          onClick={save}
          disabled={!name.trim() || !color || duplicate || invalid || !!next || unchanged}
        >
          Save
        </button>
      </footer>
      {remove !== undefined && (
        <Modal
          title={remove === "label" ? "Delete label" : "Remove sub-label"}
          close={() => confirm(undefined)}
        >
          <p>Remove {remove === "label" ? label?.name : subs[remove]?.name}?</p>
          {records.length > 0 && (
            <p>{records.length} recording(s) use this label. Recordings will be kept.</p>
          )}
          <footer>
            <button onClick={() => confirm(undefined)}>Cancel</button>
            <button
              className="danger"
              onClick={() => {
                if (remove === "label" && label)
                  void state.save(
                    (ctx) => deleteLabel(ctx, label.id),
                    () => select(),
                  );
                else setSubs(subs.filter((_, i) => i !== remove));
                confirm(undefined);
              }}
            >
              Confirm
            </button>
          </footer>
        </Modal>
      )}
    </section>
  );
}
