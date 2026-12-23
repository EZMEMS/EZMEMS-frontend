import { createContext, useContext, useEffect, useReducer, type PropsWithChildren } from "react";
import { useAuth, type Auth } from "./context/AuthContext";
import { deviceMgmtSvc, type SensorTypes } from "./svc/deviceMgmt";
import { userMgmtSvc } from "./svc/userMgmt";
import { ApiError } from "./svc/general";

interface UserState {
  sessionUUID: string | null;
  sensorTypes: SensorTypes | null;
  errors: Partial<Record<"session" | "sensorTypes", ApiError>>;
}
const initialState: UserState = { sessionUUID: null, sensorTypes: null, errors: {} };

type Action =
  | { type: "reset"; adapter: Auth }
  | { type: "setSessionUUID"; payload: string }
  | { type: "updateSensorTypes"; payload: SensorTypes }
  | { type: "failed"; resource: "session" | "sensorTypes"; error: ApiError };

interface Bootstrap {
  user: UserState;
  adapter: Auth | null;
}
function reducer(state: Bootstrap, action: Action): Bootstrap {
  switch (action.type) {
    case "reset":
      return { user: initialState, adapter: action.adapter };
    case "setSessionUUID":
      return { ...state, user: { ...state.user, sessionUUID: action.payload } };
    case "updateSensorTypes":
      return { ...state, user: { ...state.user, sensorTypes: action.payload } };
    case "failed":
      return {
        ...state,
        user: { ...state.user, errors: { ...state.user.errors, [action.resource]: action.error } },
      };
  }
}

export const UserContext = createContext<UserState>(initialState);
export const useUser = () => useContext(UserContext);

export function UserContextProvider({ children }: PropsWithChildren) {
  const auth = useAuth();
  const [state, dispatch] = useReducer(reducer, { user: initialState, adapter: null });
  useEffect(() => {
    dispatch({ type: "reset", adapter: auth });
    if (!auth.isAuthenticated) return;
    const controller = new AbortController();
    const { signal } = controller;
    function failed(resource: "session" | "sensorTypes", error: unknown) {
      if (!signal.aborted)
        dispatch({
          type: "failed",
          resource,
          error: error instanceof ApiError ? error : new ApiError("network"),
        });
    }
    // Avoid opening an extra session during StrictMode's initial effect replay.
    queueMicrotask(() => {
      if (signal.aborted) return;
      void userMgmtSvc.getNewSessionUUID(signal).then(
        (payload) => {
          if (!signal.aborted) dispatch({ type: "setSessionUUID", payload });
        },
        (error) => failed("session", error),
      );
      // The reference omits the token argument on this first lookup.
      void deviceMgmtSvc.getSensorTypes(undefined, signal).then(
        (payload) => {
          if (!signal.aborted) dispatch({ type: "updateSensorTypes", payload });
        },
        (error) => failed("sensorTypes", error),
      );
    });
    return () => controller.abort();
  }, [auth, auth.isAuthenticated]);
  // Never pair an old session with a replacement authentication adapter.
  const current = state.adapter === auth && auth.isAuthenticated ? state.user : initialState;
  return <UserContext.Provider value={current}>{children}</UserContext.Provider>;
}
