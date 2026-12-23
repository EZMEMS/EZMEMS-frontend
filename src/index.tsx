import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { config } from "./config";
import { App } from "./App";
import "./style/global.css";

const container = document.getElementById("root");
if (!container) throw new Error("Missing application root");
container.dataset.variant = config.capabilities.variant;
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
