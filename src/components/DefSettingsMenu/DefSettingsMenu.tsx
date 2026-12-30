import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSettingsStore } from "../../context/SettingsContext";
import { backupDirectory, pickDirectory } from "../../svc/autoBackupDB";
import { units } from "../../utils/registry";
import {
  periods,
  backups,
  steps,
  menuScales,
  changeBound,
  changeUnit,
  type Settings,
} from "../../utils/settings";
import "./DefSettingsMenu.css";

function FiltersSelector<T extends string | number>({
  label,
  options,
  value,
  select,
  display = String,
}: {
  label: string;
  options: readonly T[];
  value: T;
  select: (value: T) => void;
  display?: (value: T) => string;
}) {
  return (
    <div className="selector">
      <p className="selector-type">{label}</p>
      <div className="selector-container">
        <button
          type="button"
          className="selector-toggler"
          aria-label={label}
          disabled={options.length < 2}
        >
          <span>{display(value)}</span>

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="2rem"
            height="2rem"
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="m5 7.5 5 5 5-5"
            />
          </svg>
        </button>
        <div className="options">
          {options.map((option) => (
            <button
              type="button"
              key={option}
              className={"option" + (option === value ? " chosen" : "")}
              onClick={(e) => {
                select(option);
                e.currentTarget.blur();
              }}
            >
              {display(option)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
type Draft = { draft: Settings; update: (value: Settings) => void };
function DefaultUnitsList({ draft, update }: Draft) {
  return (
    <ul className="unit-list">
      {menuScales.map(
        ({ id, label }) =>
          units[id].length > 1 && (
            <li key={id}>
              <FiltersSelector
                label={label}
                options={units[id]}
                value={draft.units[id]}
                select={(unit) => update(changeUnit(draft, id, unit))}
                display={(u) => (u === "°C" ? "Celsius" : u === "°F" ? "Fahrenheit" : u)}
              />
            </li>
          ),
      )}
    </ul>
  );
}
function DefaultScalingList({ draft, update }: Draft) {
  return (
    <ul className="scales">
      {menuScales.map(({ id, label }) => {
        const enabled = draft.custom[id] ?? false;
        const unit = draft.units[id];
        const range = draft.ranges[id]?.[unit];
        return (
          <li key={id}>
            <div className="def_switcher__wrapper">
              <div className="def_title">{label}</div>
              <button
                type="button"
                className="switch"
                role="switch"
                aria-checked={enabled}
                aria-label={label}
                onClick={() => update({ ...draft, custom: { ...draft.custom, [id]: !enabled } })}
              >
                <span className="off-label">Auto scaling</span>
                <span className="on-label">Custom Y axis</span>
              </button>
            </div>
            {enabled && range && (
              <div className="bounds settings_version">
                {(["min", "max"] as const).map((field) => (
                  <div className="bound" key={field}>
                    <label htmlFor={id + field}>Y {field}</label>
                    <input
                      aria-label={label + " Y " + field}
                      type="number"
                      step={steps[unit]}
                      id={id + field}
                      value={range[field] ?? ""}
                      onChange={(e) => update(changeBound(draft, id, field, e.target.value))}
                    />
                    <span className="unit">{unit}</span>
                  </div>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
function AutoBackupConfigs({
  draft,
  update,
  directory,
  choose,
}: Draft & {
  directory: FileSystemDirectoryHandle | undefined;
  choose: (directory: FileSystemDirectoryHandle) => void;
}) {
  async function browse() {
    try {
      const handle = await pickDirectory(directory);
      if (handle) choose(handle);
    } catch {
      /* Dismissing the system picker keeps the previous draft. */
    }
  }
  return (
    <div className="backup">
      <h3>Automated backup</h3>
      <FiltersSelector
        label="Run every"
        options={backups}
        value={draft.backup}
        select={(backup) => update({ ...draft, backup })}
        display={(ms) => (ms === 0 ? "never" : ms === 3600000 ? "hourly" : "daily")}
      />
      <div className="directory">
        <label htmlFor="dir-name">Backup location</label>
        <div className="browse">
          <button type="button" onClick={browse}>
            Browse...
          </button>
          <input
            id="dir-name"
            readOnly
            value={directory ? ".../" + directory.name : ""}
            placeholder="No directory selected"
          />
        </div>
      </div>
    </div>
  );
}
export function DefSettingsMenu({ close }: { close: () => void }) {
  const store = useSettingsStore();
  const [draft, update] = useState(store.getDefaults);
  const [existing, setExisting] = useState<FileSystemDirectoryHandle>();
  const [chosen, choose] = useState<FileSystemDirectoryHandle>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    void backupDirectory().then(
      (dir) => {
        if (active.current && dir?.kind === "directory") setExisting(dir);
      },
      () => {},
    );
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", escape);
    return () => {
      active.current = false;
      window.removeEventListener("keydown", escape);
    };
  }, [close]);
  async function save() {
    if (saving) return;
    setSaving(true);
    const persisted = store.save(draft);
    const savedDirectory =
      !chosen ||
      (await backupDirectory(chosen).then(
        () => true,
        () => false,
      ));
    if (!active.current) return;
    setSaving(false);
    if (persisted && savedDirectory) close();
    else
      setError(
        "Settings applied for this session. Some preferences could not be saved. Check browser storage.",
      );
  }
  return createPortal(
    <div
      className="settings-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <header>
          <h2 id="settings-title">Default settings</h2>
          <button type="button" className="close" aria-label="Close" onClick={close}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M17 7L7 17M7 7L17 17"
              />
            </svg>
          </button>
        </header>
        <div className="columns">
          <div className="column">
            <div>
              <h3>Default measurements units</h3>
              <DefaultUnitsList {...{ draft, update }} />
            </div>
            <AutoBackupConfigs {...{ draft, update, choose }} directory={chosen ?? existing} />
          </div>
          <div className="divider" />
          <div className="column">
            <div>
              <h3>Default time stream</h3>
              <div className="stream">
                <FiltersSelector
                  label="Period"
                  options={periods}
                  value={draft.period}
                  select={(period) => update({ ...draft, period })}
                  display={(seconds) => (seconds === 30 ? "30 sec" : seconds / 60 + " min")}
                />
              </div>
            </div>
            <div>
              <h3>Default scale</h3>
              <DefaultScalingList {...{ draft, update }} />
            </div>
          </div>
        </div>
        <div className="actions">
          {error && <span role="alert">{error}</span>}
          <button type="button" className="cancel" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="submit" disabled={saving}>
            Set as default
          </button>
        </div>
      </form>
    </div>,
    document.getElementById("modal-root") ?? document.body,
  );
}
