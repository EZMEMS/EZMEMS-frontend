import { memo } from "react";
import { gapPolicy, type Mode } from "../../config/presentation";
import { timePercent, type Domain, type Bounds } from "../../utils/chartPresentation";
import type { Point } from "../../utils/formatTelemetry";
import { linePaths, timeTicks } from "../../utils/singleChart";
import type { Property } from "../../utils/telemetryProperties";

export function TimeLabels({
  domain,
  dates,
  intervals,
}: {
  domain: Domain;
  dates: boolean;
  intervals?: number;
}) {
  const ticks = timeTicks(domain, dates, intervals);
  return ticks.map(({ time, label }, i) => (
    <span
      className="single-tick"
      key={time}
      style={{
        left: timePercent(time, domain) + "%",
        transform:
          ticks.length === 1
            ? "translateX(-50%)"
            : i === 0
              ? "none"
              : i === ticks.length - 1
                ? "translateX(-100%)"
                : "translateX(-50%)",
      }}
    >
      {label}
    </span>
  ));
}

type LineProps = Domain &
  Bounds & {
    series: Point[];
    property: Property;
    mode: Mode;
    field: string;
    color: string;
    width?: number;
    dashed?: boolean;
  };
export const LineTrace = memo(function LineTrace({
  series,
  property,
  mode,
  field,
  color,
  width = 3,
  dashed = false,
  from,
  to,
  low,
  high,
}: LineProps) {
  const { line, solid, dotted, dots } = linePaths(
    series,
    field,
    { from, to },
    { low, high },
    gapPolicy(mode, to - from, property),
  );
  if (!line) return null;
  return (
    <g data-field={field} stroke={color} strokeWidth={width} fill="none">
      <path d={line} strokeDasharray={dashed ? "6 6" : undefined} />
      {solid && <path d={solid} data-gap="solid" />}
      {dotted && <path d={dotted} data-gap="dotted" strokeDasharray="0 6" strokeLinecap="round" />}
      {dots && <path d={dots} strokeLinecap="round" strokeWidth="6" />}
    </g>
  );
});
