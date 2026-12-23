import { WSMgr } from "./components/WSMgr";
import { HashRouter, Route, Routes } from "react-router-dom";
import { AppHeader, navigation } from "./components/AppHeader/AppHeader";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AuthProvider } from "./context/AuthContext";
import { ThemeWrapper } from "./ThemeWrapper";
import { UserContextProvider } from "./UserContext";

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
                  {/* Keep the original shell until individual feature routes are ported. */}
                  <Route path="/" element={null} />
                  {navigation.map(({ path }) => (
                    <Route key={path} path={path} element={null} />
                  ))}
                  <Route path="*" element={null} />
                </Routes>
              </HashRouter>
            </ThemeWrapper>
          </WSMgr>
        </UserContextProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
