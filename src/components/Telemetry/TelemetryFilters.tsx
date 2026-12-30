import { AddRecording } from "./Recordings";
import { localTime } from "../../utils/intervals";
import { DownloadStatus } from "./DownloadStatus";
import { config } from "../../config";
import type { Domain } from "../../utils/chartPresentation";
import { memo, useState } from "react";
import { useSetting, useSettingsStore } from "../../context/SettingsContext";
import { units } from "../../utils/registry";
import { changeBound, periods, steps, type Measurement, type Unit } from "../../utils/settings";
import useTelemetryDownloader from "../../utils/hooks/useTelemetryDownloader";
import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import { OffsetButton } from "./Commands";
import { isBasic } from "../../utils/registry";

export function Switch({
  off,
  on,
  active,
  toggle,
}: {
  off: string;
  on: string;
  active: boolean;
  toggle: () => void;
}) {
  return (
    <button className="mode-switch" aria-pressed={active} onClick={toggle}>
      <span>{off}</span>
      <span>{on}</span>
    </button>
  );
}

type Interaction = {
  zoom: Domain | null;
  onZoom: (dates: Domain | null) => void;
  tooltip: boolean;
  setTooltip: (show: boolean) => void;
};
function Dates({
  boardId,
  interaction,
}: {
  boardId: string;
  interaction: Interaction | undefined;
}) {
  const dates = useSetting("dates");
  const preview = interaction?.zoom ?? dates;
  const store = useSettingsStore();

  const download = useTelemetryDownloader();

  const [editing, setEditing] = useState<"from" | "to" | null>(null);
  function saveFile() {
    return download.downloadTelemetry({ boardId, tsFrom: preview.from, tsUntil: preview.to });
  }
  return (
    <>
      {(["from", "to"] as const).map((side) => {
        const local = localTime(preview[side]);
        const label = side === "from" ? "From" : "To";
        return (
          <div key={side} className="date-control">
            {label}
            <button
              aria-label={label}
              onClick={() => {
                if (interaction?.zoom) {
                  store.update({ dates: preview });
                  interaction.onZoom(null);
                }
                setEditing(editing === side ? null : side);
              }}
            >
              {local.slice(0, 10).split("-").reverse().join("/")} {local.slice(11, 19)}
              <TelemetryIcon name="calendar" />
            </button>
            {editing === side && (
              <input
                autoFocus
                type="datetime-local"
                aria-label={label + " date and time"}
                step="0.001"
                defaultValue={local}
                min={side === "to" ? localTime(dates.from) : undefined}
                max={side === "from" ? localTime(dates.to) : undefined}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.currentTarget.value = "";
                    event.currentTarget.blur();
                  }
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
                onBlur={(event) => {
                  const input = event.currentTarget;
                  if (input.value && input.validity.valid && input.value !== local) {
                    const value = new Date(input.value).getTime();
                    if (
                      Number.isFinite(value) &&
                      value !== dates[side] &&
                      (side === "from" ? value <= dates.to : value >= dates.from)
                    )
                      store.update({ dates: { ...dates, [side]: value } });
                  }
                  setEditing(null);
                }}
              />
            )}
          </div>
        );
      })}
      <button
        aria-label="To now"
        onClick={() => {
          const to = Date.now();
          if (to >= dates.from) {
            interaction?.onZoom(null);
            store.update({ dates: { ...dates, to } });
          }
        }}
      >
        ⏱️
      </button>
      <button
        aria-label="Download telemetry"
        disabled={!!editing || download.isDownloading}
        onClick={() => void saveFile()}
      >
        <TelemetryIcon name="dl" />
      </button>
      <AddRecording dates={preview} disabled={!!editing} />
      <DownloadStatus transfer={download} />
    </>
  );
}
function MeasurementFilters({ id, boardId }: { id: Measurement; boardId: string }) {
  const store = useSettingsStore();
  const unit = useSetting("units")[id];
  const custom = useSetting("custom");
  const range = useSetting("ranges")[id]?.[unit];
  return (
    <>
      <div className="filter-column">
        <label>
          Units
          <select
            value={unit}
            disabled={units[id].length < 2}
            onChange={(e) => store.selectUnit(id, e.target.value as Unit)}
          >
            {units[id].map((u) => (
              <option key={u} value={u}>
                {u === "°C" ? "Celsius" : u === "°F" ? "Fahrenheit" : u}
              </option>
            ))}
          </select>
        </label>
        <div>
          {isBasic(id) && (
            <OffsetButton
              boardId={boardId}
              param={id === "pH" ? "PH" : id}
              title={config.capabilities.telemetry.graphs.find((g) => g.tab === id)!.title}
            />
          )}
          {id === "EC" && <span>Measurement scale: High</span>}
        </div>
      </div>
      <div className="filter-column">
        <Switch
          off="Auto scaling"
          on="Custom Y axis"
          active={!!custom[id]}
          toggle={() => store.update({ custom: { ...custom, [id]: !custom[id] } })}
        />
        <div>
          {custom[id]
            ? (["min", "max"] as const).map((bound) => (
                <label key={bound}>
                  {bound === "min" ? "Min" : "Max"}
                  <input
                    type="number"
                    aria-label={bound}
                    step={steps[unit]}
                    value={range?.[bound] ?? ""}
                    onChange={(e) =>
                      store.update({
                        ranges: changeBound(store.getCurrent(), id, bound, e.target.value).ranges,
                      })
                    }
                  />
                  {unit}
                </label>
              ))
            : "No configuration for auto scaling."}
        </div>
      </div>
    </>
  );
}
export const TelemetryFilters = memo(function TelemetryFilters({
  id,
  boardId,
  interaction,
  openLegend,
  clearZoom,
}: {
  id: Measurement | "list";
  boardId: string;
  interaction?: Interaction;
  openLegend?: () => void;
  clearZoom?: () => void;
}) {
  const store = useSettingsStore();
  const isStatic = useSetting("isStatic");
  const period = useSetting("period");
  const [saveFailed, setSaveFailed] = useState(false);

  const spectrum = id === "ABS" || id === "T90";
  const mode = (
    <Switch
      off="Realtime"
      on="Static"
      active={isStatic}
      toggle={() => {
        interaction?.onZoom(null);
        clearZoom?.();
        store.update({ isStatic: !isStatic });
      }}
    />
  );
  const control = isStatic ? (
    <Dates key={boardId} boardId={boardId} interaction={interaction} />
  ) : (
    <label>
      Period
      <select
        value={period}
        onChange={(e) => store.update({ period: Number(e.target.value) as typeof period })}
      >
        {periods.map((p) => (
          <option key={p} value={p}>
            {p === 30 ? "30 sec" : p / 60 + " min"}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="telemetry-filters">
      {id === "list" ? (
        <>
          {mode}
          {control}
          <button className="legend" onClick={openLegend} aria-haspopup="dialog">
            View legend
          </button>
        </>
      ) : (
        <>
          <MeasurementFilters id={id} boardId={boardId} />
          <div className="filter-column">
            <div>
              {mode}
              <button className="save-default" onClick={() => setSaveFailed(!store.saveTab(id))}>
                <TelemetryIcon name="check" />
                Save as default settings
              </button>
              {saveFailed && <span role="alert">Could not save settings</span>}
            </div>
            <div>
              {control}
              {spectrum && (
                <small>Optical persistence {config.opticalPersistenceMs / 1000} s</small>
              )}
              {interaction && (
                <button
                  aria-label="Tooltip"
                  aria-pressed={interaction.tooltip}
                  onClick={() => interaction.setTooltip(!interaction.tooltip)}
                >
                  <TelemetryIcon name="eye" />
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
});
