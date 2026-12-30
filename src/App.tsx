import { DeviceManager } from "./components/DeviceManager/DeviceManager";
import { Labels } from "./components/Labels";
import { TelemetryLayout } from "./components/Telemetry/TelemetryLayout";
import { WSMgr, useConnections } from "./components/WSMgr";
import { Alerts } from "./components/Alerts";
import { Notifications } from "./components/Notifications";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppHeader } from "./components/AppHeader/AppHeader";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AuthProvider } from "./context/AuthContext";
import { ThemeWrapper } from "./ThemeWrapper";
import { UserContextProvider, useUser } from "./UserContext";

function StartupStatus() {
  const { errors, retryFailed } = useUser();
  const channels = useConnections();
  const denied = channels?.live.phase === "denied" || channels?.connectivity.phase === "denied";
  if (!denied && !errors.session && !errors.sensorTypes) return null;
  return (
    <div className="startup-status" role="alert">
      {denied && <span>Socket access denied. Check the backend and reload the page.</span>}
      {errors.session && <span>Unable to start the live session.</span>}
      {errors.sensorTypes && <span>Unable to load sensor types.</span>}
      {(errors.session || errors.sensorTypes) && (
        <button onClick={retryFailed}>Retry startup</button>
      )}
    </div>
  );
}

const screens = [
  { path: "/telemetry", element: <TelemetryLayout /> },
  { path: "/device-manager", element: <DeviceManager /> },
  { path: "/label-management", element: <Labels /> },
  { path: "/alerts", element: <Alerts /> },
];

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <UserContextProvider>
          <WSMgr>
            <ThemeWrapper>
              <HashRouter>
                <AppHeader />
                <StartupStatus />
                <Routes>
                  {screens.map(({ path, element }) => (
                    <Route key={path} path={path} element={element} />
                  ))}
                  {/* Keep existing bookmarks without selecting branding from the URL. */}
                  {["default", "renolit"].map((prefix) => (
                    <Route key={prefix} path={prefix}>
                      <Route index element={<Navigate replace to="/telemetry" />} />
                      {screens.map(({ path }) => (
                        <Route
                          key={path}
                          path={path.slice(1)}
                          element={<Navigate replace to={path} />}
                        />
                      ))}
                    </Route>
                  ))}
                  <Route path="*" element={<Navigate replace to="/telemetry" />} />
                </Routes>
                <Notifications />
              </HashRouter>
            </ThemeWrapper>
          </WSMgr>
        </UserContextProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
