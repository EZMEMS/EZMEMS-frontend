import { TelemetryFilters } from "./TelemetryFilters";
import type { OpticalProps } from "./Tile";

export default function SpectrumView({ boardId, id, chart, children }: OpticalProps) {
  return (
    <>
      <TelemetryFilters id={id} boardId={boardId} />
      {children ?? (
        <div className="chart-space" data-view={id} data-time-format={chart.timeFormat} />
      )}
    </>
  );
}
