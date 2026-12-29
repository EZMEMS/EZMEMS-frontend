import { useEffect, useRef, useState } from "react";
import { config } from "../../config";
import type { PlaceNode } from "../../utils/hierarchy";
import { subtree, type DirectoryChange } from "../../svc/directory";

export function displayName(p: PlaceNode) {
  return p.parentPlaceId === null ? config.rootName : p.name;
}

export function newPlace(target: PlaceNode): DirectoryChange {
  const now = new Date();
  const local = new Date(+now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return {
    kind: "create",
    target,
    name: "Node_" + local.replace("T", "_").replace(":", "-"),
    description: "",
  };
}

export function ChangeDialog({
  change,
  places,
  cancel,
  confirm,
}: {
  change: DirectoryChange;
  places: PlaceNode[];
  cancel: () => void;
  confirm: (change: DirectoryChange) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const [draft, setDraft] = useState(change);
  const deleting = draft.kind === "delete" ? subtree(draft.place) : null;
  const descendants = deleting ? deleting.places.length - 1 : 0;
  const affected = deleting?.stations.length ?? 0;
  const excluded = draft.kind === "edit" ? subtree(draft.place).places : [];
  const station = draft.kind === "assign" ? draft.station : null;
  const current =
    station?.placeId == null ? null : places.find((p) => String(p.id) === String(station.placeId));
  function label(p: PlaceNode) {
    const name = displayName(p);
    return places.some((other) => other !== p && displayName(other) === name)
      ? name + " (" + p.id + ")"
      : name;
  }
  const title =
    draft.kind === "delete"
      ? "Delete Place"
      : draft.kind === "edit"
        ? "Modify " + label(draft.place)
        : draft.kind === "create"
          ? "Create new Place"
          : "Move Station";
  return (
    <dialog aria-label={title} ref={dialog} onCancel={cancel}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          confirm(draft);
        }}
      >
        <h2>{title}</h2>
        {draft.kind === "delete" ? (
          <>
            <p>
              Delete <strong>{label(draft.place)}</strong>
              {descendants > 0 &&
                " and " + descendants + " descendant " + (descendants === 1 ? "Place" : "Places")}
              ?
            </p>
            {descendants > 0 && <p>{deleting?.places.slice(0, -1).map(label).join(", ")}</p>}
            <p>
              {affected} {affected === 1 ? "Station" : "Stations"} will become unassigned. Station
              history, recordings and markers are preserved.
            </p>
            {affected > 0 && <p>{deleting?.stations.map((s) => s.id).join(", ")}</p>}
            <p>This cannot be undone. If interrupted, some changes may already be saved.</p>
          </>
        ) : (
          <>
            {station && (
              <p>
                Move <strong>{station.id}</strong> from {current ? label(current) : "Unassigned"} to{" "}
                {draft.target ? label(draft.target) : "Unassigned"}?
              </p>
            )}
            <label>
              {station ? "Destination" : "Parent Place"}
              <select
                value={draft.target?.id ?? ""}
                onChange={(e) => {
                  const target = places.find((p) => String(p.id) === e.target.value);
                  if (target) setDraft({ ...draft, target });
                  else if (draft.kind === "assign") setDraft({ ...draft, target: null });
                }}
              >
                {station && <option value="">Unassigned</option>}
                {places
                  .filter((p) => !excluded.includes(p))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {label(p)}
                    </option>
                  ))}
              </select>
            </label>
            {draft.kind !== "assign" && (
              <>
                <label>
                  Place name
                  <input
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                </label>
                <label>
                  Description
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  />
                </label>
              </>
            )}
          </>
        )}
        <footer>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
          <button
            className={deleting ? "danger" : "accent"}
            disabled={
              draft.kind === "assign"
                ? draft.target === current
                : "name" in draft && !draft.name.trim()
            }
          >
            Confirm
          </button>
        </footer>
      </form>
    </dialog>
  );
}
