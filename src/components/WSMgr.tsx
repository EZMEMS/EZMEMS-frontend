import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { useUser } from "../UserContext";
import { createSettings } from "../utils/settings";
import { SettingsContext, connectSettings } from "../context/SettingsContext";
import { useAuth, type Auth } from "../context/AuthContext";
import { createSocketSession, type SocketSession } from "../svc/socketSession";

const SessionContext = createContext<SocketSession | null>(null);
export function useSocketSession() {
  return useContext(SessionContext);
}
const idle = () => () => {};
const empty = () => null;
export function useConnections() {
  const session = useSocketSession();
  return useSyncExternalStore(session?.subscribe ?? idle, session?.getConnections ?? empty);
}
export function useBoardReports() {
  const session = useSocketSession();
  return useSyncExternalStore(session?.subscribe ?? idle, session?.getBoards ?? empty);
}
export function useTelemetryState() {
  const session = useSocketSession();
  return useSyncExternalStore(session?.subscribe ?? idle, session?.getTelemetry ?? empty);
}

// Device controls opt in here. Date and history controls use the selection directly.
export function DeviceControls({ boardId, children }: PropsWithChildren<{ boardId: string }>) {
  const session = useSocketSession();
  const allowed = useSyncExternalStore(
    session?.subscribe ?? idle,
    () => session?.canCommand(boardId) ?? false,
  );
  return allowed ? children : null;
}

export function WSMgr({ children }: PropsWithChildren) {
  const [settings] = useState(createSettings);
  useEffect(() => settings.initialize(), [settings]);
  const auth = useAuth();
  const { sessionUUID } = useUser();
  const [owner, setOwner] = useState<{ session: SocketSession; id: string; auth: Auth } | null>(
    null,
  );
  useEffect(() => {
    if (!sessionUUID || !auth.isAuthenticated) return;
    const session = createSocketSession(sessionUUID, auth);
    const detach = connectSettings(settings, session);
    setOwner({ session, id: sessionUUID, auth });
    return () => {
      detach();
      session.dispose();
    };
  }, [sessionUUID, auth, auth.isAuthenticated, settings]);
  const session =
    auth.isAuthenticated && owner?.id === sessionUUID && owner.auth === auth ? owner.session : null;
  return (
    <SettingsContext.Provider value={settings}>
      <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
    </SettingsContext.Provider>
  );
}
