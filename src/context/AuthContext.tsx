import { createContext, useContext, type PropsWithChildren } from "react";
import { onPrem } from "./onPrem";

export interface Auth {
  readonly isAuthenticated: boolean;
  can(permission: string): boolean;
  getAccessTokenSilently(signal?: AbortSignal): Promise<string>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({
  children,
  adapter = onPrem,
}: PropsWithChildren<{ adapter?: Auth }>) {
  return <AuthContext.Provider value={adapter}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthProvider is missing");
  return auth;
}
