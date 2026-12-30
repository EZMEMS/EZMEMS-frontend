import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocketSession } from "./WSMgr";
import { useHierarchy } from "./HierarchyTree/useHierarchy";
import { HierarchyPanel } from "./HierarchyTree/HierarchyTree";
import {
  type Definitions as Catalog,
  loadDefinitions,
  readAlerts,
  saveAlerts,
  type Threshold,
} from "../svc/alerts";
import { subtree } from "../svc/directory";
import type { PlaceNode } from "../utils/hierarchy";
import { config } from "../config";
import { paramByProperty } from "../utils/registry";
import { isTelemetryProperty } from "../utils/telemetryProperties";
import { unitSteps } from "../config/presentation";
import empty from "../../resources/images/telemetry/schema_notSelected.png";
import "./Alerts.css";

const order = config.capabilities.telemetry.tabs[0]!.properties;
const steps: Readonly<Record<string, number>> = unitSteps;

export function Alerts() {
  const tree = useHierarchy();
  const auth = useAuth();
  const [retry, reload] = useState(0);
  const [catalog, setCatalog] = useState<Catalog | null>();
  const selected = tree.selected;
  const requested = !!selected;
  useEffect(() => {
    if (!requested) return;
    const ctrl = new AbortController();
    const { signal } = ctrl;
    auth
      .getAccessTokenSilently(signal)
      .then((token) => loadDefinitions(token, signal))
      .then((data) => {
        if (!signal.aborted) setCatalog(data);
      })
      .catch(() => {
        if (!signal.aborted) setCatalog(null);
      });
    return () => ctrl.abort();
  }, [auth, requested, retry]);
  return (
    <main className="telemetry-layout">
      <HierarchyPanel {...tree} />
      <section className="alerts-page">
        {!selected ? (
          <>
            <h2>Details</h2>
            <img src={empty} alt="Select a Station" />
          </>
        ) : catalog === null ? (
          <p role="alert">
            Unable to load alert definitions.{" "}
            <button
              onClick={() => {
                setCatalog(undefined);
                reload((n) => n + 1);
              }}
            >
              Retry
            </button>
          </p>
        ) : !catalog ? (
          <p role="status">Loading thresholds…</p>
        ) : (
          <Editor
            key={selected}
            board={selected}
            catalog={catalog}
            root={tree.valid ? tree.root : null}
          />
        )}
      </section>
    </main>
  );
}

function Editor({
  board,
  catalog,
  root,
}: {
  board: string;
  catalog: Catalog;
  root: PlaceNode | null | undefined;
}) {
  const auth = useAuth();
  const session = useSocketSession();
  const [saved, update] = useState<Threshold[]>();
  const [draft, edit] = useState<Threshold[]>();
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [retry, reload] = useState(0);
  const [copy, show] = useState(false);
  const writer = useRef<AbortController | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    const { signal } = ctrl;
    auth
      .getAccessTokenSilently(signal)
      .then((token) => readAlerts(catalog, board, token, signal))
      .then((rows) => {
        if (!signal.aborted) update(rows);
      })
      .catch(() => {
        if (!signal.aborted) fail("Unable to load Board thresholds.");
      });
    return () => {
      ctrl.abort();
      writer.current?.abort();
    };
  }, [board, catalog, auth, retry]);
  const rows = draft ?? saved;
  function change(index: number, patch: Partial<Threshold>) {
    if (draft) edit(draft.with(index, { ...draft[index]!, ...patch }));
  }
  async function save() {
    if (!draft || writer.current) return;
    const ctrl = new AbortController();
    writer.current = ctrl;
    const { signal } = ctrl;
    setBusy(true);
    fail("");
    try {
      await saveAlerts(
        catalog,
        board,
        draft,
        false,
        await auth.getAccessTokenSilently(signal),
        signal,
      );
      if (signal.aborted) return;
      for (const row of draft)
        if (!row.enabled) session?.notifications.unsnooze(board, row.prop, row.valueType);
      update(draft);
      edit(undefined);
    } catch {
      if (!signal.aborted) fail("Save could not be confirmed. Reload to verify before retrying.");
    } finally {
      if (!signal.aborted) {
        writer.current = null;
        setBusy(false);
      }
    }
  }
  const visible = rows
    ?.map((row, i) => ({ row, i }))
    .filter(({ row }) => order.some((p) => p === row.prop))
    .sort(
      (a, b) => order.findIndex((p) => p === a.row.prop) - order.findIndex((p) => p === b.row.prop),
    );
  return (
    <>
      <header>
        <h2>Details</h2>
        <strong>{board}</strong>
        {!!visible?.length &&
          (draft ? (
            <>
              <button
                disabled={busy}
                onClick={() => {
                  edit(undefined);
                  fail("");
                }}
              >
                Cancel
              </button>
              <button
                className="primary"
                disabled={
                  busy || draft.some((d) => !d.value.trim() || !Number.isFinite(Number(d.value)))
                }
                onClick={() => void save()}
              >
                Save
              </button>
            </>
          ) : (
            <>
              <button
                className="primary"
                disabled={!root || !subtree(root).stations.some((s) => s.id === board)}
                onClick={() => show(true)}
              >
                Alarm sets
              </button>
              <button onClick={() => edit(saved)}>Edit</button>
            </>
          ))}
      </header>
      <h3>Telemetry Thresholds</h3>
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            onClick={() => {
              fail("");
              edit(undefined);
              update(undefined);
              reload((n) => n + 1);
            }}
          >
            Reload
          </button>
        </p>
      )}
      {!rows && !error && <p role="status">Loading thresholds…</p>}
      {visible && !visible.length && <p>No thresholds available</p>}
      <div className="alert-columns">
        {(["min", "max"] as const).map((type) => (
          <section key={type}>
            <h4>{type}</h4>
            {visible
              ?.filter(({ row }) => row.valueType === type)
              .map(({ row, i }) => {
                const label = row.name + " " + type;
                return (
                  <div className="alert-row" key={row.prop}>
                    <span
                      data-param={
                        isTelemetryProperty(row.prop) && row.prop !== "ACC"
                          ? paramByProperty[row.prop]
                          : undefined
                      }
                    >
                      {row.name}
                    </span>
                    <input
                      role="switch"
                      aria-label={"Enable " + label}
                      type="checkbox"
                      checked={row.enabled}
                      disabled={!draft || busy}
                      onChange={(e) => change(i, { enabled: e.target.checked })}
                    />
                    <input
                      aria-label={label}
                      type="number"
                      required
                      step={Object.hasOwn(steps, row.unit) ? steps[row.unit] : 1}
                      value={row.value}
                      disabled={!draft || busy}
                      onChange={(e) => change(i, { value: e.target.value })}
                    />
                    <span>{row.unit}</span>
                  </div>
                );
              })}
          </section>
        ))}
      </div>
      {copy && root && saved && (
        <AlarmSets {...{ catalog, board, root, saved, update }} close={() => show(false)} />
      )}
    </>
  );
}

function AlarmSets({
  catalog,
  board,
  root,
  saved,
  update,
  close,
}: {
  catalog: Catalog;
  board: string;
  root: PlaceNode;
  saved: Threshold[];
  update: (rows: Threshold[]) => void;
  close: () => void;
}) {
  const auth = useAuth();
  const session = useSocketSession();
  const dialog = useRef<HTMLDialogElement>(null);
  const [source, choose] = useState(board);
  const [targets, select] = useState<string[]>([]);
  const [error, fail] = useState("");
  const [busy, setBusy] = useState(false);
  const writer = useRef<AbortController | null>(null);
  // Close before React removes the dialog so Chrome restores focus to its opener.
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => {
      node.close();
      writer.current?.abort();
    };
  }, []);
  function tree(place: PlaceNode, applying: boolean): ReactNode {
    const ids = subtree(place)
      .stations.map((s) => s.id)
      .filter((id) => id !== source);
    function check(list: string[], enabled: boolean) {
      select((previous) =>
        enabled
          ? [...new Set([...previous, ...list])]
          : previous.filter((id) => !list.includes(id)),
      );
    }
    return (
      <ul key={"place" + place.id}>
        <li>
          <details open>
            <summary>
              {applying && (
                <input
                  aria-label={"Select " + place.name}
                  type="checkbox"
                  disabled={!ids.length}
                  checked={ids.length > 0 && ids.every((id) => targets.includes(id))}
                  onChange={(e) => check(ids, e.target.checked)}
                />
              )}
              {place === root ? config.rootName : place.name}
            </summary>
            {place.children.map((child) => {
              if ("children" in child) return tree(child, applying);
              const { id } = child;
              return (
                <label key={id}>
                  {applying ? (
                    <input
                      type="checkbox"
                      disabled={id === source}
                      checked={targets.includes(id)}
                      onChange={(e) => check([id], e.target.checked)}
                    />
                  ) : (
                    <input
                      type="radio"
                      name="source"
                      checked={source === id}
                      onChange={() => {
                        choose(id);
                        select([]);
                        fail("");
                      }}
                    />
                  )}
                  {id}
                </label>
              );
            })}
          </details>
        </li>
      </ul>
    );
  }
  async function apply() {
    if (writer.current || !targets.length) return;
    const ctrl = new AbortController();
    writer.current = ctrl;
    const { signal } = ctrl;
    setBusy(true);
    fail("");
    let count = 0;
    try {
      const token = await auth.getAccessTokenSilently(signal);
      const rows = source === board ? saved : await readAlerts(catalog, source, token, signal);
      for (const target of targets) {
        if (target === source) continue;
        await saveAlerts(catalog, target, rows, true, token, signal);
        signal.throwIfAborted();
        for (const row of rows)
          if (!row.enabled) session?.notifications.unsnooze(target, row.prop, row.valueType);
        if (target === board) update(rows);
        count++;
        select((prev) => prev.filter((id) => id !== target));
      }
      close();
    } catch {
      if (!signal.aborted)
        fail(
          "Confirmed " +
            count +
            " of " +
            targets.length +
            ". Check the remaining Stations before retrying.",
        );
    } finally {
      if (!signal.aborted) {
        writer.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-label="Alarm sets"
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else close();
      }}
    >
      <h2>Alarm sets</h2>
      <fieldset disabled={busy} className="alert-columns">
        <section>
          <h4>Select a station to copy settings</h4>
          {tree(root, false)}
        </section>
        <section>
          <h4>Select stations to apply settings</h4>
          {tree(root, true)}
        </section>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button disabled={busy} onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={busy || !targets.length} onClick={() => void apply()}>
          Apply settings
        </button>
      </footer>
    </dialog>
  );
}
