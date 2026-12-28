import { memo } from "react";
import type { Point } from "../../utils/formatTelemetry";
import { tileNumber } from "./Tile";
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
function curve(values: number[], x: (i: number) => number) {
  let d = "",
    area = "";
  for (let i = 0; i < values.length;) {
    if (!Number.isFinite(values[i])) {
      i++;
      continue;
    }
    const start = i;
    while (Number.isFinite(values[i + 1])) i++;
    const end = i;
    const slope = (j: number) => {
      const left = values[j]! - values[j - 1]!,
        right = values[j + 1]! - values[j]!;
      if (j === start) return right;
      if (j === end) return left;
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
// Scrolling the live axis only changes the SVG translation between data revisions.
const Lines = memo(function Lines({
  series,
  param,
  low,
  high,
  period,
  fill,
}: {
  series: Point[];
  param: string;
  low: number;
  high: number;
  period: number;
  fill: string;
}) {
  const y = (v: number) => (100 * (high - v)) / (high - low);
  const x = (i: number) =>
    period
      ? (100 * (series[i]!.timestamp - series[0]!.timestamp)) / period
      : series.length === 1
        ? 50
        : (i * 100) / (series.length - 1);
  const line = (key: string) => {
    const { d, area } = curve(
      series.map((p) => (Number.isFinite(p.values[key]) ? y(p.values[key] as number) : NaN)),
      x,
    );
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
  };

  return (
    <>
      {line(param)}
      {series.some((p) => p.values[param + "_NULL"] != null) && line(param + "_NULL")}
    </>
  );
});

export function TilePlot({
  points,
  param,
  unit,
  interval,
  window,
}: {
  points: Point[];
  param: string;
  unit: string;
  interval: number;
  window?: { from: number; to: number } | null;
}) {
  const bars = param === "TEMP";
  const series = bars ? temperatureSeries(points, interval, true) : points;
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
  const latest = series.at(-1)!.values[param] as number;
  return (
    <div className="tile-plot">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={"gradient-" + param} x2="0%" y2="100%">
            <stop stopColor="var(--ink)" stopOpacity={bars ? 0.9 : 0.533} />
            <stop offset="1" stopColor="var(--ink)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {bars ? (
          series.map((p, i) => {
            const v = p.values[param] as number;
            if (!Number.isFinite(v)) return null;
            return (
              <rect
                key={p.timestamp}
                x={x(i) - width * 0.4}
                y={Math.min(y(v), y(Math.max(0, low)))}
                width={width * 0.8}
                height={Math.abs(y(Math.max(0, low)) - y(v)) || 0.5}
                fill={fill}
                rx=".3"
              />
            );
          })
        ) : (
          <g transform={window ? "translate(" + x(0) + " 0)" : undefined}>
            <Lines
              series={series}
              param={param}
              low={low}
              high={high}
              period={window ? window.to - window.from : 0}
              fill={fill}
            />
          </g>
        )}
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
