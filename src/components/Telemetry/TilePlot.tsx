import { createContext, memo, useContext, useMemo } from "react";
import type { Point } from "../../utils/formatTelemetry";
import { tileNumber } from "./Tile";
import {
  automatic,
  gaps,
  timePercent,
  visible,
  type Bounds,
  type Domain,
  type Gap,
} from "../../utils/chartPresentation";
import { temperatureBars } from "../../utils/temperatureBars";
import {
  presentation,
  gapPolicy,
  scalePolicy,
  type GapPolicy,
  type Mode,
} from "../../config/presentation";
import { useChartScale } from "../../utils/hooks/useChartScale";
type View = Domain & { scope?: string; mode?: Mode };
export const PlotWindow = createContext<View | null>(null);
export function tickIndices(n: number) {
  if (n <= 1) return n ? [0] : [];
  if (n <= 4) return [0, n - 1];
  return [0, n < 9 ? Math.round(n / 2) : Math.floor(n / 2), n - 1];
}
// Monotone cubic interpolation with control positions inside each adjacent pair.
function curve(
  values: number[],
  x: (i: number) => number,
  first: number,
  last: number,
  breaks: Set<number>,
) {
  let d = "",
    area = "";
  for (let i = first; i <= last;) {
    if (!Number.isFinite(values[i])) {
      i++;
      continue;
    }
    const start = i;
    while (i < last && !breaks.has(i + 1) && Number.isFinite(values[i + 1])) i++;
    const end = i;
    const slope = (j: number) => {
      const left = values[j]! - values[j - 1]!,
        right = values[j + 1]! - values[j]!;
      if (breaks.has(j) || !Number.isFinite(left)) return right;
      if (breaks.has(j + 1) || !Number.isFinite(right)) return left;
      return left * right <= 0
        ? 0
        : Math.sign(left) *
            Math.min(Math.abs(2 * left), Math.abs(2 * right), Math.abs(left + right) / 2);
    };
    let segment = "M" + x(start) + " " + values[start];
    for (let j = start; j < end; j++) {
      segment +=
        "C" +
        (2 * x(j) + x(j + 1)) / 3 +
        " " +
        (values[j]! + slope(j) / 3) +
        " " +
        (x(j) + 2 * x(j + 1)) / 3 +
        " " +
        (values[j + 1]! - slope(j + 1) / 3) +
        " " +
        x(j + 1) +
        " " +
        values[j + 1];
    }
    d += segment;
    area += segment + "V100H" + x(start) + "Z";
    i++;
  }
  return { d, area };
}
type Geometry = {
  gaps: Gap[];
  series: Point[];
  param: string;
  low: number;
  high: number;
  period: number;
  fill: string;
  width: number;
};
type Part = Geometry & { first: number; last: number };
// A cubic needs one neighbor on each side for its control slopes. Compare
// these too so a changing tail never leaves an obsolete join on screen.
function unchanged(a: Part, b: Part) {
  if (
    ((a.gaps.length > 0 || b.gaps.length > 0) && a.gaps !== b.gaps) ||
    a.first !== b.first ||
    a.last !== b.last ||
    a.low !== b.low ||
    a.high !== b.high ||
    a.param !== b.param ||
    a.period !== b.period ||
    a.width !== b.width ||
    a.fill !== b.fill ||
    a.series[0] !== b.series[0]
  )
    return false;
  if (a.series === b.series) return true;
  const margin = 1;
  for (let i = Math.max(0, b.first - margin); i <= b.last + margin; i++)
    if (a.series[i] !== b.series[i]) return false;
  return true;
}
const Shape = memo(function Shape({
  gaps,
  series,
  param,
  low,
  high,
  period,
  fill,
  width,
  first,
  last,
}: Part) {
  const y = (v: number) => (100 * (high - v)) / (high - low);
  const x = (i: number) =>
    period
      ? (100 * (series[i]!.timestamp - series[0]!.timestamp)) / period
      : series.length === 1
        ? 50
        : i * width;
  function line(key: string) {
    const values: number[] = [];
    for (let i = Math.max(0, first - 1); i <= Math.min(last + 1, series.length - 1); i++) {
      const v = series[i]!.values[key];
      values[i] = Number.isFinite(v) ? y(v as number) : NaN;
    }
    const { d, area } = curve(values, x, first, last, new Set(gaps.map((g) => g.right)));
    return (
      <>
        <path d={area} fill={fill} />
        <path
          d={d}
          stroke="var(--ink)"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
          fill="none"
        />
      </>
    );
  }
  return (
    <>
      {line(param)}
      {gaps.map(({ left, right, style, reason }) =>
        style === "empty" ? null : (
          <path
            key={right}
            data-gap={reason}
            d={
              "M" +
              x(left) +
              " " +
              y(series[left]!.values[param] as number) +
              "L" +
              x(right) +
              " " +
              y(series[right]!.values[param] as number)
            }
            stroke="var(--ink)"
            strokeWidth="3"
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeLinecap={style === "dotted" ? "round" : undefined}
            strokeDasharray={style === "dotted" ? "0 6" : undefined}
          />
        ),
      )}
    </>
  );
}, unchanged);

const Geometry = memo(function Geometry(props: Geometry) {
  const { series, param, period } = props;
  const last = series.length - 1;
  // Retain the full historical geometry. Only replace the join and live tail
  // when scales, historical inputs and the time origin are unchanged.
  let n = 0;
  while (series[n]?.historical) n++;
  if (
    props.gaps.length > 0 ||
    !period ||
    n < 64 ||
    n === series.length ||
    series.some((p) => !Number.isFinite(p.values[param]))
  )
    return <Shape {...props} first={0} last={last} />;
  const cut = n - 2;
  return (
    <>
      <Shape {...props} first={0} last={cut} />
      <Shape {...props} first={cut} last={last} />
    </>
  );
});
export function TilePlot({
  points,
  param,
  unit,
  window: domain,
  policy,
  manual,
}: {
  points: Point[];
  param: string;
  unit: string;
  window?: View | null;
  policy?: GapPolicy;
  manual?: Bounds;
}) {
  const shared = useContext(PlotWindow);
  const window = domain ?? shared;
  const bars = param === "TEMP";
  const duration = window ? window.to - window.from : 0;
  const mode = window?.mode ?? "live";
  const property = points[0]?.sample.property ?? "TEMP";
  const from = window?.from,
    to = window?.to;
  const series = useMemo(
    () => (from !== undefined && to !== undefined ? visible(points, { from, to }) : points),
    [points, from, to],
  );
  const columns = useMemo(
    () =>
      bars && from !== undefined && to !== undefined
        ? temperatureBars(series, { from, to }, "grid")
        : [],
    [bars, series, from, to],
  );
  const n = series.length;
  const scale = useMemo(() => scalePolicy(property, unit), [property, unit]);
  const range = useMemo(() => automatic(series, param, scale), [series, param, scale]);
  const breaks = useMemo(
    () => (bars ? [] : gaps(series, param, policy ?? gapPolicy(mode, duration, property))),
    [bars, series, param, policy, mode, duration, property],
  );
  const scope = JSON.stringify([
    window?.scope,
    points[0]?.sample.boardId,
    mode,
    duration,
    mode === "history" ? window?.from : null,
    param,
    unit,
  ]);
  const dots = useMemo(() => {
    const isolated: number[] = [];
    if (bars) return isolated;
    const starts = new Set(breaks.map((g) => g.right));
    let first = -1,
      last = -1;
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(series[i]!.values[param])) continue;
      if (first < 0 || starts.has(i)) {
        if (first >= 0 && first === last) isolated.push(last);
        first = i;
      }
      last = i;
    }
    if (last >= 0) isolated.push(last);
    return isolated;
  }, [series, n, breaks, param, bars]);
  const bounds = useChartScale(scope, range, scale, manual);
  if (!bounds || !range) return null;
  const { low, high } = bounds;
  const y = (v: number) => (100 * (high - v)) / (high - low);
  const width = 100 / (bars ? presentation.temperature.grid : Math.max(n - 1, 1));
  const x = (i: number) =>
    window ? timePercent(series[i]!.timestamp, window) : n === 1 ? 50 : i * width;
  const base = y(Math.max(low, Math.min(0, high)));
  const labels = tickIndices(n);
  if (labels.length === 3 && (x(labels[1]!) - x(0) < 38 || x(n - 1) - x(labels[1]!) < 38))
    labels.splice(1, 1);
  if (labels.length === 2 && x(n - 1) - x(0) < 32) labels.shift();
  const fill = "url(#gradient-" + param + ")";
  const layer = !bars && window && n >= 64;

  return (
    <div className="tile-plot" data-low={low} data-high={high}>
      <svg
        style={layer ? { transform: "translate3d(" + x(0) + "%,0,0)" } : undefined}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={"gradient-" + param}
            gradientUnits={bars ? "objectBoundingBox" : "userSpaceOnUse"}
            x2="0%"
            y2="100%"
          >
            <stop stopColor="var(--ink)" stopOpacity={bars ? 0.9 : 0.533} />
            <stop offset="1" stopColor="var(--ink)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {bars ? (
          columns.map(({ index, value }) => {
            const top = y(value);
            const height = Math.max(0.8, Math.abs(base - top));
            return (
              <rect
                key={index}
                x={duration ? (index + 0.1) * width : 50 - width * 0.4}
                width={width * 0.8}
                y={Math.min(100 - height, Math.min(top, base))}
                height={height}
                fill={fill}
                rx=".3"
              />
            );
          })
        ) : (
          <g transform={window && !layer ? "translate(" + x(0) + " 0)" : undefined}>
            <Geometry
              gaps={breaks}
              series={series}
              param={param}
              low={low}
              high={high}
              period={window ? duration || 1 : 0}
              width={!window ? width : 0}
              fill={fill}
            />
          </g>
        )}
      </svg>
      {dots.map((i) => (
        <i key={i} style={{ left: x(i) + "%", top: y(series[i]!.values[param] as number) + "%" }} />
      ))}
      {bars &&
        [0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="y-tick" style={{ top: i * 25 + "%" }}>
            <span>{tileNumber(high - ((high - low) * i) / 4, unit)}</span>
          </div>
        ))}
      {labels.map((i) => (
        <span
          className="x-tick"
          key={i}
          style={{
            left: x(i) + "%",
            transform: x(i) < 16 ? "none" : x(i) > 84 ? "translateX(-100%)" : "translateX(-50%)",
          }}
        >
          {new Date(series[i]!.timestamp).toTimeString().slice(0, 8)}
        </span>
      ))}
    </div>
  );
}
