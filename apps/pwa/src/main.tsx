import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/archivo/standard.css";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Service worker registration and update checks live in lib/updates.ts (initAppUpdates).
