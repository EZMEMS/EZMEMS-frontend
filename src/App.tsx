import { DeviceManager } from "./components/DeviceManager/DeviceManager";
import { Labels } from "./components/Labels";
import { TelemetryLayout } from "./components/Telemetry/TelemetryLayout";
import { WSMgr } from "./components/WSMgr";
import { Alerts } from "./components/Alerts";
import { Notifications } from "./components/Notifications";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppHeader } from "./components/AppHeader/AppHeader";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AuthProvider } from "./context/AuthContext";
import { ThemeWrapper } from "./ThemeWrapper";
import { UserContextProvider } from "./UserContext";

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
