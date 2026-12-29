import { Markers } from "./Markers";
import { Recordings } from "./Recordings";
import { StationAction } from "./Commands";
import { lazy, memo, Suspense, useRef, useState, useSyncExternalStore } from "react";
import type { BoardInfo } from "../../svc/socketSession";
import { useUser } from "../../UserContext";
import { sensorName } from "../../utils/hierarchy";
import { epochMs, record, type Wire } from "../../utils/telemetryRows";
import { useSocketSession } from "../WSMgr";
import pic from "../../../resources/images/Image.svg";
import "./GeneralView.css";
const Renderer = lazy(() => import("./MultisensorRenderer"));
const diagnostics = {
  WiFi_DISCONNECT_TIME: "WiFi Disconnection",
  WiFi_CONNECT_TIME: "WiFi Connection",
  CLOUD_DISCONNECT_TIME: "Cloud Disconnection",
  CLOUD_CONNECT_TIME: "Cloud Connection",
  CAN_DISCONNECT_TIME: "CAN-Bus Disconnection",
  CAN_CONNECT_TIME: "CAN-Bus Connection",
  RESET_TIME: "Reset",
  ALGOP_RESET_TIME: "P-A Reset",
  ALGOF_RESET_TIME: "F-A Reset",
};
const date = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
function timestamp(value: unknown) {
  return epochMs(value) && Number.isFinite(new Date(value).getTime()) ? date.format(value) : "—";
}
function firmware(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xffffffff
    ? value.toString(16).toUpperCase().padStart(8, "0").match(/../g)?.join(".")
    : "—";
}
function hardware(value: unknown) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    !/^[\da-f]{1,4}$/i.test(String(value))
  )
    return "—";
  const code = parseInt(String(value), 16);
  return code >= 32 ? String.fromCharCode(code) : "—";
}
function Diagnostics({ wire }: { wire: Wire | undefined }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        title="Show connectivity statuses"
        aria-label="Show connectivity statuses"
        onClick={() => dialog.current?.showModal()}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="12" cy="12" r="10" />
          <ellipse cx="12" cy="12" rx="4" ry="10" />
          <path d="M2 12H22M4 6H20M4 18H20" />
        </svg>
      </button>
      <dialog
        aria-label="Connectivity status"
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <header>
            Connectivity status
            <button aria-label="Close connectivity status" onClick={() => dialog.current?.close()}>
              ×
            </button>
          </header>
          {Object.entries(diagnostics).map(([field, name]) => {
            const value = wire?.[field];
            return (
              <p key={field}>
                <span>Last {name}:</span>
                {epochMs(value) && value > 0
                  ? timestamp(value * 1000).replace(",", "")
                  : "__/__/____ __:__:__"}
              </p>
            );
          })}
        </div>
      </dialog>
    </>
  );
}
const idle = () => () => {};
function LastSensorTime({ id }: { id: string }) {
  const session = useSocketSession();
  const time = useSyncExternalStore(session?.subscribe ?? idle, () =>
    timestamp(session?.sensorTime(id)),
  );
  return (
    <p>
      <span>Last time connected: </span>
      {time}
    </p>
  );
}
const format = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  roundingMode: "trunc",
});
const Model = memo(function Model({ id, active }: { id: string; active: boolean }) {
  const session = useSocketSession();
  const sample = useSyncExternalStore(session?.subscribe ?? idle, () =>
    active ? session?.latestSample(id, "ACC")?.wire : undefined,
  );
  const { ACC_X: x, ACC_Y: y, ACC_Z: z } = sample ?? {};
  const valid = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
  const placeholder = <img src={pic} alt="Multisensor placeholder" />;
  return (
    <div className="sensor-model">
      <div>
        <Suspense fallback={placeholder}>
          {valid(x) && valid(y) && valid(z) ? (
            <Renderer ACC_X={x} ACC_Y={y} ACC_Z={z} />
          ) : (
            placeholder
          )}
        </Suspense>
      </div>
      <footer>
        {[x, y, z].map((v, i) => (
          <div key={i}>
            <small>{"XYZ"[i]}</small>
            {valid(v) ? format.format(v) : "_"} g
          </div>
        ))}
      </footer>
    </div>
  );
});
interface Props {
  id: string;
  list: boolean;
  info: BoardInfo | undefined;
  connected: boolean;
}
export const GeneralView = memo(function GeneralView({ id, list, info, connected }: Props) {
  const { sensorTypes } = useUser();
  const [expanded, expand] = useState(false);
  const [tab, change] = useState("General");
  const shown = !list || expanded;
  const station = info?.wire;
  const sensor = station?.SENSOR_ID;
  const valid =
    typeof sensor === "number" &&
    Number.isSafeInteger(sensor) &&
    sensor > 0 &&
    sensor !== 0xffffffff;
  const type = valid
    ? (sensorTypes as Readonly<Record<number, unknown>> | null)?.[sensor & 15]
    : null;
  const online = !!info?.fresh && connected;
  const inserted = info?.sensorConnected;
  return (
    <aside className={"general" + (shown ? "" : " collapsed")} aria-label="General">
      {list && (
        <button
          className="toggle-panel"
          aria-label={shown ? "Collapse details" : "General"}
          aria-expanded={shown}
          onClick={() => expand(!expanded)}
        >
          {shown ? "»" : "«"}
        </button>
      )}
      {shown && (
        <div className="general-body">
          <nav className="detail-tabs">
            {["General", "Markers", "Recording"].map((t) => (
              <button aria-pressed={tab === t} key={t} onClick={() => change(t)}>
                {t}
              </button>
            ))}
          </nav>
          {tab === "Markers" ? (
            <Markers />
          ) : tab === "Recording" ? (
            <Recordings />
          ) : (
            <>
              <div className="device-info">
                <header>
                  Docking Stations Info <Diagnostics wire={station} />
                </header>
                <p>
                  <span>Serial number: </span>
                  {id}
                </p>
                <p>
                  <span>Firmware version: </span>
                  {firmware(station?.FW_REV)}
                </p>
                <p>
                  <span>Hardware version: </span>
                  {hardware(station?.HW_REV)}
                </p>
                <p>
                  <span>Last time connected: </span>
                  {timestamp(info?.receivedAt)}
                </p>
                <p>
                  <span>Sample period: </span>
                  {epochMs(station?.ADC1_PERIOD) ? station.ADC1_PERIOD + " ms" : "—"}
                </p>
                <StationAction id={id} kind="identify" />
              </div>
              <div className="device-info">
                <header>Multisensor Info</header>
                <p>
                  <span>Fluidic connection: </span>
                  {record(type) && typeof type.name === "string" ? type.name : "—"}
                </p>
                <p>
                  <span>Sensor ID: </span>
                  {valid ? sensorName(sensor) : "No sensor found"}
                </p>
                <LastSensorTime id={id} />
                <StationAction id={id} kind="prime" />
              </div>
              <Model id={id} active={online && !!inserted} />
            </>
          )}
        </div>
      )}
    </aside>
  );
});
