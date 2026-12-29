import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSetting, useSettingsStore } from "../../context/SettingsContext";
import type { Domain } from "../../utils/chartPresentation";
import { axisColor, axisOptions, listMetrics, readLegend, saveLegend } from "../../utils/listChart";
import { changeBound, steps, type Measurement, type Settings } from "../../utils/settings";
import type { Property } from "../../utils/telemetryProperties";
import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import { Switch, TelemetryFilters } from "./TelemetryFilters";
import type { ViewProps } from "./Tile";
import { ListPlot } from "./ListPlot";
import "./ListView.css";

// TelemetryTab owns these choices across board and tab switches. Zoom and
// unsaved axis edits belong to the current list chart.
export function useListPreferences() {
  const [enabled, setEnabled] = useState<readonly Property[]>(readLegend);
  const [custom, setCustom] = useState(false);
  const [axis, setAxis] = useState<Measurement>(axisOptions[0]!.tab);
  return { enabled, setEnabled, custom, setCustom, axis, setAxis };
}
type Preferences = ReturnType<typeof useListPreferences>;

function Legend({
  preferences,
  available,
  close,
  clearZoom,
}: {
  preferences: Preferences;
  available: ReadonlySet<Property> | undefined;
  close: () => void;
  clearZoom: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const current = dialog.current!;
    current.showModal();
    return () => current.close();
  }, []);
  const { enabled, setEnabled, axis, setAxis } = preferences;
  function toggle(property: Property) {
    const next = listMetrics.filter(
      (m) => enabled.includes(m.property) !== (m.property === property),
    );
    const properties = next.map((m) => m.property);
    if (!next.some((m) => m.tab === axis)) {
      const fallback = next.find((m) => available?.has(m.property));
      if (fallback) setAxis(fallback.tab);
    }
    setEnabled(properties);
    clearZoom();
    setError(!saveLegend(properties));
  }
  return (
    <dialog
      className="list-legend"
      aria-label="Legend"
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <header>
          <h2>Legend</h2>
          <button aria-label="Close legend" onClick={close}>
            ×
          </button>
        </header>
        <h3>Name</h3>
        <ul>
          {listMetrics.map(({ name, property, color }) => {
            const present = available?.has(property);
            const shown = enabled.includes(property);
            return (
              <li key={property}>
                <i style={{ background: color }} />
                {name}
                <button
                  aria-label={name}
                  aria-pressed={shown}
                  data-available={!!present}
                  title={present ? (shown ? "Hide" : "Show") : "No data in this interval"}
                  onClick={() => toggle(property)}
                >
                  <TelemetryIcon name={present ? "eye" : "lock"} />
                </button>
              </li>
            );
          })}
        </ul>
        {error && <p role="alert">Legend changes are available for this session only.</p>}
      </div>
    </dialog>
  );
}

type Props = Pick<ViewProps, "chart" | "boardId"> & {
  preferences: Preferences;
  children: ReactNode;
};
export function ListView({ chart, boardId, preferences, children }: Props) {
  const store = useSettingsStore();
  const dates = useSetting("dates");
  const [selection, select] = useState<{ dates: Domain; zoom: Domain } | null>(null);
  const [legend, showLegend] = useState(false);
  const [tooltip, setTooltip] = useState(true);
  const [draft, setDraft] = useState<Settings["ranges"]>({});
  const [failed, setFailed] = useState(false);
  const { axis, setAxis, custom, setCustom } = preferences;
  const unit = chart.units[axis];
  const selectedAxis = axisOptions.find((m) => m.tab === axis)!;
  const defaults = useSetting("ranges");
  const ranges = useMemo(
    () => ({ ...store.getDefaults().ranges, ...draft }),
    [store, defaults, draft],
  );
  const manual = ranges[axis]?.[unit];
  const onZoom = (zoom: Domain | null) => select(zoom ? { dates, zoom } : null);
  const zoom =
    chart.window?.mode === "history" && selection?.dates === dates ? selection.zoom : null;
  const clearZoom = useCallback(() => select(null), []);
  const openLegend = useCallback(() => showLegend(true), []);
  return (
    <>
      <TelemetryFilters id="list" boardId={boardId} openLegend={openLegend} clearZoom={clearZoom} />
      {legend && (
        <Legend
          preferences={preferences}
          available={chart.available}
          close={() => showLegend(false)}
          clearZoom={clearZoom}
        />
      )}
      {children ?? (
        <div className="list-panel" data-view="list">
          <div className="telemetry-filters list-scaling">
            <Switch
              off="Auto scaling"
              on="Custom Y axis"
              active={custom}
              toggle={() => setCustom(!custom)}
            />
            {custom && (
              <>
                <label>
                  <i style={{ background: axisColor(selectedAxis) }} />
                  <select
                    aria-label="Y axis"
                    value={axis}
                    onChange={(e) => setAxis(e.target.value as Measurement)}
                  >
                    {axisOptions.map((m) => (
                      <option key={m.tab} value={m.tab}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </label>
                {(["min", "max"] as const).map((bound) => (
                  <label key={bound}>
                    {bound === "min" ? "Y min" : "Y max"}
                    <input
                      aria-label={bound}
                      type="number"
                      step={steps[unit]}
                      value={manual?.[bound] ?? ""}
                      onChange={(e) => {
                        const next = changeBound(
                          { ...store.getCurrent(), ranges },
                          axis,
                          bound,
                          e.target.value,
                        );
                        setDraft({ ...draft, [axis]: next.ranges[axis]! });
                      }}
                    />
                    {unit}
                  </label>
                ))}
                <button
                  className="save-default"
                  onClick={() => setFailed(!store.saveListAxis(axis, ranges))}
                >
                  <TelemetryIcon name="check" />
                  Save as default settings
                </button>
                {failed && <span role="alert">Could not save settings</span>}
              </>
            )}
            <button
              aria-label="Tooltip"
              aria-pressed={tooltip}
              onClick={() => setTooltip(!tooltip)}
            >
              <TelemetryIcon name="eye" />
            </button>
          </div>
          {chart.window && (
            <ListPlot
              chart={chart}
              window={chart.window}
              tooltip={tooltip}
              manual={custom ? ranges : undefined}
              zoom={zoom}
              onZoom={onZoom}
              reload={() => {
                if (zoom) store.update({ dates: zoom });
                clearZoom();
              }}
            />
          )}
        </div>
      )}
    </>
  );
}
