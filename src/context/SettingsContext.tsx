import { createContext, useContext, useSyncExternalStore } from "react";
import type { SettingsStore, Settings } from "../utils/settings";
import type { SocketSession } from "../svc/socketSession";
export const SettingsContext = createContext<SettingsStore | null>(null);
export function useSettingsStore() {
  const store = useContext(SettingsContext);
  if (!store) throw Error("Missing settings provider");
  return store;
}
export function useSetting<K extends keyof Settings>(key: K) {
  const store = useSettingsStore();
  return useSyncExternalStore(store.subscribe, () => store.getCurrent()[key]);
}

export function connectSettings(store: SettingsStore, session: SocketSession) {
  let previous: Settings | undefined;
  function apply() {
    const next = store.getCurrent();
    if (previous?.isStatic !== next.isStatic)
      session.dispatch({ type: "mode", mode: next.isStatic ? "static" : "live" });
    if (previous?.period !== next.period)
      session.dispatch({ type: "period", periodMs: next.period * 1000 });
    if (previous?.units !== next.units) session.dispatch({ type: "units", units: next.units });
    if (previous && next.isStatic && previous.dates !== next.dates)
      session.dispatch({ type: "refresh" });
    previous = next;
  }
  apply();
  return store.subscribe(apply);
}
