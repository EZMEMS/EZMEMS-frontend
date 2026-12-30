import { MarkerProvider } from "./Markers";
import { RecordingProvider } from "./Recordings";
import { CommandProvider } from "./Commands";
import { GeneralView } from "./GeneralView";
import { isBasic } from "../../utils/registry";
import { ListView, useListPreferences } from "./ListView";
import { SingleView } from "./SingleView";
import { CompactView } from "./CompactView";
import { GridView } from "./GridView";
import { useEffect, useMemo, useState } from "react";
import { HierarchyPanel } from "../HierarchyTree/HierarchyTree";
import { useHierarchy } from "../HierarchyTree/useHierarchy";
import { useConnections, useSocketSession } from "../WSMgr";
import { useAuth } from "../../context/AuthContext";
import { useSetting, useSettingsStore } from "../../context/SettingsContext";
import { createChartHistory, type ChartHistory } from "../../svc/chartHistory";
import { statusOf } from "../../utils/hierarchy";
import { tabs, tile, useChartData, type Tab } from "../../utils/hooks/useChartData";
import { TabsNavIcon } from "../IconComponents/TabsNavIcon";
import { TelemetryIcon } from "../IconComponents/TelemetryIcon";
import OpticalView from "@optical-view";
import unselected from "../../../resources/images/telemetry/schema_notSelected.png";
import disconnected from "../../../resources/images/telemetry/schema_notInserted.png";
import "./TelemetryLayout.css";

const statuses = {
  CONNECTED: ["check", "State: OK"],
  OUTSERTED: ["warning", "Not inserted"],
  UNCONNECTED: ["error", "Not connected"],
  ERROR: ["error", "Not connected"],
  WAITING: ["warning", "Loading..."],
} as const;
function Placeholder({
  text,
  history,
  waiting = false,
}: {
  text: string;
  history?: () => void;
  waiting?: boolean;
}) {
  return (
    <div className="telemetry-placeholder" role="status">
      <img src={history || waiting ? disconnected : unselected} alt="" />
      <p>{text}</p>
      {history && (
        <button onClick={history}>
          <TelemetryIcon name="list" />
          History
        </button>
      )}
    </div>
  );
}
function ChartArea({
  boardId,
  tab,
  cache,
  offline,
  history,
  changeTab,
}: {
  boardId: string;
  tab: Tab;
  cache: ChartHistory;
  offline: boolean;
  history: () => void;
  changeTab: (tab: Tab) => void;
}) {
  const isStatic = useSetting("isStatic");
  const list = useListPreferences();
  const chart = useChartData(
    boardId,
    tab,
    cache,
    !offline || (isStatic && !tile(tab.id)),
    list.enabled,
  );
  const connections = useConnections();
  function placeholder() {
    if (offline && (!isStatic || tile(tab.id)))
      return (
        <Placeholder
          text="Multisensor not inserted or Docking Station not connected. Only Telemetry history is available."
          history={history}
        />
      );
    if (chart.isLoading)
      return <div className="chart-loader" role="status" aria-label="Loading..." />;
    if (chart.error) return <div role="alert">{chart.error}</div>;
    if (tab.id === "list" && chart.isNoData && (!list.enabled.length || chart.available?.size))
      return <Placeholder text="No selected measurements available" />;
    if (chart.isNoData) {
      if (isStatic) return <Placeholder text="NO DATA FOUND" />;
      return (
        <Placeholder
          waiting
          text={
            connections?.live.phase === "open"
              ? "Waiting for telemetry..."
              : "Telemetry socket unavailable"
          }
        />
      );
    }
    return null;
  }
  const message = placeholder();
  if (tab.id === "list")
    return (
      <ListView key={boardId} chart={chart} boardId={boardId} preferences={list}>
        {message}
      </ListView>
    );
  if (isBasic(tab.id))
    return (
      <SingleView
        key={boardId + "/" + tab.id}
        id={tab.id}
        title={tab.title}
        chart={chart}
        boardId={boardId}
      >
        {message}
      </SingleView>
    );
  if (tab.id !== "grid" && tab.id !== "compact")
    return (
      <OpticalView key={boardId + "/" + tab.id} id={tab.id} chart={chart} boardId={boardId}>
        {message}
      </OpticalView>
    );
  if (message) return message;
  if (tab.id === "compact")
    return <CompactView chart={chart} boardId={boardId} changeTab={changeTab} />;
  return <GridView chart={chart} boardId={boardId} changeTab={changeTab} />;
}

export function TelemetryLayout() {
  const tree = useHierarchy();
  const { selected, boards } = tree;
  const session = useSocketSession();
  const connections = useConnections();
  const auth = useAuth();
  const cache = useMemo(() => createChartHistory(auth), [auth, session]);
  useEffect(() => () => cache.clear(), [cache]);
  const store = useSettingsStore();
  const [tab, changeTab] = useState(tabs[0]!);
  const info = selected ? boards?.get(selected) : undefined;
  const connected = connections?.connectivity.phase === "open";
  const status = connected ? (statusOf(info) ?? (info ? "WAITING" : "UNCONNECTED")) : "UNCONNECTED";
  const [icon, label] = statuses[status];
  function history() {
    if (tile(tab.id)) changeTab(tabs.find((t) => t.id === "list")!);
    store.update({ isStatic: true });
  }
  return (
    <div className="telemetry-layout">
      <HierarchyPanel {...tree} />
      <main className="telemetry-main">
        <CommandProvider>
          <header className="telemetry-header">
            {selected ? (
              <>
                <h2 title={selected}>Docking station {selected}</h2>
                <p
                  className={status === "CONNECTED" ? "success" : ""}
                  title={connected ? label : "Connectivity socket unavailable"}
                >
                  <TelemetryIcon name={icon} />
                  {label}
                </p>
              </>
            ) : null}
            <nav aria-label="Telemetry">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  aria-label={t.title}
                  title={t.title}
                  aria-pressed={t === tab}
                  onClick={() => changeTab(t)}
                >
                  <TabsNavIcon name={t.id} />
                </button>
              ))}
            </nav>
          </header>
          {!selected ? (
            <Placeholder text="Select a Docking Station or Multisensor to get started." />
          ) : (
            <RecordingProvider
              key={selected}
              board={selected}
              root={tree.root}
              extra={tree.discovered.map((b) => b.id)}
              view={(id, dates) => {
                tree.select(id);
                changeTab(tabs.find((t) => t.id === "list")!);
                store.update({ isStatic: true, dates });
              }}
            >
              <MarkerProvider board={selected}>
                <section
                  className={
                    tile(tab.id) ? "tiles" : tab.id === "list" ? "list-view" : "measurement-view"
                  }
                >
                  <ChartArea
                    boardId={selected}
                    tab={tab}
                    cache={cache}
                    offline={status !== "CONNECTED"}
                    history={history}
                    changeTab={changeTab}
                  />
                  {(tile(tab.id) || tab.id === "list") && (
                    <GeneralView
                      key={selected}
                      id={selected}
                      list={tab.id === "list"}
                      info={info}
                      connected={connected}
                    />
                  )}
                </section>
              </MarkerProvider>
            </RecordingProvider>
          )}
        </CommandProvider>
      </main>
    </div>
  );
}
