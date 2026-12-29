import { useManualBounds } from "../../utils/hooks/useManualBounds";
import { useMemo, useState, type PointerEvent } from "react";
import { useSetting } from "../../context/SettingsContext";
import { scalePolicy } from "../../config/presentation";
import { automatic, timePercent, type Bounds } from "../../utils/chartPresentation";
import { useChartScale } from "../../utils/hooks/useChartScale";
import { closest, localLabel, yPercent } from "../../utils/singleChart";
import { uvRanges, type Channel } from "../../utils/registry";
import {
  colors,
  spectralBands,
  rangeLabel,
  spectrumNumber,
  channelSeries,
  spectrumHistory,
  snapshotBands,
} from "../../utils/spectrum";
import type { Spectrum, ChannelReading } from "../../utils/opticalPresentation";
import type { Point } from "../../utils/formatTelemetry";
import SpectrumIcon from "../IconComponents/SpectrumIcon";
import { TelemetryFilters } from "./TelemetryFilters";
import type { OpticalProps } from "./Tile";
import { LineTrace, TimeLabels } from "./ChartMarks";
import { SpectrumPlot } from "./SpectrumPlot";
import "./SpectrumView.css";
export { SpectrumPlot };

export default function SpectrumView({ boardId, id, chart, children }: OpticalProps) {
  const window = chart.window;
  const [choice, choose] = useState<Channel | null>(null);
  return (
    <>
      <TelemetryFilters id={id} boardId={boardId} />
      {children ??
        (window && (id === "ABS" || id === "T90") && (
          <SpectrumPanels
            key={window.mode === "history" ? window.from + "/" + window.to : "live"}
            id={id}
            choice={choice}
            choose={choose}
            chart={chart}
            window={window}
          />
        ))}
    </>
  );
}
type Window = NonNullable<OpticalProps["chart"]["window"]>;
const empty: Point[] = [];
function SpectrumPanels({
  choice,
  choose,
  id,
  chart,
  window,
}: {
  choice: Channel | null;
  choose: (channel: Channel) => void;
  id: Spectrum;
  chart: OpticalProps["chart"];
  window: Window;
}) {
  const { data, channels, units } = chart;
  const from = window.mode === "history" ? window.from : null,
    to = window.mode === "history" ? window.to : null;
  const history = useMemo(
    () => (from !== null && to !== null ? spectrumHistory(data, id, { from, to }) : null),
    [data, id, from, to],
  );
  const [position, select] = useState<number | null>(null);
  const bands = spectralBands(id);
  const times = history?.times;
  const index = position ?? (times?.length ?? 0) - 1;
  const at = times?.[index]?.timestamp;
  const snapshot = useMemo(
    () => (history && at !== undefined ? history.snapshot(at) : channels),
    [history, at, channels],
  );
  const readings = snapshotBands(id, snapshot);
  const channel =
    choice ??
    bands.find((c) => (history ? history.valid.has(c) : readings.some((v) => v.channel === c))) ??
    bands[0]!;
  const source = typeof channel === "number" ? id : "UV";
  const rows =
    (history ? history.streams.find((s) => s.source === source)?.points : data[source]) ?? empty;
  const series = useMemo(() => channelSeries(rows, channel), [rows, channel]);
  const unit = units[id];
  const custom = useSetting("custom")[id],
    range = useSetting("ranges")[id]?.[unit];
  const manual = useManualBounds(id + "/" + unit, custom, range);
  const name = id === "ABS" ? "Absorbance" : "Turbidity";
  const reading = readings.find((v) => v.channel === channel);
  return (
    <div className="spectra" data-view={id} data-param={id}>
      <article>
        <header>
          <h3>{name} Spectrum</h3>
          <SpectrumIcon name={id} />
        </header>
        <SpectrumPlot id={id} readings={snapshot} selected={channel} choose={choose} />
      </article>
      <article>
        <h4>Wavelength (nm)</h4>
        <div className="channel-buttons">
          {bands.map((c) => (
            <button
              key={c}
              style={{ borderColor: colors[c], background: channel === c ? colors[c] : undefined }}
              aria-pressed={channel === c}
              onClick={() => choose(c)}
            >
              {c}
              {typeof c === "string" && <small>({uvRanges[c]})</small>}
            </button>
          ))}
        </div>
        <h3 style={{ color: colors[channel] }}>
          {name} @ {rangeLabel(channel)}
        </h3>
        <ChannelChart
          key={channel}
          series={series}
          channel={channel}
          unit={unit}
          window={window}
          manual={manual}
          reading={reading}
          times={times}
          index={index}
          select={select}
          dates={chart.timeFormat.startsWith("DD")}
        />
        <div className="spectrum-key">
          <span style={{ color: colors[channel] }}>Measured</span>
        </div>
      </article>
    </div>
  );
}
interface ChannelProps {
  series: Point[];
  window: Window;
  channel: Channel;
  unit: string;
  manual: Bounds | undefined;
  reading: ChannelReading | undefined;
  times: readonly { timestamp: number }[] | undefined;
  index: number;
  select: (index: number) => void;
  dates: boolean;
}
function ChannelChart({
  series,
  window,
  channel,
  unit,
  manual,
  reading,
  times,
  index,
  select,
  dates,
}: ChannelProps) {
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, drag] = useState(false);
  const { from, to, mode } = window;
  const color = colors[channel];
  const property = series[0]?.sample.property ?? "ABS";
  const policy = useMemo(
    () => ({ ...scalePolicy(property, unit), lowerPadding: 0.5, upperPadding: 0.5 }),
    [property, unit],
  );
  const target = useMemo(() => automatic(series, "measured", policy), [series, policy]);
  const scale = useChartScale(
    JSON.stringify([mode, property, channel, to - from]),
    target,
    policy,
    manual,
  );
  const cursor = times?.[index]?.timestamp;
  const origin = series[0]?.timestamp ?? from;
  const offset = to === from ? 0 : timePercent(origin, window);
  const point = hover !== null ? series[closest(series, from + (to - from) * hover)] : undefined;
  const seen = point?.values.measured;
  const label = (t: number) => localLabel(t, "full", true);
  const x = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
  };
  function pick(fraction: number) {
    if (times?.length) select(closest(times, from + (to - from) * fraction));
  }
  const coordinate = (time: number, value: number) => {
    if (!scale || time < from || time > to || value < scale.low || value > scale.high) return;
    return { left: timePercent(time, window) + "%", top: yPercent(value, scale) + "%" };
  };
  const pin = reading && coordinate(reading.deviceTime, reading.value);
  const active = point && typeof seen === "number" ? coordinate(point.timestamp, seen) : undefined;
  return (
    <div
      className="channel-plot"
      style={{ color }}
      data-from={from}
      data-to={to}
      data-low={scale?.low}
      data-high={scale?.high}
      onPointerDown={(e) => {
        if (!times?.length || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag(true);
        setHover(null);
        pick(x(e));
      }}
      onPointerMove={(e) => {
        if (dragging) pick(x(e));
        else setHover(x(e));
      }}
      onPointerLeave={() => setHover(null)}
      onPointerUp={() => drag(false)}
      onPointerCancel={() => {
        drag(false);
        setHover(null);
      }}
      onLostPointerCapture={() => drag(false)}
    >
      <b>{unit}</b>
      {scale &&
        Array.from({ length: 5 }, (_, i) => (
          <div className="single-grid" key={i} style={{ top: i * 25 + "%" }}>
            <span>{spectrumNumber(scale.high - (i * (scale.high - scale.low)) / 4)}</span>
          </div>
        ))}
      <TimeLabels dates={dates} domain={window} intervals={dates || to - from < 8000 ? 3 : 5} />
      {scale && target ? (
        <svg
          className="single-geometry"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <g transform={"translate(" + offset + " 0)"}>
            <LineTrace
              property={property}
              series={series}
              field="measured"
              from={origin}
              to={origin + (to - from)}
              low={scale.low}
              high={scale.high}
              color={color}
              mode={mode}
              width={2}
            />
          </g>
        </svg>
      ) : (
        <div className="single-empty" role="status">
          No valid measurements
        </div>
      )}
      {cursor !== undefined && times && (
        <button
          type="button"
          className="timestamp-ruler"
          role="slider"
          aria-label="Timestamp"
          aria-valuemin={0}
          aria-valuemax={times.length - 1}
          aria-valuenow={index}
          aria-valuetext={label(cursor)}
          style={{ left: timePercent(cursor, window) + "%" }}
          onKeyDown={(e) => {
            const next = (
              {
                Home: 0,
                End: times.length - 1,
                ArrowLeft: index - 1,
                ArrowRight: index + 1,
                ArrowDown: index - 1,
                ArrowUp: index + 1,
              } as Record<string, number>
            )[e.key];
            if (next !== undefined) {
              e.preventDefault();
              select(Math.max(0, Math.min(next, times.length - 1)));
            }
          }}
        />
      )}
      {pin && <i style={pin} data-held={reading?.held} />}
      {active && <i style={active} />}
      <div
        className="channel-card"
        role="tooltip"
        data-time={reading?.deviceTime}
        data-held={reading?.held}
        style={
          cursor !== undefined
            ? {
                right: timePercent(cursor, window) > 50 ? "auto" : "1rem",
                left: timePercent(cursor, window) > 50 ? "1rem" : "auto",
              }
            : undefined
        }
      >
        {cursor !== undefined ? (
          <>
            Selected time
            <br />
            {label(cursor)}
          </>
        ) : (
          "Latest measured @ " + rangeLabel(channel)
        )}
        {reading && cursor !== reading.deviceTime && (
          <div>
            {reading.held ? "Retained · " : ""}
            {label(reading.deviceTime)}
          </div>
        )}
        <strong style={{ color }}>
          {reading ? spectrumNumber(reading.value) : "_"} {unit}
        </strong>
      </div>
      {active && point && typeof seen === "number" && (
        <div
          className="channel-card hover"
          style={{
            ...active,
            transform:
              "translate(" + ((hover ?? 0) > 0.5 ? "calc(-100% - 12px)" : "12px") + ",-50%)",
          }}
        >
          {rangeLabel(channel)}
          <br />
          {label(point.timestamp)}
          <strong style={{ color }}>
            {spectrumNumber(seen)} {unit}
          </strong>
        </div>
      )}
    </div>
  );
}
