import { Loader2Icon, TriangleAlertIcon } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "./components/EmptyState";
import { type NavigableScreen, PublicRoutes } from "./components/PublicRoutes";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { StudioActionsContext } from "./context/StudioContext";
import { initGA, trackPageView, trackToolOpened } from "./lib/analytics";
import { getSessionId } from "./lib/session";
import type { ShowcaseCategory } from "./lib/showcaseCategories";
import {
  getRouteSeoMeta,
  type GuideSlug,
  SITE_ORIGIN,
} from "../../src/guides-data";
import {
  CUSTOM_TEMPLATE,
  type Platform,
  resolveGuideSlugFromLocation,
  resolveScreenFromLocation,
  type Screen,
} from "./lib/studioState";
import {
  loadDesign,
  loadManifest,
  ManifestError,
  type SavedDesign,
  type StoreManifest,
  saveDesign,
} from "./manifest";

export { CUSTOM_TEMPLATE, type Platform, resolveScreenFromLocation, type Screen };

const StudioWorkspace = lazy(() =>
  import("./components/StudioWorkspace").then((m) => ({ default: m.StudioWorkspace })),
);
const AuthModal = lazy(() =>
  import("./components/AuthModal").then((m) => ({ default: m.AuthModal })),
);
const UpgradeModal = lazy(() =>
  import("./components/UpgradeModal").then((m) => ({ default: m.UpgradeModal })),
);

const SCREEN_TO_PAGE: Record<Screen, { path: string; title: string }> = {
  landing: { path: "/", title: "AppAssets Studio — App Store & Google Play Screenshot Automation" },
  studio: { path: "/studio", title: "Screenshot Studio — Create App Store & Play Store Screenshots Free" },
  privacy: { path: "/privacy", title: "Privacy Policy — AppAssets Studio" },
  terms: { path: "/terms", title: "Terms & Conditions — AppAssets Studio" },
  about: { path: "/about", title: "About AppAssets Studio — Free App Screenshot Tool by Hans Raj" },
  contact: { path: "/contact", title: "Contact Us — AppAssets Studio" },
  guidelines: { path: "/guidelines", title: "App Store & Google Play Screenshot Guidelines — Sizes & Rules" },
  guides: {
    path: "/guides",
    title: "Developer Guides — App Store & Google Play Asset Specifications | AppAssets Studio Guides",
  },
  guide: { path: "/guides", title: "AppAssets Studio Guides" },
  "not-found": { path: "/404", title: "Page Not Found — AppAssets Studio" },
};

function syncDocumentSeo(pathname: string) {
  const seo = getRouteSeoMeta(pathname);
  document.title = seo.title;
  const setMeta = (selector: string, attr: "name" | "property", key: string, content: string) => {
    let el = document.querySelector<HTMLMetaElement>(selector);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };
  setMeta('meta[name="description"]', "name", "description", seo.description);
  setMeta('meta[name="title"]', "name", "title", seo.title);
  setMeta('meta[property="og:title"]', "property", "og:title", seo.title);
  setMeta('meta[property="og:description"]', "property", "og:description", seo.description);
  setMeta('meta[property="og:type"]', "property", "og:type", seo.ogType);
  setMeta('meta[property="og:url"]', "property", "og:url", `${SITE_ORIGIN}${seo.path}`);
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) canonical.setAttribute("href", `${SITE_ORIGIN}${seo.path}`);
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

function AppContent() {
  const { sessionId, isAuthModalOpen, isUpgradeModalOpen } = useAuth();
  const [loaded, setLoaded] = useState<{
    manifest: StoreManifest;
    design: SavedDesign;
    sessionId: string;
    refreshId: number;
  } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [screen, setScreen] = useState<Screen>(resolveScreenFromLocation);
  const [guideSlug, setGuideSlug] = useState<GuideSlug | null>(resolveGuideSlugFromLocation);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const navigateTo = useCallback((view: NavigableScreen, nextGuideSlug?: GuideSlug) => {
    setScreen(view);
    setGuideSlug(view === "guide" ? (nextGuideSlug ?? null) : null);
    const url = new URL(window.location.href);
    url.searchParams.delete("view");
    url.hash = "";
    url.pathname =
      view === "landing"
        ? "/"
        : view === "guide" && nextGuideSlug
          ? `/guides/${nextGuideSlug}`
          : `/${view}`;
    window.history.pushState({}, "", url.pathname + (url.search ? url.search : ""));
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setScreen(resolveScreenFromLocation());
      setGuideSlug(resolveGuideSlugFromLocation());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    getSessionId();
    initGA();
    const current = SCREEN_TO_PAGE[screen];
    const path = screen === "guide" && guideSlug ? `/guides/${guideSlug}` : current.path;
    const seo = getRouteSeoMeta(path);
    syncDocumentSeo(path);
    trackPageView(seo.path, seo.title);
    if (screen === "studio") {
      trackToolOpened("screenshot_generator");
    }
  }, [screen, guideSlug]);

  const [dark, setDark] = useState(() => {
    const param = new URLSearchParams(window.location.search).get("dark");
    if (param === "1") return true;
    if (param === "0") return false;
    const stored = localStorage.getItem("appassets_theme");
    if (stored) return stored === "dark";
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("appassets_theme", dark ? "dark" : "light");
  }, [dark]);

  const toggleDark = useCallback(() => setDark((prev) => !prev), []);

  const refreshSeqRef = useRef(0);
  const activeSessionRef = useRef(sessionId);
  activeSessionRef.current = sessionId;

  const refresh = useCallback(async (targetSessionId = activeSessionRef.current) => {
    const seq = ++refreshSeqRef.current;
    try {
      const [manifest, design] = await Promise.all([
        loadManifest(targetSessionId),
        loadDesign(targetSessionId),
      ]);
      if (seq !== refreshSeqRef.current || activeSessionRef.current !== targetSessionId) {
        return;
      }
      setError(null);
      setLoaded((prev) => ({
        manifest,
        design,
        sessionId: targetSessionId,
        refreshId: (prev?.refreshId ?? 0) + 1,
      }));
    } catch (e) {
      if (seq !== refreshSeqRef.current || activeSessionRef.current !== targetSessionId) {
        return;
      }
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  }, []);

  const loadedSessionRef = useRef<string | null>(null);
  useEffect(() => {
    if (screen !== "studio") return;
    if (loadedSessionRef.current !== sessionId) {
      if (loadedSessionRef.current !== null) {
        setLoaded(null);
      }
      loadedSessionRef.current = sessionId;
      void refresh(sessionId);
    }
  }, [screen, sessionId, refresh]);

  useEffect(() => {
    const onRefreshEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ toast?: string }>).detail;
      if (detail?.toast) setToastMessage(detail.toast);
      void refresh();
    };
    window.addEventListener("appassets:refresh", onRefreshEvent);
    return () => window.removeEventListener("appassets:refresh", onRefreshEvent);
  }, [refresh]);

  // Auto-refresh studio when external CLI commands or config/capture edits change disk state
  useEffect(() => {
    if (screen !== "studio" || typeof EventSource === "undefined") return;
    let pendingRefresh = false;
    let pendingAssetsBump = false;
    const es = new EventSource(`/api/events?sessionId=${encodeURIComponent(sessionId)}`);

    const applyUpdate = (needsAssetBump: boolean) => {
      if (needsAssetBump) {
        window.dispatchEvent(new CustomEvent("appassets:assets-updated"));
      }
      void refresh(sessionId);
    };

    const onSseRefresh = (ev: MessageEvent) => {
      let reason = "manifest";
      try {
        const data = JSON.parse(String(ev.data || "{}")) as { reason?: string };
        if (data.reason) reason = data.reason;
      } catch {}
      const needsAssetBump = reason === "captures" || reason === "manifest";
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        pendingRefresh = true;
        if (needsAssetBump) pendingAssetsBump = true;
        return;
      }
      applyUpdate(needsAssetBump);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible" && pendingRefresh) {
        const bump = pendingAssetsBump;
        pendingRefresh = false;
        pendingAssetsBump = false;
        applyUpdate(bump);
      }
    };

    es.addEventListener("refresh", onSseRefresh as EventListener);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      es.removeEventListener("refresh", onSseRefresh as EventListener);
      document.removeEventListener("visibilitychange", onVisibility);
      es.close();
    };
  }, [screen, sessionId, refresh]);

  const studioActions = useMemo(
    () => ({
      refresh: () => refresh(),
      toast: (msg: string) => setToastMessage(msg),
    }),
    [refresh],
  );

  const handleStartDesigning = useCallback(
    async (style?: ShowcaseCategory) => {
      if (style) {
        const { THEME_PRESETS } = await import("./components/ThemePresets");
        const preset = THEME_PRESETS.find((p) => p.id === style.presetId);
        const nextDesign: SavedDesign = {
          ...(loaded?.design ?? {}),
          background: style.tileBackground,
          headlineColor: style.tileTone === "light" ? "#0E1B2A" : "#FFFFFF",
          subheadColor: style.tileTone === "light" ? "#5A6A7D" : "#D4D4D8",
          ...(preset
            ? {
                frame: preset.frame,
                fontFamily: preset.fontFamily,
                fontSizeScale: preset.fontSizeScale,
                deviceBacklight: preset.deviceBacklight,
              }
            : {}),
        };
        setLoaded((prev) =>
          prev
            ? {
                ...prev,
                design: nextDesign,
                refreshId: prev.refreshId + 1,
              }
            : prev,
        );
        void saveDesign(nextDesign, sessionId).catch(() => {});
        setToastMessage(`Applied "${style.categoryLabel}" style`);
      }
      navigateTo("studio");
    },
    [loaded?.design, navigateTo, sessionId],
  );

  const navigateToLanding = useCallback(() => navigateTo("landing"), [navigateTo]);

  if (screen !== "studio") {
    return (
      <PublicRoutes
        screen={screen}
        guideSlug={guideSlug}
        dark={dark}
        onToggleDark={toggleDark}
        onNavigate={navigateTo}
        onStartDesigning={handleStartDesigning}
      />
    );
  }

  if (error) {
    return (
      <StudioActionsContext.Provider value={studioActions}>
        <EmptyState
          icon={TriangleAlertIcon}
          title="The studio could not load"
          body={error.message}
          command={error instanceof ManifestError ? error.command : undefined}
        />
      </StudioActionsContext.Provider>
    );
  }

  if (!loaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-3">
        <Loader2Icon className="size-7 animate-spin text-primary" />
        <span className="text-xs font-semibold text-muted-foreground">
          Loading AppAssets Studio...
        </span>
      </div>
    );
  }

  return (
    <StudioActionsContext.Provider value={studioActions}>
      <Suspense
        fallback={
          <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-3">
            <Loader2Icon className="size-7 animate-spin text-primary" />
            <span className="text-xs font-semibold text-muted-foreground">
              Loading AppAssets Studio...
            </span>
          </div>
        }
      >
        <StudioWorkspace
          key={loaded.sessionId}
          manifest={loaded.manifest}
          saved={loaded.design}
          sessionId={loaded.sessionId}
          refreshId={loaded.refreshId}
          onRefresh={refresh}
          dark={dark}
          setDark={setDark}
          toastMessage={toastMessage}
          onToast={setToastMessage}
          onNavigateToLanding={navigateToLanding}
        />
      </Suspense>
      {isAuthModalOpen ? (
        <Suspense fallback={null}>
          <AuthModal />
        </Suspense>
      ) : null}
      {isUpgradeModalOpen ? (
        <Suspense fallback={null}>
          <UpgradeModal />
        </Suspense>
      ) : null}
    </StudioActionsContext.Provider>
  );
}
