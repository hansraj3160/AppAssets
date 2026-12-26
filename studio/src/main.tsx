import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./App";
import { getSessionId } from "./lib/session";
import { resolveScreenFromLocation } from "./lib/studioState";
import { preloadStudioData } from "./manifest";

async function preloadInitialPublicRoute() {
  const screen = resolveScreenFromLocation();
  if (screen === "studio") {
    // Kick off StudioWorkspace chunk and /store.json + /api/design fetches in parallel
    void import("./components/StudioWorkspace");
    preloadStudioData(getSessionId());
    return;
  }
  if (screen === "landing") await import("./components/LandingPage");
  else if (screen === "guides") await import("./components/GuidesIndex");
  else if (screen === "guide") await import("./components/GuideArticle");
  else if (screen === "guidelines") await import("./components/Guidelines");
  else if (screen === "about") await import("./components/AboutUs");
  else if (screen === "contact") await import("./components/ContactUs");
  else if (screen === "privacy") await import("./components/PrivacyPolicy");
  else if (screen === "terms") await import("./components/TermsAndConditions");
}

void preloadInitialPublicRoute().finally(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
