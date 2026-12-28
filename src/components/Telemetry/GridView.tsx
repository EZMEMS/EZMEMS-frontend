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
import { TilePlot, PlotWindow } from "./TilePlot";
import "./GridView.css";

const idle = () => () => {};
const GridItem = memo(function GridItem({
  graph,
  points,
  boardId,
  unit,
  changeTab,
  interval,
  uv,
  channels,
}: Omit<ViewProps, "chart"> & {
  graph: Graph;
  points: Point[] | undefined;
  unit: string;
  interval: number;
  uv: Point | undefined;
  channels: ViewProps["chart"]["channels"] | undefined;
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
          <SpectrumTile channels={channels ?? {}} graph={graph} point={point} uv={uv} />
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
            {points && <TilePlot points={points} param={param} unit={unit} interval={interval} />}
          </>
        )}
      </div>
    </li>
  );
});
export function GridView({ chart, boardId, changeTab }: ViewProps) {
  return (
    <PlotWindow value={chart.window}>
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
              interval={id === "TEMP" ? chart.periodMs / chart.buckets : 0}
              channels={id === "T90" || id === "ABS" ? chart.channels : undefined}
              uv={id === "ABS" ? chart.data.UV?.at(-1) : undefined}
            />
          );
        })}
      </ul>
    </PlotWindow>
  );
}
