import "./Tile.css";
import { config } from "../../config";
import { maxDecimals } from "../../utils/registry";
import { tabs, type Tab, type useChartData } from "../../utils/hooks/useChartData";
import type { Point } from "../../utils/formatTelemetry";
import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import { SpectrumPlot } from "@optical-view";
import SpectrumIcon from "../IconComponents/SpectrumIcon";

export const { graphs, compact } = config.capabilities.telemetry;
export type ViewProps = {
  chart: ReturnType<typeof useChartData>;
  boardId: string;
  changeTab: (tab: Tab) => void;
};
export type OpticalProps = Pick<ViewProps, "chart" | "boardId"> & {
  id: import("../../utils/settings").Measurement;
  children: import("react").ReactNode;
};
export type Graph = (typeof graphs)[number];
export function destination(graph: Graph) {
  return tabs.find((t) => t.id === graph.tab)!;
}
const numbers = new Map<string, Intl.NumberFormat>();
export function tileNumber(value: unknown, unit: string, axis = false) {
  return chartNumber(value, unit, axis, unit === "NTU" ? 1 : undefined);
}
export function chartNumber(value: unknown, unit: string, axis = false, precision?: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "";
  const key = precision !== undefined ? unit + precision : axis && unit === "pH" ? "pH-axis" : unit;
  let formatter = numbers.get(key);
  if (!formatter) {
    const digits =
      precision ?? (unit === "Hz" ? 3 : (maxDecimals[unit as keyof typeof maxDecimals] ?? 0));
    formatter = new Intl.NumberFormat("en-US", {
      useGrouping: false,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      roundingMode: key === "pH" ? "halfExpand" : "trunc",
    } as Intl.NumberFormatOptions);
    numbers.set(key, formatter);
  }
  return formatter.format(value);
}
export function Title({ graph, point }: { graph: Graph; point: Point | undefined }) {
  const indicator = point?.values.FLW_INDICATOR;
  return (
    <h3>
      {graph.title}
      {graph.param === "FLW" && <span> ({String(indicator || "?")})</span>}
    </h3>
  );
}
export const stats = [
  ["MAX", "Max value"],
  ["MIN", "Min value"],
  ["UNFILTERED", "Unfiltered"],
  ["FRQ", "Frq"],
] as const;
export function Reading({
  graph,
  point,
  unit,
}: {
  graph: Graph;
  point: Point | undefined;
  unit: string;
}) {
  const id = graph.param;
  const value = tileNumber(point?.values[id], unit);
  return (
    <div className="reading">
      <p className="measure">
        <span>{value}</span>
        {value && unit}
      </p>
      {(id === "PRS" || id === "FLW") && (
        <div className="statistics">
          {stats.map(([field, label]) => {
            const suffix = field === "FRQ" ? "Hz" : unit;
            const formatted = tileNumber(point?.values[id + "_" + field], suffix);
            return (
              <p key={field}>
                {label}: {formatted && formatted + " " + suffix}
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}
export function OffsetIcon() {
  return (
    <button
      type="button"
      aria-disabled="true"
      aria-label="Offset unavailable"
      onClick={(e) => e.stopPropagation()}
    >
      <TelemetryIcon name="offset-changer" />
    </button>
  );
}
export function SpectrumTile({
  graph,
  point,
  uv,
  channels,
}: {
  graph: Graph;
  point: Point | undefined;
  uv: Point | undefined;
  channels: ViewProps["chart"]["channels"];
}) {
  return (
    <>
      <header className="spectrum-title">
        <h3>{graph.title}</h3>
        <SpectrumIcon name={graph.param} />
        <OffsetIcon />
      </header>
      <div
        className="spectrum-space"
        data-valid={channels[graph.param === "T90" ? "T90" : "ABS"]?.length}
        data-uv-valid={graph.param === "ABS" ? channels.UV?.length : undefined}
        data-nm={point?.spectrum?.length}
        data-uv={graph.param === "ABS" ? uv?.spectrum?.length : undefined}
      >
        <SpectrumPlot id={graph.param === "ABS" ? "ABS" : "T90"} readings={channels} />
      </div>
    </>
  );
}
