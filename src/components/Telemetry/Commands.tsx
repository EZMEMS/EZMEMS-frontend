import { formatTelemetry } from "../../utils/formatTelemetry";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { useAuth } from "../../context/AuthContext";
import { useSetting } from "../../context/SettingsContext";
import {
  offsetLimits,
  openCommands,
  priming,
  startPriming,
  type Operation,
  type Outcome,
} from "../../svc/deviceCommands";
import { propertyByParam, type Parameter } from "../../utils/registry";
import type { Unit } from "../../utils/settings";
import { DeviceControls, useSocketSession } from "../WSMgr";
import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import { chartNumber } from "./Tile";
import "./Commands.css";

type Offset = { kind: "offset"; param: Exclude<Parameter, "UV">; title: string };
type Action = Offset | { kind: "identify" | "prime" };
type Active = { operation: Operation; action: Action };
type Finish = (result?: Outcome) => void;
const messages = {
  accepted: "Request accepted.",
  rejected: "Request rejected. Check the station before continuing.",
  uncertain:
    "Outcome unknown. The device may have received the command. Verify its state before sending another request.",
  blocked: "Operation stopped. Check the selected station, sensor and connection.",
  busy: "A command is already in progress.",
};
const Commands = createContext<((id: string, action: Action) => void) | null>(null);
export function CommandProvider({ children }: PropsWithChildren) {
  const session = useSocketSession(),
    auth = useAuth();
  const current = useRef<Operation | null>(null);
  const [active, setActive] = useState<Active>();
  const [notice, report] = useState("");
  useLayoutEffect(
    () => () => {
      const op = current.current;
      current.current = null;
      op?.close();
      if (op) setActive(undefined);
    },
    [session, auth],
  );
  const finish = useCallback((op: Operation, result?: Outcome) => {
    if (current.current !== op) return;
    current.current = null;
    op.close();
    setActive(undefined);
    const status = op.dispatched ? "uncertain" : result;
    if (status) report(op.id + " · " + messages[status]);
  }, []);
  const begin = useCallback(
    (id: string, action: Action) => {
      if (current.current || !session) return;
      const operation = openCommands(session, auth, id);
      if (!operation) {
        report(messages.blocked);
        return;
      }
      current.current = operation;
      report("");
      operation.signal.addEventListener("abort", () => finish(operation, "blocked"), {
        once: true,
      });
      setActive({ operation, action });
      if (action.kind === "identify")
        void operation.send({ kind: "identify" }).then((result) => finish(operation, result));
    },
    [session, auth, finish],
  );
  return (
    <Commands.Provider value={begin}>
      {children}
      {active && active.action.kind !== "identify" && (
        <CommandDialog {...active} finish={(result) => finish(active.operation, result)} />
      )}
      {(notice || active?.action.kind === "identify") && (
        <div className="command-notice" role="status">
          {notice || "Identifying docking station…"}
          {notice && (
            <button aria-label="Dismiss command status" onClick={() => report("")}>
              ×
            </button>
          )}
        </div>
      )}
    </Commands.Provider>
  );
}
export function OffsetButton({
  boardId,
  param,
  title,
}: {
  boardId: string;
  param: Offset["param"];
  title: string;
}) {
  const begin = useContext(Commands);
  const unit = useSetting("units")[param];
  if (!begin || !offsetLimits(propertyByParam[param], unit)) return null;
  return (
    <DeviceControls boardId={boardId}>
      <button
        type="button"
        aria-label="Offset"
        onClick={(e) => {
          e.stopPropagation();
          begin(boardId, { kind: "offset", param, title });
        }}
      >
        <TelemetryIcon name="offset-changer" />
      </button>
    </DeviceControls>
  );
}
export function StationAction({ id, kind }: { id: string; kind: "identify" | "prime" }) {
  const begin = useContext(Commands);
  return (
    <DeviceControls boardId={id}>
      <button className="station-action" onClick={() => begin?.(id, { kind })}>
        {kind === "identify" ? "Identify Docking Station" : "Start Priming"}
      </button>
    </DeviceControls>
  );
}
type DialogProps = Active & { finish: Finish };
function CommandDialog({ operation, action, finish }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="command-dialog"
      ref={ref}
      aria-label={action.kind === "prime" ? "Sensor Priming Process" : "Change offset"}
      onCancel={() => finish()}
      onClick={(e) => {
        if (e.target === e.currentTarget) finish();
      }}
    >
      <div>
        <button type="button" className="close" aria-label="Close command" onClick={() => finish()}>
          ×
        </button>
        {action.kind === "offset" ? (
          <OffsetForm operation={operation} action={action} finish={finish} />
        ) : (
          <Priming operation={operation} finish={finish} />
        )}
      </div>
    </dialog>
  );
}
const idle = () => () => {};
function CurrentValue({ param, id }: { param: Offset["param"]; id: string }) {
  const units = useSetting("units");
  const unit = units[param];
  const session = useSocketSession();
  const property = propertyByParam[param];
  const sample = useSyncExternalStore(session?.subscribe ?? idle, () =>
    session?.latestSample(id, property),
  );
  const value = sample && formatTelemetry(sample, units).values[param];
  return (
    <b>
      {chartNumber(value, unit) || "_"} {unit}
    </b>
  );
}
function OffsetForm({ operation, action, finish }: DialogProps & { action: Offset }) {
  const { param, title } = action;
  const name = propertyByParam[param];
  const unit = useSetting("units")[param] as Unit;
  const { initial, min, max, step } = offsetLimits(name, unit)!;
  const [value, setValue] = useState<string | number>(initial);
  const [sending, send] = useState(false);
  function submit(clear: boolean) {
    if (sending) return;
    send(true);
    void operation
      .send(clear ? { kind: "clear", name } : { kind: "set", name, unit, value })
      .then((result) => {
        if (result !== "busy") finish(result);
      });
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
    >
      <h2>Change {title === "Direct" ? "absorbance" : title.toLowerCase()} offset</h2>
      <p>
        Enter the desired offset value for the parameter. The new offset applies across the entire
        measurement range.
      </p>
      <div className="offset-values">
        <div>
          Current value
          <CurrentValue id={operation.id} param={param} />
        </div>
        <label>
          New value
          <input
            type="number"
            aria-label="New value"
            min={min}
            max={max}
            step={step}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          {unit}
        </label>
      </div>
      <p>
        Values in range {min} {unit} – {max} {unit} only
      </p>
      <footer>
        <button type="button" onClick={() => finish()}>
          Cancel
        </button>
        <button type="button" disabled={sending} onClick={() => submit(true)}>
          Set initial offset
        </button>
        <button type="submit" disabled={sending}>
          {sending ? "Sending…" : "Apply new offset"}
        </button>
      </footer>
    </form>
  );
}

function Priming({ operation, finish }: { operation: Operation; finish: Finish }) {
  const [index, select] = useState(0);
  const [elapsed, progress] = useState(0);
  const [status, update] = useState<"ready" | "running" | "done">("ready");
  const stop = useRef<(() => void) | null>(null);
  useLayoutEffect(() => () => stop.current?.(), []);
  const step = priming[index]!;
  const running = status === "running",
    done = status === "done",
    last = index === priming.length - 1;
  const percentage = Math.round(
    (100 * (index + (done ? 1 : elapsed / (step.seconds || 1)))) / priming.length,
  );
  function move(next: number) {
    progress(0);
    update("ready");
    select(next);
  }
  function next() {
    if (running || stop.current) return;
    if (done || !step.seconds) {
      if (last) finish();
      else move(index + 1);
      return;
    }
    update("running");
    stop.current = startPriming(operation, index, progress, (result) => {
      stop.current = null;
      if (result === "accepted") update("done");
      else finish(result);
    });
  }
  return (
    <>
      <h2>Sensor Priming Process</h2>
      <header>
        Step {index + 1} of {priming.length}
        <span>{percentage}%</span>
      </header>
      <progress max={100} value={percentage} />
      <div className="prime-step">
        <h3>{done ? "Completion" : step.title}</h3>
        {done ? (
          <p>{index === 0 ? "Sensor verified" : "Priming completed."}</p>
        ) : (
          <>
            {!running && (
              <p>
                {index === 0
                  ? "Insert the sensor into the docking station, verify that the sensor is empty, then press Next."
                  : step.seconds
                    ? "Press Next to start countdown."
                    : step.instruction}
              </p>
            )}
            {running && index === 1 && (
              <p>
                Pressure <CurrentValue id={operation.id} param="PRS" /> · Flow{" "}
                <CurrentValue id={operation.id} param="FLW" />
              </p>
            )}
            {!!step.seconds && <strong>{step.seconds - elapsed} s</strong>}
          </>
        )}
      </div>
      <footer>
        {running && <button onClick={() => finish()}>Abort</button>}
        {!running && !done && index === 1 && !last && (
          <button onClick={() => move(index + 1)}>Skip</button>
        )}
        {!running && index > 0 && <button onClick={() => move(index - 1)}>Back</button>}
        <button disabled={running} onClick={next}>
          {last && done ? "Complete" : "Next"}
        </button>
      </footer>
    </>
  );
}
