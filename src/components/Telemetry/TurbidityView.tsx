import { useRefinement } from "../../utils/hooks/useRefinement";
import { useManualBounds } from "../../utils/hooks/useManualBounds";
import { useMemo, useState } from "react";
import { useSetting, useSettingsStore } from "../../context/SettingsContext";
import { visible, type Domain } from "../../utils/chartPresentation";
import { brushTimes } from "../../utils/listChart";
import { propertyByParam } from "../../utils/registry";
import { DeviceControls } from "../WSMgr";
import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import { graphs, OffsetIcon, type OpticalProps } from "./Tile";
import { SingleChart } from "./SingleView";
import { TelemetryFilters } from "./TelemetryFilters";
import { TimeBrush } from "./TimeBrush";
import "./TurbidityView.css";

// The NTU registry never requests a spectrum tile.
export const SpectrumPlot = () => null;

export default function TurbidityView({ chart, boardId, id, children }: OpticalProps) {
  const { window, data, units, timeFormat } = chart;
  const dates = useSetting("dates");
  const store = useSettingsStore();
  const unit = units[id];
  const custom = useSetting("custom")[id];
  const range = useSetting("ranges")[id]?.[unit];
  const manualBoundsValue = useManualBounds(id + "/" + unit, custom, range);
  const [selection, select] = useState<{ source: Domain; zoom: Domain } | null>(null);
  const [hidden, hide] = useState<Record<string, boolean>>({});
  const from = window?.mode === "history" ? window.from : null;
  const to = window?.mode === "history" ? window.to : null;
  const zoom = from !== null && selection?.source === dates ? selection.zoom : null;
  const onZoom = (zoom: Domain | null) => select(zoom ? { source: dates, zoom } : null);
  const panels = useMemo(
    () =>
      graphs.flatMap((graph) => {
        if (graph.tab !== id) return [];
        const metric = propertyByParam[graph.param];
        const rows = data[metric];
        if (!rows?.length) return [];
        const points = from !== null && to !== null ? visible(rows, { from, to }) : rows;
        return points.length ? [{ graph, metric, points }] : [];
      }),
    [id, data, from, to],
  );
  const times = useMemo(() => (from === null ? [] : brushTimes(panels)), [panels, from]);
  const { selected, finish } = useRefinement(chart, zoom);
  const domain = zoom ?? window;
  return (
    <>
      <TelemetryFilters id={id} boardId={boardId} clearZoom={() => select(null)} />
      {children ??
        (window && domain && (
          <div className="turbidity" data-view={id}>
            {panels.length === 0 && <div role="status">NO DATA FOUND</div>}
            {panels.map(({ graph, points, metric }) => {
              const { param, subtitle } = graph;
              const label = id === "turb180" ? "Backscattered" : graph.title;
              return (
                <article key={param} data-param={param} data-metric={metric} data-wave={subtitle}>
                  <header>
                    <h3>{label}</h3>
                    {subtitle}
                    <DeviceControls boardId={boardId}>
                      <OffsetIcon />
                    </DeviceControls>
                    <button
                      aria-label={"Tooltip " + subtitle}
                      aria-pressed={!hidden[param]}
                      onClick={() => hide({ ...hidden, [param]: !hidden[param] })}
                    >
                      <TelemetryIcon name="eye" />
                    </button>
                  </header>
                  <div className="single-view">
                    <b className="turb-unit">{unit}</b>
                    <SingleChart
                      title={graph.title}
                      metric={metric}
                      field={param}
                      wavelength={subtitle ?? ""}
                      unit={unit}
                      series={zoom ? visible(selected[metric] ?? points, zoom) : points}
                      window={window}
                      domain={domain}
                      manual={manualBoundsValue}
                      tooltip={!hidden[param]}
                      zoomed={!!zoom}
                      dates={timeFormat.startsWith("DD")}
                    />
                  </div>
                </article>
              );
            })}
            {times.length > 1 && (
              <TimeBrush
                finish={finish}
                points={times}
                domain={window}
                zoom={zoom}
                onZoom={onZoom}
              />
            )}
            {zoom && (
              <button
                className="reload-selection"
                onClick={() => {
                  store.update({ dates: zoom });
                  select(null);
                }}
              >
                Reload selection
              </button>
            )}
          </div>
        ))}
    </>
  );
}
