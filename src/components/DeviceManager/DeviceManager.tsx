import { useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { useHierarchy } from "../HierarchyTree/useHierarchy";
import { HierarchyFilters, type Filter } from "../HierarchyTree/HierarchyFilters";
import { TreeIcon } from "../IconComponents/TreeIcon";
import { labels, statusOf, type PlaceNode } from "../../utils/hierarchy";
import type { Station } from "../../svc/boardApi";
import { subtree, type DirectoryChange } from "../../svc/directory";
import { ChangeDialog, displayName, newPlace } from "./ChangeDialog";
import "../HierarchyTree/HierarchyTree.css";
import "./DeviceManager.css";

function useFilters() {
  const [query, search] = useState("");
  const [filter, choose] = useState<Filter>("");
  return { query, search, filter, choose };
}

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "short", timeStyle: "medium" });
function time(value: unknown) {
  return typeof value === "number" || typeof value === "string" ? new Date(value).getTime() : NaN;
}
function timestamp(value: unknown) {
  const ms = time(value);
  return Number.isFinite(ms) ? date.format(ms) : "—";
}

function sorted(list: Station[], sort: string) {
  return list.sort((a, b) => {
    if (sort === "az" || sort === "za") return a.id.localeCompare(b.id) * (sort === "az" ? 1 : -1);
    const left = time(a.createdAt),
      right = time(b.createdAt);
    if (!Number.isFinite(left) || !Number.isFinite(right))
      return Number.isFinite(right) ? 1 : Number.isFinite(left) ? -1 : 0;
    return (left - right) * (sort === "new" ? -1 : 1);
  });
}

export function DeviceManager() {
  const { root, boards, selected, select, busy, feedback, valid, reload, save } = useHierarchy();
  const [placeId, pick] = useState<PlaceNode["id"] | null>(null);
  const [dialog, open] = useState<DirectoryChange | null>(null);
  const drag = useRef<Station | PlaceNode | null>(null);
  const [collapsed, collapse] = useState(new Set<PlaceNode["id"]>());
  const hierarchy = useFilters(),
    pool = useFilters();
  const [sort, order] = useState("new");
  const { places, stations } = useMemo(
    () => (root ? subtree(root) : { places: [], stations: [] }),
    [root],
  );
  const options = useMemo(() => places.slice().reverse(), [places]);
  const place = places.find((p) => p.id === placeId);
  const station = place ? undefined : stations.find((s) => s.id === selected);
  const info = station ? boards?.get(station.id) : undefined;
  const fw = info?.wire.FW_REV;
  const disabled = busy || !valid;
  function parent(id: Station["placeId"]) {
    return id === null ? null : places.find((p) => String(p.id) === String(id))!;
  }
  function status(id: string) {
    return statusOf(boards?.get(id));
  }
  function draggable(item: Station | PlaceNode) {
    return {
      draggable: item !== root && !disabled,
      onDragStart: (e: DragEvent) => {
        drag.current = item;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(item.id));
      },
      onDragEnd: () => {
        drag.current = null;
      },
    };
  }
  function destination(target: PlaceNode | null) {
    function proposal(): DirectoryChange | null {
      const item = drag.current;
      if (!item || disabled || dialog) return null;
      if ("children" in item) {
        if (
          !target ||
          item === root ||
          !places.includes(item) ||
          parent(item.parentPlaceId) === target ||
          subtree(item).places.includes(target)
        )
          return null;
        return {
          kind: "edit",
          place: item,
          target,
          name: item.name,
          description: item.description ?? "",
        };
      }
      if (!stations.includes(item) || parent(item.placeId) === target) return null;
      return { kind: "assign", station: item, target };
    }
    return {
      onDragOver: (e: DragEvent) => {
        if (proposal()) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
        }
      },
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        const next = proposal();
        drag.current = null;
        if (next) open(next);
      },
    };
  }

  function stationRow(s: Station, filters: ReturnType<typeof useFilters>, showAll = false) {
    const state = status(s.id);
    if (filters.filter && filters.filter !== state) return null;
    if (!showAll && !s.id.toLowerCase().includes(filters.query.trim().toLowerCase())) return null;
    return (
      <li key={"s" + s.id} {...draggable(s)} className="dm-row">
        <button
          className="dm-item"
          aria-pressed={s === station}
          onClick={() => {
            pick(null);
            select(s.id);
          }}
        >
          <TreeIcon name="station" />
          {s.id}
          <span className={state}>{state ? labels[state] : "Unknown"}</span>
        </button>
        <button
          disabled={disabled}
          onClick={() => open({ kind: "assign", station: s, target: parent(s.placeId) })}
        >
          {s.placeId === null ? "Assign" : "Move"}
        </button>
        {s.placeId !== null && (
          <button
            disabled={disabled}
            onClick={() => open({ kind: "assign", station: s, target: null })}
          >
            Unassign
          </button>
        )}
      </li>
    );
  }

  function placeRow(p: PlaceNode, showAll = false): ReactNode {
    const query = hierarchy.query.trim().toLowerCase();
    const match = showAll || displayName(p).toLowerCase().includes(query);
    const children = p.children
      .flatMap((c) =>
        "children" in c
          ? [placeRow(c, match)]
          : c.placeId === null
            ? []
            : [stationRow(c, hierarchy, match)],
      )
      .filter(Boolean);
    if (p !== root && !children.length && (!match || hierarchy.filter)) return null;
    const closed = collapsed.has(p.id) && !query && !hierarchy.filter;
    return (
      <li key={"p" + p.id}>
        <div className="dm-row" {...draggable(p)} {...destination(p)}>
          <button
            className="expand"
            aria-label={"Toggle " + displayName(p)}
            aria-expanded={!closed}
            disabled={!children.length || !!query || !!hierarchy.filter}
            onClick={() => {
              const next = new Set(collapsed);
              if (closed) next.delete(p.id);
              else next.add(p.id);
              collapse(next);
            }}
          >
            <TreeIcon name="arrow" />
          </button>
          <button className="dm-item" aria-pressed={p === place} onClick={() => pick(p.id)}>
            <TreeIcon name="machine" />
            {displayName(p)}
          </button>
          <button
            aria-label={"Add Place under " + displayName(p)}
            disabled={disabled}
            onClick={() => open(newPlace(p))}
          >
            ＋
          </button>
          {p !== root && (
            <>
              <button
                disabled={disabled}
                onClick={() =>
                  open({
                    kind: "edit",
                    place: p,
                    target: parent(p.parentPlaceId)!,
                    name: p.name,
                    description: p.description ?? "",
                  })
                }
              >
                Edit
              </button>
              <button disabled={disabled} onClick={() => open({ kind: "delete", place: p })}>
                Delete
              </button>
            </>
          )}
        </div>
        {!closed && children.length > 0 && <ul>{children}</ul>}
      </li>
    );
  }
  const unassigned = sorted(
    stations.filter((s) => s.placeId === null),
    sort,
  )
    .map((s) => stationRow(s, pool))
    .filter(Boolean);
  return (
    <main className="manager">
      <aside className="device-hierarchy" aria-busy={busy}>
        <header>
          <h2 className="hierarchy_title">
            <TreeIcon name="hierarchy" />
            Device Hierarchy
          </h2>
          <button disabled={busy} onClick={reload}>
            Refresh
          </button>
          <button
            className="accent"
            disabled={disabled}
            onClick={() => root && open(newPlace(place ?? root))}
          >
            ＋ Add node
          </button>
        </header>
        {busy ? (
          <p role="status">Updating hierarchy…</p>
        ) : valid === false ? (
          <p role="alert">
            Unable to verify the hierarchy. Displayed data may be outdated. Refresh before making
            changes.
          </p>
        ) : (
          feedback && <p role="status">{feedback}</p>
        )}
        <HierarchyFilters {...hierarchy} />
        <ul className="tree-wrapper dm-tree">{root && placeRow(root)}</ul>
        <section {...destination(null)}>
          <header>
            <h2>Unassigned Docking Stations</h2>
            <select
              aria-label="Sort unassigned"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              <option value="az">Alphabet A to Z</option>
              <option value="za">Alphabet Z to A</option>
              <option value="new">Latest created</option>
              <option value="old">Oldest created</option>
            </select>
          </header>
          <HierarchyFilters id="unassigned-search" {...pool} />
          <ul className="tree-wrapper">
            {unassigned.length ? unassigned : <li>No matching Stations</li>}
          </ul>
        </section>
      </aside>
      <section className="dm-details">
        <h2>Details</h2>
        {place ? (
          <dl>
            <dt>Place</dt>
            <dd>{displayName(place)}</dd>
            <dt>Description</dt>
            <dd>{place.description || "—"}</dd>
            <dt>Parent Place</dt>
            <dd>{place === root ? "—" : displayName(parent(place.parentPlaceId)!)}</dd>
          </dl>
        ) : station ? (
          <dl>
            <dt>Serial number</dt>
            <dd>{station.id.toLowerCase()}</dd>
            <dt>Firmware version</dt>
            <dd>
              {typeof fw === "number" || typeof fw === "string" ? fw.toLocaleString("en-US") : "—"}
            </dd>
            <dt>Last time connected</dt>
            <dd>{timestamp(info?.wire.ts)}</dd>
            <dt>First time connected</dt>
            <dd>{timestamp(station.createdAt)}</dd>
            <dt>Status</dt>
            <dd>{statusOf(info) ? labels[statusOf(info)!] : "Unknown"}</dd>
            <dt>Place</dt>
            <dd>
              {station.placeId === null ? "Unassigned" : displayName(parent(station.placeId)!)}
            </dd>
          </dl>
        ) : (
          <p>Select a Place or Station to see details.</p>
        )}
      </section>
      {dialog && (
        <ChangeDialog
          change={dialog}
          places={options}
          cancel={() => open(null)}
          confirm={(change) => {
            open(null);
            if (change.kind === "delete" && place && subtree(change.place).places.includes(place))
              pick(null);
            void save(change);
          }}
        />
      )}
    </main>
  );
}
