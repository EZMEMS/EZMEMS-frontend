import { MarkerLayer } from "./Markers";
import { useRefinement } from "../../utils/hooks/useRefinement";
import { useMemo, useState } from "react";
import { timePercent, type Bounds, type Domain } from "../../utils/chartPresentation";
import { useChartScale } from "../../utils/hooks/useChartScale";
import {
  brushTimes,
  cursorTime,
  listAxes,
  listSeries,
  readingAt,
  type ListAxis,
} from "../../utils/listChart";
import { localLabel, manualBounds, yPercent } from "../../utils/singleChart";
import type { Settings } from "../../utils/settings";
import type { Point } from "../../utils/formatTelemetry";
import type { Property } from "../../utils/telemetryProperties";
import { chartNumber, type ViewProps } from "./Tile";
import { LineTrace, TimeLabels } from "./ChartMarks";
import { TimeBrush } from "./TimeBrush";

type Chart = ViewProps["chart"];
type Window = NonNullable<Chart["window"]>;
type Readings = Partial<Record<Property, Point>>;
interface AxisProps {
  axis: ListAxis;
  window: Window;
  domain: Domain;
  manual: Bounds | undefined;
  readings: Readings;
  column: number;
}
function Axis({ axis, window, domain, manual, readings, column }: AxisProps) {
  const { tab, lines, policy, target, color, unit } = axis;
  const duration = domain.to - domain.from;
  const scope = JSON.stringify([
    "scope" in window ? window.scope : null,
    window.mode,
    window.mode === "history" ? domain.from : null,
    duration,
    tab,
    unit,
    lines.map((s) => s.property),
  ]);
  const scale = useChartScale(scope, target, policy, manual);
  if (!scale) return null;
  const { low, high } = scale;
  const labels = [high, high - (high - low) / 3, low + (high - low) / 3, low].map((n) =>
    chartNumber(n, unit, true),
  );
  return (
    <>
      <div
        className="list-axis"
        data-axis={tab}
        data-low={low}
        data-high={high}
        style={{ color, gridColumn: column, minWidth: unit.length + 1 + "ch" }}
      >
        <b>{unit}</b>
        {labels.map((label, i) => (
          <span key={i}>{label}</span>
        ))}
      </div>
      {lines.map(({ points, color, param, property }) => {
        // The path origin moves with the first actual point. A clock-only
        // publication translates it without rebuilding its path string.
        const origin = points[0]!.timestamp;
        const offset = duration ? timePercent(origin, domain) : 0;
        const reading = readings[property];
        const value = reading?.values[param];
        return (
          <div key={property} className="list-layer" data-metric={property}>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ transform: "translateX(" + offset + "%)" }}
            >
              <LineTrace
                series={points}
                property={property}
                mode={window.mode}
                field={param}
                color={color}
                from={origin}
                to={origin + duration}
                low={low}
                high={high}
              />
            </svg>
            {reading && typeof value === "number" && value >= low && value <= high && (
              <i
                style={{
                  background: color,
                  left: timePercent(reading.timestamp, domain) + "%",
                  top: yPercent(value, scale) + "%",
                }}
              />
            )}
          </div>
        );
      })}
    </>
  );
}

interface PlotProps {
  chart: Chart;
  window: Window;
  tooltip: boolean;
  manual: Settings["ranges"] | undefined;
  zoom: Domain | null;
  onZoom: (zoom: Domain | null) => void;
  reload: () => void;
}
export function ListPlot({ chart, window, tooltip, manual, zoom, onZoom, reload }: PlotProps) {
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const { selected, finish } = useRefinement(chart, zoom);
  const domain = zoom ?? window;
  const historical = window.mode === "history";
  // Live vectors are already clipped by A2. A history response may extend
  // beyond the requested bounds, so only clip that vector in presentation.
  const from = historical ? window.from : null,
    to = historical ? window.to : null;
  const full = useMemo(
    () => listSeries(chart.data, chart.units, from !== null && to !== null ? { from, to } : null),
    [chart.data, chart.units, from, to],
  );
  const times = useMemo(() => (historical ? brushTimes(full) : []), [historical, full]);
  const series = useMemo(
    () => (zoom ? listSeries(selected, chart.units, zoom) : full),
    [zoom, full, selected, chart.units],
  );
  const axes = useMemo(() => listAxes(series), [series]);
  const cursor = pointer
    ? cursorTime(series, domain.from + pointer.x * (domain.to - domain.from))
    : undefined;
  const readings: Readings = {};
  let latest: number | undefined;
  for (const s of series) {
    const point = readingAt(s.points, cursor);
    if (!point) continue;
    readings[s.property] = point;
    if (latest === undefined || point.timestamp > latest) latest = point.timestamp;
  }
  const time = cursor ?? latest;
  const precise = domain.to - domain.from < 8000 || (time !== undefined && time % 1000 !== 0);
  const floating = pointer
    ? {
        left: pointer.x * 100 + "%",
        top: pointer.y * 100 + "%",
        transform:
          "translate(" +
          (pointer.x > 0.5 ? "calc(-100% - 12px)" : "12px") +
          "," +
          -pointer.y * 100 +
          "%)",
      }
    : undefined;
  return (
    <div
      className="list-plot"
      data-from={domain.from}
      data-to={domain.to}
      style={{
        gridTemplateColumns:
          (axes.length ? "repeat(" + axes.length + ",max-content) " : "") + "minmax(0,1fr)",
      }}
    >
      {axes.map((axis, index) => (
        <Axis
          key={axis.tab}
          axis={axis}
          column={axes.length - index}
          window={window}
          domain={domain}
          readings={readings}
          manual={manualBounds(manual?.[axis.tab]?.[axis.unit])}
        />
      ))}
      <div
        className="list-overlay"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setPointer({
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
          });
        }}
        onPointerLeave={() => setPointer(null)}
        onPointerCancel={() => setPointer(null)}
      >
        <MarkerLayer domain={domain} snap={(time) => cursorTime(series, time, true)} />
        <TimeLabels domain={domain} dates={chart.timeFormat.startsWith("DD")} />
        {!axes.some((a) => a.target) && (
          <div className="single-empty" role="status">
            No valid measurements
          </div>
        )}
        {tooltip && time !== undefined && (
          <div className={"list-card" + (zoom ? " shifted" : "")} role="tooltip" style={floating}>
            {!pointer && <h3>{zoom ? "Latest visible value" : "Latest measured value"}</h3>}
            <p>{localLabel(time, "full", precise)}</p>
            {series.map(({ property, name, color, param, unit }) => {
              const point = readings[property];
              if (!point) return null;
              const value = chartNumber(point.values[param], unit);
              return (
                <div
                  key={property}
                  data-reading={property}
                  data-time={point.timestamp}
                  aria-label={name}
                >
                  <i style={{ background: color }} />
                  <strong>
                    {value || "—"} {unit}
                  </strong>
                  {point.timestamp !== time && (
                    <small>{localLabel(point.timestamp, "full", true)}</small>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {historical && (
        <TimeBrush finish={finish} points={times} domain={window} zoom={zoom} onZoom={onZoom} />
      )}
      {zoom && (
        <button className="reload-selection" onClick={reload}>
          <span aria-hidden="true">⟳</span>Reload selection
        </button>
      )}
    </div>
  );
}
