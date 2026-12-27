import { memo, useSyncExternalStore } from "react";
import { useSocketSession } from "../WSMgr";
import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import { propertyByParam } from "../../utils/registry";
import type { Point } from "../../utils/formatTelemetry";
import {
  graphs,
  Title,
  Reading,
  OffsetIcon,
  SpectrumTile,
  destination,
  type Graph,
  type ViewProps,
} from "./Tile";
import { TilePlot } from "./TilePlot";
import "./GridView.css";

const idle = () => () => {};
const GridItem = memo(function GridItem({
  graph,
  points,
  boardId,
  unit,
  changeTab,
  interval,
  window,
  uv,
}: Omit<ViewProps, "chart"> & {
  graph: Graph;
  points: Point[] | undefined;
  unit: string;
  interval: number;
  window: ViewProps["chart"]["window"];
  uv: Point | undefined;
}) {
  const session = useSocketSession();
  const { param, subtitle } = graph;
  const alert = useSyncExternalStore(
    session?.subscribe ?? idle,
    () => session?.hasAlert(boardId, propertyByParam[param]) ?? false,
  );
  const point = points?.at(-1);
  const locked = param === "TEMP" && !point;
  const spectrum = param === "ABS" || param === "T90";
  return (
    <li
      data-param={param}
      className={alert ? "alert" : ""}
      aria-disabled={locked}
      onClick={locked ? undefined : () => changeTab(destination(graph))}
    >
      <div className="wrapper">
        {spectrum ? (
          <SpectrumTile graph={graph} point={point} uv={uv} />
        ) : locked ? (
          <div className="lock">
            <h3>{graph.title}</h3>
            <TelemetryIcon name="lock" />
          </div>
        ) : (
          <>
            <div className="info">
              <div>
                <header>
                  <Title graph={graph} point={point} />
                  {alert && (
                    <span aria-label="Alert">
                      <TelemetryIcon name="alert" />
                    </span>
                  )}
                  <OffsetIcon />
                </header>
                {subtitle && <p className="subtitle">{subtitle}</p>}
              </div>
              <Reading graph={graph} unit={unit} point={point} />
            </div>
            {points && (
              <TilePlot
                window={window}
                points={points}
                param={param}
                unit={unit}
                interval={interval}
              />
            )}
          </>
        )}
      </div>
    </li>
  );
});
export function GridView({ chart, boardId, changeTab }: ViewProps) {
  return (
    <ul className="tile-list grid-view" data-view="grid">
      {graphs.map((graph) => {
        const id = graph.param;
        return (
          <GridItem
            key={id}
            graph={graph}
            boardId={boardId}
            changeTab={changeTab}
            unit={chart.units[id]}
            points={chart.data[propertyByParam[id]]}
            window={chart.window}
            interval={id === "TEMP" ? chart.periodMs / chart.buckets : 0}
            uv={id === "ABS" ? chart.data.UV?.at(-1) : undefined}
          />
        );
      })}
    </ul>
  );
}
