import { TreeIcon } from "../IconComponents/TreeIcon";
import type { Status } from "../../utils/hierarchy";

export type Filter = Status | "";
const options: Record<Filter, string> = {
  "": "All",
  CONNECTED: "Connected",
  OUTSERTED: "Not Inserted",
  UNCONNECTED: "Not connected",
  ERROR: "Error",
};
export function HierarchyFilters({
  id = "node-search",
  query,
  filter,
  search,
  choose,
}: {
  id?: string;
  query: string;
  filter: Filter;
  search: (value: string) => void;
  choose: (value: Filter) => void;
}) {
  return (
    <form className="filters-form" onSubmit={(e) => e.preventDefault()}>
      <div className="input-wrapper">
        <input
          className="search-input"
          type="search"
          id={id}
          aria-label={id === "node-search" ? "Search hierarchy" : "Search unassigned"}
          placeholder="Search docking station..."
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <label htmlFor={id} className="search-icon">
          <TreeIcon name="search" />
        </label>
      </div>
      <div className="selector-container">
        <button type="button" className="selector-toggler">
          <span className="curr-option-wrapper">
            <span className={"light-bulb " + filter} />
            <span>{options[filter]}</span>
          </span>
          <span className="arrow-icon-wrapper">
            <TreeIcon name="arrow" />
          </span>
        </button>
        <div className="overlay" />
        <ul className="options-list">
          {(Object.keys(options) as Filter[]).map((type) => (
            <li className="option" key={type}>
              <button
                type="button"
                className={"option-toggler " + (filter === type ? "active" : "")}
                onClick={(e) => {
                  choose(type);
                  e.currentTarget.blur();
                }}
              >
                <span className={"light-bulb " + type} />
                <span>{options[type]}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}
