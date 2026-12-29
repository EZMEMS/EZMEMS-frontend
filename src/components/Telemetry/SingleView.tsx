import { markerTime } from "../../utils/markerTime";
import { MarkerLayer } from "./Markers";
import { useRefinement } from "../../utils/hooks/useRefinement";
import { useManualBounds } from "../../utils/hooks/useManualBounds";
import { memo, useMemo, useState, type ReactNode } from "react";
import { LineTrace, TimeLabels } from "./ChartMarks";
import { autoscaleFields, presentation, type Mode } from "../../config/presentation";
import { useSetting, useSettingsStore } from "../../context/SettingsContext";
import {
  automatic,
  timePercent,
  visible,
  type Bounds,
  type Domain,
} from "../../utils/chartPresentation";
import type { Point } from "../../utils/formatTelemetry";
import { useChartScale } from "../../utils/hooks/useChartScale";
import type { Basic } from "../../utils/registry";
import { closest, localLabel, singleScale, traces, yPercent } from "../../utils/singleChart";
import { temperatureBars, type TemperatureBar } from "../../utils/temperatureBars";
import { TelemetryFilters } from "./TelemetryFilters";
import type { Property } from "../../utils/telemetryProperties";
import { stats, chartNumber, type ViewProps } from "./Tile";
import { TimeBrush } from "./TimeBrush";
import "./SingleView.css";

type Window = Domain & { scope?: string; mode: Mode };
type Props = Pick<ViewProps, "chart" | "boardId"> & {
  id: Basic;
  title: string;
  children: ReactNode;
};
const empty: Point[] = [];
export function SingleView({ chart, boardId, id, title, children }: Props) {
  const store = useSettingsStore();
  const dates = useSetting("dates");
  const unit = chart.units[id];
  const custom = useSetting("custom")[id];
  const range = useSetting("ranges")[id]?.[unit];
  const manualBoundsValue = useManualBounds(id + "/" + unit, custom, range);
  const [tooltip, setTooltip] = useState(true);
  const [selection, setSelection] = useState<{ source: Domain; zoom: Domain } | null>(null);
  const historical = chart.window?.mode === "history";
  const interaction = useMemo(
    () => ({
      zoom: historical && selection?.source === dates ? selection.zoom : null,
      onZoom: (zoom: Domain | null) => setSelection(zoom ? { source: dates, zoom } : null),
      tooltip,
      setTooltip,
    }),
    [selection, dates, tooltip, historical],
  );
  const metric = id === "pH" ? "PH" : id;
  const points = chart.data[metric] ?? empty;
  const from = chart.window?.from,
    to = chart.window?.to;
  const all = useMemo(
    () => (from === undefined || to === undefined ? empty : visible(points, { from, to })),
    [points, from, to],
  );
  const { zoom, onZoom } = interaction;
  const { selected, finish } = useRefinement(chart, zoom);
  const series = useMemo(
    () => (zoom ? visible(selected[metric] ?? empty, zoom) : all),
    [selected, metric, all, zoom],
  );
  const domain = zoom ?? chart.window;
  const mode = chart.window?.mode;
  const manual = manualBoundsValue;
  return (
    <>
      <TelemetryFilters boardId={boardId} id={id} interaction={interaction} />
      {children ?? (
        <div
          className="single-view"
          data-view={id}
          data-param={metric}
          data-time-format={chart.timeFormat}
        >
          {domain && mode && chart.window && (
            <>
              <SingleChart
                title={title}
                metric={metric}
                unit={unit}
                series={series}
                window={chart.window}
                domain={domain}
                manual={manual}
                tooltip={tooltip}
                zoomed={!!zoom}
                dates={chart.timeFormat.startsWith("DD")}
              />
              {mode === "history" && (
                <TimeBrush
                  finish={finish}
                  points={all}
                  domain={chart.window}
                  zoom={zoom}
                  onZoom={onZoom}
                />
              )}
              {zoom && (
                <button
                  className="reload-selection"
                  onClick={() => {
                    store.update({ dates: zoom });
                    onZoom(null);
                  }}
                >
                  <span aria-hidden="true">⟳</span>Reload selection
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}

interface ChartProps {
  title: string;
  metric: Property;
  field?: string;
  wavelength?: string;
  unit: string;
  series: Point[];
  window: Window;
  domain: Domain;
  manual: Bounds | undefined;
  tooltip: boolean;
  zoomed: boolean;
  dates: boolean;
}
export function SingleChart({
  field,
  wavelength,
  title,
  metric,
  unit,
  series,
  window,
  domain,
  manual,
  tooltip,
  zoomed,
  dates,
}: ChartProps) {
  const { mode, scope } = window;
  const { from, to } = domain;
  const duration = to - from;
  const lines = useMemo(() => traces(metric, field), [metric, field]);
  const policy = useMemo(() => singleScale(metric, unit), [metric, unit]);
  const target = useMemo(
    () =>
      automatic(
        series,
        metric,
        policy,
        lines
          .map((l) => l.field)
          .filter((field) => autoscaleFields[metric]?.includes(field) ?? true),
      ),
    [series, lines, policy, metric],
  );
  const key = JSON.stringify([
    scope,
    metric,
    unit,
    mode,
    duration,
    mode === "history" ? from : null,
  ]);
  const scale = useChartScale(key, target, policy, manual);
  const columns = useMemo(
    () => (metric === "TEMP" ? temperatureBars(series, { from, to }, "full") : null),
    [metric, series, from, to],
  );
  const latest = series.at(-1);
  if (!latest)
    return (
      <div role="status" className="single-empty">
        NO DATA FOUND
      </div>
    );
  if (!target || !scale)
    return (
      <div role="status" className="single-empty">
        No valid measurements
      </div>
    );
  const { low, high } = scale;

  const labels = new Set<string>();
  return (
    <div className="single-plot" data-low={low} data-high={high} data-from={from} data-to={to}>
      {Array.from({ length: 6 }, (_, i) => {
        const label = chartNumber(high - ((high - low) * i) / 5, unit, true);
        if (labels.has(label)) return null;
        labels.add(label);
        return (
          <div className="single-grid" key={i} style={{ top: i * 20 + "%" }}>
            <span>{label}</span>
          </div>
        );
      })}
      <MarkerLayer
        domain={domain}
        snap={(time) =>
          markerTime(
            series,
            time,
            lines.map((l) => l.field),
          )
        }
      />
      <TimeLabels domain={domain} dates={dates} />{" "}
      <Geometry
        series={series}
        metric={metric}
        mode={mode}
        from={from}
        to={to}
        lines={lines}
        columns={columns}
        low={low}
        high={high}
      />
      <Readout
        wavelength={wavelength}
        tooltip={tooltip}
        series={series}
        domain={domain}
        scale={scale}
        metric={metric}
        unit={unit}
        title={title}
        zoomed={zoomed}
        lines={lines}
        columns={columns}
      />
    </div>
  );
}

type Marks = {
  series: Point[];
  metric: Property;
  lines: ReturnType<typeof traces>;
  columns: TemperatureBar[] | null;
};
const Geometry = memo(function Geometry({
  series,
  metric,
  mode,
  from,
  to,
  lines,
  columns,
  low,
  high,
}: Marks & Domain & Bounds & { mode: Mode }) {
  const bounds = { low, high };
  // Like List, translate unchanged wavelength geometry as the live clock advances.
  const origin =
    mode === "live" && !columns && lines[0]?.field !== metric && to > from
      ? series[0]!.timestamp
      : from;
  const base = yPercent(Math.max(low, Math.min(0, high)), bounds);
  const width = 100 / presentation.temperature.full;
  return (
    <svg
      className="single-geometry"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {columns ? (
        columns.map(({ index, value }) => {
          // Clip the signed interval between zero and the value to the manual axis.
          if (Math.max(0, value) < low || Math.min(0, value) > high) return null;
          const top = yPercent(Math.min(high, Math.max(low, value)), bounds);
          const height = Math.max(0.4, Math.abs(top - base));
          return (
            <rect
              key={index}
              data-slot={index}
              data-value={value}
              x={to === from ? 50 - width * 0.4 : (index + 0.1) * width}
              width={width * 0.8}
              y={Math.min(100 - height, Math.min(top, base))}
              height={height}
              fill="var(--ink)"
              rx=".12"
            />
          );
        })
      ) : (
        <g
          transform={
            origin === from ? undefined : "translate(" + timePercent(origin, { from, to }) + " 0)"
          }
        >
          {lines.map((line) => (
            <LineTrace
              key={line.field}
              {...line}
              series={series}
              property={metric}
              mode={mode}
              from={origin}
              to={origin + (to - from)}
              low={low}
              high={high}
            />
          ))}
        </g>
      )}
    </svg>
  );
});

function Readout({
  wavelength,
  series,
  metric,
  lines,
  columns,
  domain,
  scale,
  unit,
  title,
  zoomed,
  tooltip,
}: Marks &
  Pick<ChartProps, "tooltip" | "title" | "unit" | "domain" | "zoomed"> & {
    scale: Bounds;
    wavelength: string | undefined;
  }) {
  const [pointer, move] = useState<{ x: number; y: number } | null>(null);
  const { from, to } = domain;
  const fraction = pointer?.x ?? 1;

  const count = presentation.temperature.full;
  const slot =
    to === from ? Math.floor(count / 2) : Math.min(count - 1, Math.floor(fraction * count));
  const bar = pointer ? columns?.find((b) => b.index === slot) : undefined;
  const active = !!pointer && (!columns || !!bar);
  const reading =
    active && !columns ? series[closest(series, from + (to - from) * fraction)]! : series.at(-1)!;
  const extra = metric === "PRS" || metric === "FLW";
  const value = (v: unknown, u = unit) => (chartNumber(v, u) || "_") + " " + u;
  const time = (t: number) =>
    localLabel(t, "full", to - from < 8000 || !!bar || (!!wavelength && t % 1000 !== 0));
  const style = active
    ? {
        left: 100 * pointer.x + "%",
        top: 100 * pointer.y + "%",
        transform:
          "translate(" +
          (pointer.x > 0.5 ? "calc(-100% - 12px)" : "12px") +
          "," +
          (wavelength ? -pointer.y * 100 + "%" : pointer.y > 0.5 ? "-100%" : "0") +
          ")",
      }
    : undefined;
  return (
    <div
      className="single-hit"
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        move({ x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height });
      }}
      onPointerLeave={() => move(null)}
      onPointerCancel={() => move(null)}
    >
      {!columns &&
        lines.map(({ field, color, dashed, width }) => {
          const v = reading.values[field];
          if (typeof v !== "number" || !Number.isFinite(v) || v < scale.low || v > scale.high)
            return null;
          return (
            <i
              key={field}
              style={{
                left: timePercent(reading.timestamp, domain) + "%",
                top: yPercent(v, scale) + "%",
                borderColor: color,
                background: dashed && active ? "transparent" : color,
                width: width === 1 ? 5 : 10,
              }}
            />
          );
        })}
      {bar && (
        <div
          className="active-slot"
          style={{
            width: 100 / count + "%",
            left: to === from ? 50 - 50 / count + "%" : (100 * slot) / count + "%",
          }}
        />
      )}
      {tooltip && (
        <div className={"single-card" + (zoomed ? " shifted" : "")} role="tooltip" style={style}>
          <h3>
            {active
              ? title + (bar ? " · " + presentation.temperature.aggregation : "")
              : zoomed || wavelength
                ? "Latest visible value"
                : "Latest measured value"}
          </h3>
          <div>{time(bar?.firstTime ?? reading.timestamp)}</div>
          {bar && bar.firstTime !== bar.lastTime && <div>– {time(bar.lastTime)}</div>}
          <strong>
            {value(bar?.value ?? reading.values[lines[0]!.field])}
            {wavelength && <small>{wavelength}</small>}
          </strong>
          {extra &&
            stats.map(([field, label]) => (
              <p key={field}>
                {label}:{" "}
                <span>
                  {value(reading.values[metric + "_" + field], field === "FRQ" ? "Hz" : unit)}
                </span>
              </p>
            ))}
        </div>
      )}
    </div>
  );
}
