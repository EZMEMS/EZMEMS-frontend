import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { useAuth, type Auth } from "./context/AuthContext";
import { boardApi, type SensorTypes } from "./svc/boardApi";
import { userMgmtSvc } from "./svc/userMgmt";
import { ApiError } from "./svc/general";

interface UserState {
  sessionUUID: string | null;
  sensorTypes: SensorTypes | null;
  errors: Partial<Record<"session" | "sensorTypes", ApiError>>;
  retryFailed?: () => void;
}
const initialState: UserState = { sessionUUID: null, sensorTypes: null, errors: {} };

export const UserContext = createContext<UserState>(initialState);
export const useUser = () => useContext(UserContext);

// Independent attempts keep a working session alive if only the type lookup failed.
function useStartup<T>(load: (signal: AbortSignal) => Promise<T>) {
  const auth = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ auth: Auth; value?: T; error?: ApiError }>();
  useEffect(() => {
    setResult(undefined);
    if (!auth.isAuthenticated) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timeout = window.setTimeout(() => {
      controller.abort();
      setResult({ auth, error: new ApiError("network") });
    }, 15000);
    // Avoid opening an extra session during StrictMode's initial effect replay.
    queueMicrotask(async () => {
      if (signal.aborted) return;
      try {
        const value = await load(signal);
        if (!signal.aborted) setResult({ auth, value });
      } catch (error) {
        if (!signal.aborted)
          setResult({ auth, error: error instanceof ApiError ? error : new ApiError("network") });
      } finally {
        window.clearTimeout(timeout);
      }
    });
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [auth, auth.isAuthenticated, attempt, load]);
  // Never pair an old session with a replacement authentication adapter.
  const current = result?.auth === auth && auth.isAuthenticated ? result : undefined;
  return {
    ...current,
    retry: () => {
      if (current?.error) setAttempt(attempt + 1);
    },
  };
}

const loadTypes = (signal: AbortSignal) => boardApi.getSensorTypes(undefined, signal);

export function UserContextProvider({ children }: PropsWithChildren) {
  const session = useStartup(userMgmtSvc.getNewSessionUUID);
  const types = useStartup(loadTypes);
  const errors: UserState["errors"] = {};
  if (session.error) errors.session = session.error;
  if (types.error) errors.sensorTypes = types.error;
  const user = {
    sessionUUID: session.value ?? null,
    sensorTypes: types.value ?? null,
    errors,
    retryFailed() {
      session.retry();
      types.retry();
    },
  };
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
