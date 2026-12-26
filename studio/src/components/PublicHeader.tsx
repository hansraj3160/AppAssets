import { MenuIcon, MoonIcon, SunIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { isModifiedEvent } from "@/lib/utils";
import type { NavigableScreen } from "./PublicRoutes";
import { Button } from "./ui/button";

const appLogo = "/favicon.svg";

interface PublicHeaderProps {
  subtitle?: string;
  activeScreen?: NavigableScreen;
  dark: boolean;
  onToggleDark: () => void;
  onNavigate: (view: NavigableScreen) => void;
  onStartDesigning: () => void;
}

export function PublicHeader({
  subtitle = "App Store & Play Store Assets",
  activeScreen,
  dark,
  onToggleDark,
  onNavigate,
  onStartDesigning,
}: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLink = (view: NavigableScreen, label: string, href: string) => {
    const active = activeScreen === view;
    return (
      <a
        key={view}
        href={href}
        onClick={(e) => {
          if (!isModifiedEvent(e)) {
            e.preventDefault();
            setMobileOpen(false);
            onNavigate(view);
          }
        }}
        className={`whitespace-nowrap shrink-0 transition-colors ${
          active
            ? "text-zinc-950 dark:text-white font-semibold"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        }`}
      >
        {label}
      </a>
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-black/90 backdrop-blur-md transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <a
          href="/"
          onClick={(e) => {
            if (!isModifiedEvent(e)) {
              e.preventDefault();
              setMobileOpen(false);
              onNavigate("landing");
            }
          }}
          className="flex items-center gap-2.5 cursor-pointer group text-left border-none bg-transparent p-0 min-w-0 shrink-0"
          aria-label="AppAssets Studio Home"
        >
          <img
            src={appLogo}
            alt="AppAssets Logo"
            className="size-8 rounded-lg shadow-xs group-hover:scale-105 transition-transform object-cover shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 leading-none whitespace-nowrap">
              <span className="text-base font-bold tracking-tight text-zinc-900 dark:text-white">
                App<span className="text-[#FF6B00]">Assets</span>
              </span>
              <span className="text-[10px] font-semibold bg-[#FF6B00]/10 dark:bg-[#FF6B00]/15 text-[#FF6B00] dark:text-[#FF8A00] px-1.5 py-0.5 rounded-md border border-[#FF6B00]/20 shrink-0">
                Studio
              </span>
            </div>
            <span className="hidden sm:block text-[11px] text-zinc-500 dark:text-zinc-400 font-medium truncate max-w-[200px]">
              {subtitle}
            </span>
          </div>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navLink("guides", "Guides", "/guides")}
          {navLink("guidelines", "Guidelines", "/guidelines")}
          {navLink("about", "About", "/about")}
          {navLink("contact", "Contact", "/contact")}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onToggleDark}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            className="size-9 rounded-xl border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer transition-colors shrink-0"
          >
            {dark ? (
              <SunIcon className="size-4 text-amber-400" />
            ) : (
              <MoonIcon className="size-4 text-zinc-600" />
            )}
          </Button>

          <Button
            type="button"
            onClick={onStartDesigning}
            className="bg-[#FF6B00] hover:bg-[#FF8A00] text-white font-semibold text-xs h-9 px-3.5 sm:px-4 rounded-xl shadow-xs cursor-pointer transition-all whitespace-nowrap shrink-0"
          >
            Open Studio
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="md:hidden size-9 rounded-xl border-zinc-200 dark:border-zinc-800 shrink-0 cursor-pointer"
          >
            {mobileOpen ? <XIcon className="size-4" /> : <MenuIcon className="size-4" />}
          </Button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-black px-4 py-3 flex flex-col gap-2.5 text-sm font-medium"
        >
          {navLink("landing", "Home", "/")}
          {navLink("guides", "Guides", "/guides")}
          {navLink("guidelines", "Guidelines", "/guidelines")}
          {navLink("about", "About", "/about")}
          {navLink("contact", "Contact", "/contact")}
          {navLink("privacy", "Privacy", "/privacy")}
          {navLink("terms", "Terms", "/terms")}
        </nav>
      ) : null}
    </header>
  );
}
