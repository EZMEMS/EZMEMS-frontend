import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { deviceMgmtSvc } from "../../svc/deviceMgmt";
import { sensorGroupMgmtSvc, type Hierarchy, type Station } from "../../svc/sensorGroupMgmt";
import { epochMs } from "../../utils/telemetryRows";
import { useBoardsConnectivity, useSocketSession, useConnections } from "../WSMgr";

const week = 7 * 24 * 60 * 60 * 1000;
export function useHierarchy() {
  const auth = useAuth();
  const location = useLocation();
  const session = useSocketSession();
  const boards = useBoardsConnectivity();
  const connections = useConnections();
  const [loaded, setLoaded] = useState<{ auth: typeof auth; data: Hierarchy | null }>();
  const [localSelection, setLocalSelection] = useState<string | null>(null);
  const [extra, setExtra] = useState<Station[]>([]);
  const data = loaded?.auth === auth ? loaded.data : undefined;

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const token = await auth.getAccessTokenSilently(signal);
      if (signal.aborted) return;
      const [assets, stations] = await Promise.all([
        sensorGroupMgmtSvc.loadHierarchyById(token, signal),
        deviceMgmtSvc.getMyBoards(token, signal),
      ]);
      if (signal.aborted) return;
      setExtra((previous) =>
        previous.filter((item) => !stations.some((station) => station.id === item.id)),
      );
      setLoaded({ auth, data: { assets, stations } });
    }
    void load().catch(() => {
      if (!signal.aborted)
        setLoaded((previous) => (previous?.auth === auth ? previous : { auth, data: null }));
    });
    return () => controller.abort();
  }, [auth, location.key]);

  const hierarchy = useMemo(
    () => data && { ...data, stations: [...data.stations, ...extra] },
    [data, extra],
  );
  const ids = useMemo(() => hierarchy?.stations.map((s) => s.id), [hierarchy]);
  useEffect(() => {
    if (!data || !session || !boards || !ids) return;

    const known = new Set(ids);
    const discovered: Station[] = [];
    for (const [id, row] of boards) {
      const ts = row.serverReceivedTimestamp;
      if (!known.has(id) && !session.wasListed(id) && epochMs(ts) && Date.now() - ts < week)
        discovered.push({ id, parentId: "TOP_LEVEL" });
    }
    if (discovered.length) setExtra((previous) => [...previous, ...discovered]);
  }, [boards, ids, session, data]);

  useLayoutEffect(() => {
    if (!ids) return;
    if (data) session?.rememberListedBoards(data.stations);
    session?.setPollingBoards(ids);
    const current = session?.getConnections().requestedBoard ?? localSelection;
    if (current) session?.selectBoard(ids.includes(current) ? current : null);
    if (localSelection && (session || !ids.includes(localSelection))) setLocalSelection(null);
  }, [session, ids, localSelection, data]);

  const select = useCallback(
    (id: string) => {
      if (session) session.selectBoard(id);
      else setLocalSelection(id);
    },
    [session],
  );
  const selected = connections?.requestedBoard ?? localSelection;
  return { hierarchy, boards, selected, select };
}
