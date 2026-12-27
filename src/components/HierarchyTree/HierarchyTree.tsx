import { useState } from "react";
import { TreeIcon } from "../IconComponents/TreeIcon";
import { HierarchyFilters, type Filter } from "./HierarchyFilters";
import { useHierarchy } from "./useHierarchy";
import { StationTree } from "./StationTree";
import "./HierarchyTree.css";

export function HierarchyTree() {
  return <HierarchyPanel {...useHierarchy()} />;
}
export function HierarchyPanel({
  root,
  discovered,
  boards,
  selected,
  select,
}: ReturnType<typeof useHierarchy>) {
  const [hidden, hide] = useState(false);
  const [filter, choose] = useState<Filter>("");
  const [query, search] = useState("");
  return (
    <aside
      className={"device-hierarchy" + (hidden ? " hidden" : "")}
      aria-busy={root === undefined}
    >
      <h2 className="hierarchy_title">
        <TreeIcon name="hierarchy" />
        <span>{hidden ? "D" : "Device Hierarchy"}</span>
      </h2>
      <button
        type="button"
        className="hierarchy_toggler"
        aria-label="Device Hierarchy"
        aria-expanded={!hidden}
        onClick={() => hide(!hidden)}
      >
        <TreeIcon name="toggle-arrows" />
      </button>
      {!hidden && <HierarchyFilters {...{ filter, choose, query, search }} />}
      <div className="tree-wrapper">
        <StationTree
          key={JSON.stringify([query, filter])}
          {...{ root, discovered, query, filter, selected, select, boards }}
        />
      </div>
    </aside>
  );
}
