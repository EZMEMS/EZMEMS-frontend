import { useState, useSyncExternalStore } from "react";
import { useSocketSession } from "./WSMgr";
import { config } from "../config";
import { useSetting } from "../context/SettingsContext";
import { displayAlert, type Notice } from "../utils/notifications";
import { propertyByParam } from "../utils/registry";
import "./Alerts.css";

const idle = () => () => {};
const empty: Notice[] = [];
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "short" });
const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium" });
function useNotifications() {
  const session = useSocketSession();
  return useSyncExternalStore(
    session?.subscribe ?? idle,
    session?.notifications.get ?? (() => empty),
  );
}
export function AlertCount() {
  const count = useNotifications().length;
  return count ? (
    <span className="alert-count" aria-label={count + " active alerts"}>
      {count}
    </span>
  ) : null;
}
function Popup({ event }: { event: Notice }) {
  const session = useSocketSession();
  const [minutes, choose] = useState(1);
  const { current, threshold } = displayAlert(event, useSetting("units"));
  const graph = config.capabilities.telemetry.graphs.find(
    (g) => propertyByParam[g.param] === event.prop,
  );
  return (
    <article role="alert">
      <div>
        <p>
          Docking Station: <strong>{event.board}</strong>
        </p>
        <p>
          {graph?.title ?? event.prop} {graph?.subtitle} <strong>{current}</strong> | {threshold}{" "}
          {event.kind}
        </p>
        <p>
          Last time:{" "}
          {Number.isFinite(event.timestamp)
            ? time.format(event.timestamp) + ", " + date.format(event.timestamp)
            : "—"}
        </p>
        <select
          aria-label="Snooze duration"
          value={minutes}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {[60, 30, 15, 5, 1].map((m) => (
            <option key={m} value={m}>
              {m === 60 ? "1 hour" : m === 1 ? "1 minute" : m + " minutes"}
            </option>
          ))}
        </select>
      </div>
      <div>
        <button onClick={() => session?.notifications.dismiss(event)}>Acknowledge</button>
        <button onClick={() => session?.notifications.dismiss(event, minutes)}>Snooze</button>
      </div>
    </article>
  );
}
export function Notifications() {
  const active = useNotifications();
  return (
    <div className="notifications">
      {active.slice(0, 5).map((event) => (
        <Popup key={event.key} event={event} />
      ))}
    </div>
  );
}
