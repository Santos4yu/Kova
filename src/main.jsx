import "@fontsource-variable/inter";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./glass-workspace.css";
import "./research-tools.css";
import "./app-finish.css";
import "./matchup-workspace.css";
import "./workspace-polish.css";
import "./mobile.css";
import "./desktop.css";

// Feels like an app: no pinch or double-tap zoom. The viewport tag covers
// most phones; iPhone Safari ignores it, so its pinch gestures are stopped
// here (double-tap zoom is off through touch-action in styles.css).
const noZoom = (e) => e.preventDefault();
for (const type of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(type, noZoom, { passive: false });
document.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false },
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
