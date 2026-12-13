import { StrictMode } from "react";
import { hydrateRoot, createRoot } from "react-dom/client";
import { App } from "./App";
import { initPreferences } from "./state/preferences";
import { startScrollTracking } from "./animations/scrollTracker";
import "./styles/index.css";

initPreferences();

const container = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// Production HTML is prerendered, so we hydrate it; the dev server starts empty
// (just the <!--app--> placeholder comment).
if (container.firstElementChild) hydrateRoot(container, app);
else createRoot(container).render(app);

requestAnimationFrame(() => startScrollTracking());
