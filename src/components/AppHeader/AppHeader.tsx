import { AlertCount } from "../Notifications";
import { Link, NavLink } from "react-router-dom";
import { useState } from "react";
import { DefSettingsMenu } from "../DefSettingsMenu/DefSettingsMenu";
import { config } from "../../config";
import { useTheme } from "../../ThemeWrapper";
import { useAuth } from "../../context/AuthContext";
import { HeaderIcon } from "../IconComponents/HeaderIcon";
import "./AppHeader.css";

const pages = [
  { path: "/telemetry", title: "Telemetry", icon: "telemetry" },
  { path: "/alerts", title: "Alerts", icon: "bell" },
  { path: "/device-manager", title: "Device Manager", icon: "device" },
] as const;
const labels = { path: "/label-management", title: "Label Management", icon: "flag" } as const;

export function AppHeader() {
  const [settings, showSettings] = useState(false);
  const { isDarkTheme, toggleTheme } = useTheme();
  const auth = useAuth();
  const { brand } = config;

  return (
    <header className="app-header">
      <div className="app-logo">
        <Link to="/telemetry" aria-label="Home">
          <img src={brand.logo[isDarkTheme ? "dark" : "light"]} alt={brand.name} />
        </Link>
        <HeaderIcon name="home" />
      </div>
      <nav>
        {pages
          .filter((item) => auth.can(item.path))
          .map((item) => (
            <NavLink key={item.path} to={item.path}>
              <HeaderIcon name={item.icon} />
              <span>{item.title}</span>
              {item.path === "/alerts" && <AlertCount />}
            </NavLink>
          ))}
      </nav>
      <div className="header-actions">
        {auth.can(labels.path) && (
          <NavLink to={labels.path} aria-label={labels.title}>
            <HeaderIcon name={labels.icon} />
          </NavLink>
        )}
        <button type="button" disabled aria-label="Information">
          <HeaderIcon name="info" />
        </button>
        <button type="button" onClick={() => showSettings(true)} aria-label="Settings">
          <HeaderIcon name="settings" />
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Dark theme"
          aria-pressed={isDarkTheme}
        >
          <HeaderIcon name="moon-sun" isDarkTheme={isDarkTheme} />
        </button>
      </div>
      {settings && <DefSettingsMenu close={() => showSettings(false)} />}
    </header>
  );
}
