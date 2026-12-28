import { memo, useMemo, useState, type CSSProperties } from "react";
import { TreeIcon } from "../IconComponents/TreeIcon";
import {
  indicators,
  type PlaceNode,
  labels,
  type Status,
  statusOf,
  sensorName,
} from "../../utils/hierarchy";
import type { Filter } from "./HierarchyFilters";
import type { BoardInfo } from "../../svc/socketSession";

function SensorLifespanScale({ percent }: { percent: number }) {
  const color =
    percent <= 20 ? "var(--error)" : percent < 40 ? "var(--absent)" : "var(--connected)";
  const faded = "color-mix(in srgb, " + color + " 18%,transparent)";
  const background =
    percent === 100
      ? color
      : `linear-gradient(90deg,${color} 0%,${color} ${percent - 6 || 1}%,${faded} ${percent}%,${faded} 100%)`;
  return <div className="lifespan" style={{ background }} />;
}
function indent(level: number) {
  return { "--indent": level * 2 + "rem" } as CSSProperties;
}
const StationItem = memo(function StationItem({
  id,
  level,
  active,
  status,
  name,
  ttl,
  select,
}: {
  id: string;
  level: number;
  active: boolean;
  status: Status | undefined;
  name: string;
  ttl: number;
  select: (id: string) => void;
}) {
  const classes = (active ? " active " : " ") + (status ?? "");
  return (
    <li className="tree-item board" style={indent(level)}>
      <div
        className={"node" + classes}
        role="button"
        tabIndex={0}
        aria-pressed={active}
        onClick={() => select(id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            select(id);
          }
        }}
      >
        <div className="node-wrapper">
          <span className="arrow-toggler">
            <TreeIcon name="arrow" />
          </span>
          <div className="node-card">
            <div className={"title-wrapper" + classes}>
              <div className="title-icon">
                <TreeIcon name="station" />
              </div>
              <div className="title-container">
                <h5 className="node-title">{id}</h5>
              </div>
            </div>
            <div className="sensor-details">
              <div className={"connection-type " + (status ?? "UNCONNECTED")}>
                <div className="connection-light" />
                <p className="connection-text">{status ? labels[status] : "Unknown"}</p>
              </div>
              {status && status !== "UNCONNECTED" && (
                <>
                  <div className="lead-line">
                    <TreeIcon name="lead" />
                  </div>
                  <div className="sensor-info">
                    <p className="sensor-name">{name}</p>
                    {!!ttl && <SensorLifespanScale percent={ttl} />}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
});
interface Props {
  root: PlaceNode | null | undefined;
  discovered: readonly { id: string }[];
  query: string;
  filter: Filter;
  selected: string | null;
  select: (id: string) => void;
  boards: ReadonlyMap<string, BoardInfo> | null;
}
export function StationTree({ root, discovered, query, filter, selected, select, boards }: Props) {
  const [collapsed, setCollapsed] = useState(new Set<string>());
  const needle = query.toLowerCase();
  function stationItem(id: string, level: number) {
    if (!id.toLowerCase().includes(needle)) return null;
    const info = boards?.get(id);
    const status = statusOf(info);
    if (filter && filter !== status) return null;
    const ttl = info?.wire.sensorTTL;
    return (
      <StationItem
        key={"board" + id}
        id={id}
        active={selected === id}
        level={level}
        status={status}
        select={select}
        name={sensorName(status === "CONNECTED" ? info?.wire.SENSOR_ID : null)}
        ttl={typeof ttl === "number" ? ttl : 0}
      />
    );
  }
  const counts = useMemo(
    () => (root ? indicators(root, boards, needle, discovered) : null),
    [root, boards, needle, discovered],
  );
  function placeItem(place: PlaceNode, level: number): React.ReactNode {
    const key = String(place.id);
    const closed = collapsed.has(key);
    const extra = place === root ? discovered : [];
    const hasChildren = place.children.length > 0 || extra.length > 0;
    const classes =
      (closed ? " collapsed" : "") +
      (!hasChildren ? " no_children" : "") +
      (filter ? " filtered" : "");
    function toggle() {
      if (filter || !hasChildren) return;
      const next = new Set(collapsed);
      if (closed) next.delete(key);
      else next.add(key);
      setCollapsed(next);
    }
    const total = counts!.get(place)!;
    return (
      <li className={"tree-item asset" + classes} key={"place" + place.id} style={indent(level)}>
        <div className={"node" + classes} onClick={toggle}>
          <div className="node-wrapper">
            <button
              className={"arrow-toggler" + classes}
              type="button"
              aria-expanded={!closed}
              aria-label={place.name}
              disabled={!!filter || !hasChildren}
            >
              <TreeIcon name="arrow" />
            </button>
            <div className="node-card">
              <div className="title-wrapper">
                <div className="title-icon">
                  <TreeIcon name="machine" />
                </div>
                <div className="title-container">
                  <h5 className="node-title">{place.name}</h5>
                  <ul className="inner-indicators">
                    {(Object.keys(labels) as Status[]).map(
                      (type) =>
                        total[type] && (
                          <li key={type} className={"inner-indicator " + type}>
                            <TreeIcon name="mini-docst" />
                            <p className="inner-counter">{total[type]}</p>
                          </li>
                        ),
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
        {!closed && hasChildren && (
          <ul className="children">
            {place.children.map((child) => {
              if ("children" in child) return placeItem(child, level + 1);
              return stationItem(child.id, level);
            })}
            {extra.map((s) => stationItem(s.id, level))}
          </ul>
        )}
      </li>
    );
  }
  return (
    <ul className="root-list">
      {root ? placeItem(root, 0) : discovered.map((s) => stationItem(s.id, 0))}
    </ul>
  );
}
