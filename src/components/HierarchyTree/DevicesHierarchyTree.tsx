import { memo, useMemo, useState, type CSSProperties } from "react";
import { TreeIcon } from "../IconComponents/TreeIcon";
import {
  indicators,
  type Group,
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
const BoardItem = memo(function BoardItem({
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
  root: Group;
  filter: Filter;
  selected: string | null;
  select: (id: string) => void;
  boards: ReadonlyMap<string, BoardInfo> | null;
}
export function DevicesHierarchyTree({ root, filter, selected, select, boards }: Props) {
  const [collapsed, setCollapsed] = useState(new Set<Group>());
  const counts = useMemo(() => indicators(root, boards), [root, boards]);
  function groupItem(group: Group, level: number): React.ReactNode {
    const closed = collapsed.has(group);
    const classes =
      (closed ? " collapsed" : "") +
      (!group.children.length ? " no_children" : "") +
      (filter ? " filtered" : "");
    function toggle() {
      if (filter || !group.children.length) return;
      const next = new Set(collapsed);
      if (closed) next.delete(group);
      else next.add(group);
      setCollapsed(next);
    }
    const total = counts.get(group)!;
    return (
      <li className={"tree-item asset" + classes} key={"group" + group.id} style={indent(level)}>
        <div className={"node" + classes} onClick={toggle}>
          <div className="node-wrapper">
            <button
              className={"arrow-toggler" + classes}
              type="button"
              aria-expanded={!closed}
              aria-label={group.name}
              disabled={!!filter || !group.children.length}
            >
              <TreeIcon name="arrow" />
            </button>
            <div className="node-card">
              <div className="title-wrapper">
                <div className="title-icon">
                  <TreeIcon name="machine" />
                </div>
                <div className="title-container">
                  <h5 className="node-title">{group.name}</h5>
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
        {!closed && !!group.children.length && (
          <ul className="children">
            {group.children.map((child) => {
              if ("children" in child) return groupItem(child, level + 1);
              const id = child.id;
              const info = boards?.get(id);
              const status = statusOf(info);
              if (filter && filter !== status) return null;
              const ttl = info?.wire.sensorTTL;
              return (
                <BoardItem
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
            })}
          </ul>
        )}
      </li>
    );
  }
  return <ul className="root-list">{groupItem(root, 0)}</ul>;
}
