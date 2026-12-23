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
export function temperatureSeries(points: Point[], interval: number) {
  const result: Point[] = [];
  let previous = -Infinity;
  for (const point of points) {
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
// Monotone cubic interpolation on the equally spaced category axis.
function curve(values: number[], width: number) {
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
    let segment = "M" + start * width + " " + values[start];
    for (let j = start; j < end; j++) {
      segment +=
        "C" +
        (j + 1 / 3) * width +
        " " +
        (values[j]! + slope(j) / 3) +
        " " +
        (j + 2 / 3) * width +
        " " +
        (values[j + 1]! - slope(j + 1) / 3) +
        " " +
        (j + 1) * width +
        " " +
        values[j + 1];
    }
    d += segment;
    area += segment + "V100H" + start * width + "Z";
    i++;
  }
  return { d, area };
}
export function TilePlot({
  points,
  param,
  unit,
  interval,
}: {
  points: Point[];
  param: string;
  unit: string;
  interval: number;
}) {
  const bars = param === "TEMP";
  const series = bars ? temperatureSeries(points, interval) : points;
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
  if (bars && high > 0) high++;
  const y = (v: number) => (100 * (high - v)) / (high - low);
  const width = 100 / (bars ? n : Math.max(n - 1, 1));
  const x = (i: number) => (bars ? (i + 0.5) * width : n === 1 ? 50 : i * width);
  const fill = "url(#gradient-" + param + ")";
  const latest = series.at(-1)!.values[param] as number;
  const line = (key: string) => {
    const { d, area } = curve(
      series.map((p) => (Number.isFinite(p.values[key]) ? y(p.values[key] as number) : NaN)),
      width,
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
                y={y(v)}
                width={width * 0.8}
                height={Math.max(0, y(Math.max(0, low)) - y(v))}
                fill={fill}
                rx=".3"
              />
            );
          })
        ) : (
          <>
            {line(param)}
            {series.some((p) => p.values[param + "_NULL"] != null) && line(param + "_NULL")}
          </>
        )}
      </svg>
      {!bars && Number.isFinite(latest) && (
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
