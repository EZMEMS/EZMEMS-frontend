import { OffsetButton } from "./Commands";
import { memo } from "react";
import { TabsNavIcon } from "../IconComponents/TabsNavIcon";
import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import { propertyByParam } from "../../utils/registry";
import type { Point } from "../../utils/formatTelemetry";
import {
  compact,
  Title,
  Reading,
  SpectrumTile,
  destination,
  type Graph,
  type ViewProps,
} from "./Tile";
import "./CompactView.css";

const CompactItem = memo(function CompactItem({
  boardId,
  graph,
  point,
  unit,
  changeTab,
  uv,
  channels,
}: {
  boardId: string;
  graph: Graph;
  point: Point | undefined;
  unit: string;
  changeTab: ViewProps["changeTab"];
  uv: Point | undefined;
  channels: ViewProps["chart"]["channels"] | undefined;
}) {
  const { param, subtitle } = graph;
  if (param === "ABS" || param === "T90")
    return (
      <li data-param={param} className="compact-spectrum">
        <SpectrumTile channels={channels ?? {}} graph={graph} point={point} uv={uv} />
      </li>
    );
  return (
    <li data-param={param}>
      <div className={point ? undefined : "lock"}>
        <header>
          {point ? <Title graph={graph} point={point} /> : <h3>{graph.title}</h3>}
          {point && <OffsetButton boardId={boardId} param={param} title={graph.title} />}
          <button
            className="tab-btn"
            aria-label={"Open " + graph.title}
            disabled={!point}
            onClick={() => changeTab(destination(graph))}
          >
            <TabsNavIcon name={graph.tab} />
          </button>
        </header>
        {subtitle && <h4 className="subtitle">{subtitle}</h4>}
        {point ? (
          <Reading graph={graph} unit={unit} point={point} />
        ) : (
          <TelemetryIcon name="lock" />
        )}
      </div>
    </li>
  );
});
export function CompactView({ chart, boardId, changeTab }: ViewProps) {
  return (
    <ul className="tile-list compact-view" data-view="compact">
      {compact.map((graph) => {
        const id = graph.param;
        return (
          <CompactItem
            boardId={boardId}
            key={id}
            graph={graph}
            changeTab={changeTab}
            unit={chart.units[id]}
            point={chart.data[propertyByParam[id]]?.at(-1)}
            channels={id === "T90" || id === "ABS" ? chart.channels : undefined}
            uv={id === "ABS" ? chart.data.UV?.at(-1) : undefined}
          />
        );
      })}
    </ul>
  );
}
