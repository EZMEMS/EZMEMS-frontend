import { createContext, memo, useContext, useMemo } from "react";
import type { Point } from "../../utils/formatTelemetry";
import { tileNumber } from "./Tile";
type Domain = { from: number; to: number };
export const PlotWindow = createContext<Domain | null>(null);
const steps: Record<string, number> = {
  mBar: 1,
  Bar: 0.01,
  PSI: 0.01,
  "L/min": 0.001,
  gpm: 0.001,
  "mS/cm": 0.01,
  "S/cm": 0.01,
  "µS/cm": 1,
  pH: 0.1,
  NTU: 0.1,
  AU: 0.01,
};
export function temperatureSeries(points: Point[], interval: number, preserveHistory = false) {
  const result: Point[] = [];
  let previous = -Infinity;
  for (const point of points) {
    if (preserveHistory && point.historical) {
      result.push(point);
      previous = -Infinity;
      continue;
    }
    const bucket = Math.floor(point.timestamp / interval);
    if (bucket === previous) result[result.length - 1] = point;
    else result.push(point);
    previous = bucket;
  }
  return result;
}
export function tickIndices(n: number) {
  if (n <= 1) return n ? [0] : [];
  if (n <= 4) return [0, n - 1];
  return [0, n < 9 ? Math.round(n / 2) : Math.floor(n / 2), n - 1];
}
// Monotone cubic interpolation with control positions inside each adjacent pair.
function curve(values: number[], x: (i: number) => number, first: number, last: number) {
  let d = "",
    area = "";
  for (let i = first; i <= last;) {
    if (!Number.isFinite(values[i])) {
      i++;
      continue;
    }
    const start = i;
    while (i < last && Number.isFinite(values[i + 1])) i++;
    const end = i;
    const slope = (j: number) => {
      const left = values[j]! - values[j - 1]!,
        right = values[j + 1]! - values[j]!;
      if (!Number.isFinite(left)) return right;
      if (!Number.isFinite(right)) return left;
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
  const margin = b.param === "TEMP" ? 0 : 1;
  for (let i = Math.max(0, b.first - margin); i <= b.last + margin; i++)
    if (a.series[i] !== b.series[i]) return false;
  return true;
}
const Shape = memo(function Shape({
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
      : param === "TEMP"
        ? (i + 0.5) * width
        : series.length === 1
          ? 50
          : i * width;
  if (param === "TEMP") {
    const base = y(Math.max(0, low));
    const bars = [];
    for (let i = first; i <= last; i++) {
      const p = series[i]!;
      const v = p.values.TEMP as number;
      if (!Number.isFinite(v)) continue;
      bars.push(
        <rect
          key={p.timestamp}
          x={x(i) - width * 0.4}
          y={Math.min(y(v), base)}
          width={width * 0.8}
          height={Math.abs(base - y(v)) || 0.5}
          fill={fill}
          rx=".3"
        />,
      );
    }
    return bars;
  }
  function line(key: string) {
    const values: number[] = [];
    for (let i = Math.max(0, first - 1); i <= Math.min(last + 1, series.length - 1); i++) {
      const v = series[i]!.values[key];
      values[i] = Number.isFinite(v) ? y(v as number) : NaN;
    }
    const { d, area } = curve(values, x, first, last);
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
      {series.some((p) => p.values[param + "_NULL"] != null) && line(param + "_NULL")}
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
    !period ||
    n < 64 ||
    n === series.length ||
    series.some((p) => !Number.isFinite(p.values[param]))
  )
    return <Shape {...props} first={0} last={last} />;
  const bars = param === "TEMP";
  const cut = bars ? n - 1 : n - 2;
  return (
    <>
      <Shape {...props} first={0} last={cut} />
      <Shape {...props} first={bars ? n : cut} last={last} />
    </>
  );
});
export function TilePlot({
  points,
  param,
  unit,
  interval,
  window: domain,
}: {
  points: Point[];
  param: string;
  unit: string;
  interval: number;
  window?: { from: number; to: number } | null;
}) {
  const shared = useContext(PlotWindow);
  const window = domain ?? shared;
  const bars = param === "TEMP";
  const series = useMemo(
    () => (bars ? temperatureSeries(points, interval, true) : points),
    [bars, points, interval],
  );
  const n = series.length;
  let low = Infinity,
    high = -Infinity;
  for (const p of series) {
    const v = p.values[param] as number;
    if (Number.isFinite(v)) {
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  if (low === Infinity) return null;
  low = bars ? (low < 0.5 ? low - 1 : 0.5) : low - (steps[unit] ?? 1);
  if (bars) high = Math.max(high, 0) + 1;
  const y = (v: number) => (100 * (high - v)) / (high - low);
  const width =
    bars && series.some((p) => p.historical)
      ? 100 / Math.max(32, n)
      : window && bars
        ? (100 * interval) / (window.to - window.from)
        : 100 / (bars ? n : Math.max(n - 1, 1));
  const x = (i: number) =>
    window
      ? (100 * (series[i]!.timestamp - window.from)) / (window.to - window.from)
      : bars
        ? (i + 0.5) * width
        : n === 1
          ? 50
          : i * width;
  const fill = "url(#gradient-" + param + ")";
  const layer = window && n >= 64;
  const latest = series.at(-1)!.values[param] as number;
  return (
    <div className="tile-plot">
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
        <g transform={window && !layer ? "translate(" + x(0) + " 0)" : undefined}>
          <Geometry
            series={series}
            param={param}
            low={low}
            high={high}
            period={window ? window.to - window.from : 0}
            width={bars || !window ? width : 0}
            fill={fill}
          />
        </g>
      </svg>
      {(!bars || n === 1) && Number.isFinite(latest) && (
        <i style={{ left: x(n - 1) + "%", top: y(latest) + "%" }} />
      )}
      {bars &&
        [0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="y-tick" style={{ top: i * 25 + "%" }}>
            <span>{tileNumber(high - ((high - low) * i) / 4, unit)}</span>
          </div>
        ))}
      {tickIndices(n).map((i) => (
        <span
          className="x-tick"
          key={i}
          style={{
            left: x(i) + "%",
            transform:
              n === 1 || (i !== 0 && i !== n - 1)
                ? "translateX(-50%)"
                : i === 0
                  ? "none"
                  : "translateX(-100%)",
          }}
        >
          {new Date(series[i]!.timestamp).toTimeString().slice(0, 8)}
        </span>
      ))}
    </div>
  );
}
