import { useCallback, useEffect, useLayoutEffect, useMemo, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAuth, type Auth } from "../../context/AuthContext";
import type { Station } from "../../svc/boardApi";
import { changeDirectory, readDirectory, subtree, type DirectoryChange } from "../../svc/directory";
import type { PlaceNode } from "../../utils/hierarchy";
import { useBoardReports, useSocketSession, useConnections } from "../WSMgr";

interface Directory {
  auth: Auth;
  root: PlaceNode | null;
  members: Set<string>;
  valid: boolean;
}

function validated(auth: Auth, root: PlaceNode) {
  return { auth, root, members: new Set(subtree(root).stations.map((s) => s.id)), valid: true };
}
export function useHierarchy() {
  const auth = useAuth();
  const location = useLocation();
  const session = useSocketSession();
  const boards = useBoardReports();
  const selectedBoard = useConnections()?.requestedBoard;
  const [refresh, setRefresh] = useState(0);
  const operation = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [loaded, setLoaded] = useState<Directory>();
  const [localSelection, setLocalSelection] = useState<string | null>(null);
  const directory = loaded?.auth === auth ? loaded : undefined;
  const selected = selectedBoard ?? localSelection;

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    const controller = new AbortController();
    const { signal } = controller;
    setBusy(true);
    async function load() {
      const token = await auth.getAccessTokenSilently(signal);
      if (signal.aborted) return;
      const root = await readDirectory(token, signal);
      if (!signal.aborted) setLoaded(validated(auth, root));
    }
    void load()
      .catch(() => {
        if (!signal.aborted)
          setLoaded((previous) =>
            previous?.auth === auth
              ? { ...previous, valid: false }
              : { auth, root: null, members: new Set(), valid: false },
          );
      })
      .finally(() => {
        if (!signal.aborted) setBusy(false);
      });
    return () => {
      controller.abort();
      operation.current?.abort();
      operation.current = null;
    };
  }, [auth, location.key, refresh]);

  async function save(change: DirectoryChange) {
    if (
      !directory?.valid ||
      !directory.root ||
      busy ||
      operation.current ||
      !auth.can("/device-manager")
    )
      return;
    const controller = new AbortController();
    operation.current = controller;
    const { signal } = controller;
    setBusy(true);
    setFeedback("");
    try {
      const token = await auth.getAccessTokenSilently(signal);
      signal.throwIfAborted();
      const root = await changeDirectory(directory.root, change, token, signal);
      if (!signal.aborted) {
        setLoaded(validated(auth, root));
        setFeedback("Changes saved.");
      }
    } catch {
      if (!signal.aborted) {
        setFeedback(
          "Could not confirm all changes. Some may have applied. Review the refreshed hierarchy before trying again.",
        );
        setLoaded({ ...directory, valid: false });
        setRefresh((n) => n + 1);
      }
    } finally {
      if (!signal.aborted) {
        operation.current = null;
        setBusy(false);
      }
    }
  }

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
  return {
    root: directory?.root,
    discovered,
    boards,
    selected,
    select,
    busy,
    valid: directory?.valid,
    save,
    feedback,
    reload: () => setRefresh((n) => n + 1),
  };
}
