import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth, type Auth } from "../../context/AuthContext";
import { boardApi, type Station } from "../../svc/boardApi";
import { placeApi } from "../../svc/placeApi";
import { buildTree, type PlaceNode } from "../../utils/hierarchy";
import { useBoardReports, useSocketSession, useConnections } from "../WSMgr";

interface Directory {
  auth: Auth;
  root: PlaceNode | null;
  members: Set<string>;
  valid: boolean;
}

export function useHierarchy() {
  const auth = useAuth();
  const location = useLocation();
  const session = useSocketSession();
  const boards = useBoardReports();
  const selectedBoard = useConnections()?.requestedBoard;
  const [loaded, setLoaded] = useState<Directory>();
  const [localSelection, setLocalSelection] = useState<string | null>(null);
  const directory = loaded?.auth === auth ? loaded : undefined;
  const selected = selectedBoard ?? localSelection;

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const token = await auth.getAccessTokenSilently(signal);
      if (signal.aborted) return;
      const [places, stations] = await Promise.all([
        placeApi.list(token, signal),
        boardApi.list(token, signal),
      ]);
      if (signal.aborted) return;
      const root = buildTree(places, stations);
      setLoaded({ auth, root, members: new Set(stations.map((s) => s.id)), valid: true });
    }
    void load().catch(() => {
      if (!signal.aborted)
        setLoaded((previous) =>
          previous?.auth === auth
            ? { ...previous, valid: false }
            : { auth, root: null, members: new Set(), valid: false },
        );
    });
    return () => controller.abort();
  }, [auth, location.key]);

  useLayoutEffect(() => {
    session?.setMembers(directory?.valid ? [...directory.members] : []);
  }, [session, directory]);

  // A complete snapshot can add stations for viewing, never assign them to a Place.
  const discovered = useMemo(() => {
    const extra: Station[] = [];
    if (boards)
      for (const id of boards.keys())
        if (!directory?.members.has(id)) extra.push({ id, placeId: null });
    return extra;
  }, [directory, boards]);

  useLayoutEffect(() => {
    if (!selected || !session) return;
    if (directory?.valid && !directory.members.has(selected) && !boards?.has(selected))
      session.selectBoard(null);
    else if (localSelection) session.selectBoard(localSelection);
    if (localSelection) setLocalSelection(null);
  }, [session, selected, localSelection, directory, boards]);

  const select = useCallback(
    (id: string) => {
      if (session) session.selectBoard(id);
      else setLocalSelection(id);
    },
    [session],
  );
  return { root: directory?.root, discovered, boards, selected, select };
}
