import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";

const storageKey = "IS_DARK_THEME";

function initialTheme(): boolean {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "true" || saved === "false") return saved === "true";
  } catch {
    // Storage can be disabled on a managed workstation.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

const ThemeContext = createContext<{ isDarkTheme: boolean; toggleTheme: () => void } | null>(null);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("ThemeWrapper is missing");
  return theme;
}

export function ThemeWrapper({ children }: PropsWithChildren) {
  const [isDarkTheme, setDark] = useState(initialTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = isDarkTheme ? "dark" : "light";
    try {
      localStorage.setItem(storageKey, JSON.stringify(isDarkTheme));
    } catch {
      // Keep the in-memory preference for this session.
    }
  }, [isDarkTheme]);
  return (
    <ThemeContext.Provider value={{ isDarkTheme, toggleTheme: () => setDark((prev) => !prev) }}>
      {children}
    </ThemeContext.Provider>
  );
}
