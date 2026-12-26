import { ArrowRight, BookOpen, Clock, MoonIcon, Sparkles, SunIcon } from "lucide-react";
import { isModifiedEvent } from "@/lib/utils";
import { GUIDE_ARTICLES, type GuideSlug } from "../../../src/guides-data";
import { Button } from "./ui/button";

const appLogo = "/favicon.svg";

interface GuidesIndexProps {
  onNavigateHome: () => void;
  onNavigateAbout: () => void;
  onNavigateGuidelines: () => void;
  onNavigateGuide: (slug: GuideSlug) => void;
  onStartDesigning: () => void;
  dark: boolean;
  onToggleDark: () => void;
}

export function GuidesIndex({
  onNavigateHome,
  onNavigateAbout,
  onNavigateGuidelines,
  onNavigateGuide,
  onStartDesigning,
  dark,
  onToggleDark,
}: GuidesIndexProps) {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-zinc-100 flex flex-col font-sans transition-colors selection:bg-[#FF6B00]/20 selection:text-[#FF6B00]">
      <header className="sticky top-0 z-50 w-full border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-black/85 backdrop-blur-md px-6 py-3 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              if (!isModifiedEvent(e)) {
                e.preventDefault();
                onNavigateHome();
              }
            }}
            className="flex items-center gap-2.5 cursor-pointer group text-left border-none bg-transparent p-0"
            aria-label="AppAssets Studio Home"
          >
            <img
              src={appLogo}
              alt="AppAssets Logo"
              className="size-8 rounded-lg shadow-xs group-hover:scale-105 transition-transform object-cover"
            />
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-base font-bold tracking-tight text-zinc-900 dark:text-white">
                  App<span className="text-[#FF6B00]">Assets</span>
                </span>
                <span className="text-[10px] font-semibold bg-[#FF6B00]/10 dark:bg-[#FF6B00]/15 text-[#FF6B00] dark:text-[#FF8A00] px-1.5 py-0.5 rounded-md border border-[#FF6B00]/20">
                  Studio
                </span>
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                Developer Guides
              </span>
            </div>
          </a>

          <nav aria-label="Guides navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            <a
              href="/guides"
              className="text-zinc-950 dark:text-white font-semibold"
            >
              Guides
            </a>
            <a
              href="/guidelines"
              onClick={(e) => {
                if (!isModifiedEvent(e)) {
                  e.preventDefault();
                  onNavigateGuidelines();
                }
              }}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              Guidelines
            </a>
            <a
              href="/about"
              onClick={(e) => {
                if (!isModifiedEvent(e)) {
                  e.preventDefault();
                  onNavigateAbout();
                }
              }}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              About
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onToggleDark}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              className="size-9 rounded-xl border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer transition-colors"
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
              className="bg-[#FF6B00] hover:bg-[#FF8A00] text-white font-semibold text-xs h-9 px-4 rounded-xl shadow-xs cursor-pointer transition-all"
            >
              Open Studio
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-12 sm:py-16 space-y-12">
        <div className="space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <a
              href="/"
              onClick={(e) => {
                if (!isModifiedEvent(e)) {
                  e.preventDefault();
                  onNavigateHome();
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Home
            </a>
            <span>/</span>
            <span className="text-zinc-900 dark:text-zinc-200 font-medium">Guides</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/20 text-xs font-semibold text-[#FF6B00]">
            <BookOpen className="size-3.5" />
            <span>App Store &amp; Google Play Playbooks</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
            App Store &amp; Google Play Asset Guides
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
            Practical, developer-tested specifications and checklists for creating compliant iOS, iPad, and Android screenshots, feature graphics, and app icons without design guesswork.
          </p>
        </div>

        <section aria-label="Guides directory" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {GUIDE_ARTICLES.map((article) => (
            <a
              key={article.slug}
              href={article.path}
              onClick={(e) => {
                if (!isModifiedEvent(e)) {
                  e.preventDefault();
                  onNavigateGuide(article.slug);
                }
              }}
              className="group rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-6 flex flex-col justify-between gap-5 hover:border-[#FF6B00]/50 hover:bg-white dark:hover:bg-zinc-900/70 transition-all shadow-2xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B00]/10 text-[#FF6B00] border border-[#FF6B00]/20">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400 font-medium">
                    <Clock className="size-3.5" />
                    {article.readTime}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-zinc-950 dark:text-white group-hover:text-[#FF6B00] transition-colors leading-snug">
                  {article.title}
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {article.summary}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-zinc-200/70 dark:border-zinc-800/70 text-xs font-semibold text-[#FF6B00]">
                <span>Read full guide</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </div>
            </a>
          ))}

          {/* Existing Store Guidelines Quick Reference */}
          <a
            href="/guidelines"
            onClick={(e) => {
              if (!isModifiedEvent(e)) {
                e.preventDefault();
                onNavigateGuidelines();
              }
            }}
            className="group rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-6 flex flex-col justify-between gap-5 hover:border-[#FF6B00]/50 hover:bg-white dark:hover:bg-zinc-900/70 transition-all shadow-2xs"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="px-2.5 py-0.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  Quick Reference
                </span>
                <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400 font-medium">
                  <Clock className="size-3.5" />
                  4 min read
                </span>
              </div>
              <h2 className="text-lg font-bold text-zinc-950 dark:text-white group-hover:text-[#FF6B00] transition-colors leading-snug">
                App Store &amp; Google Play Screenshot Guidelines — Sizes &amp; Rules
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Side-by-side specification sheet for App Store Connect and Google Play Console pixel dimensions, color format, and pre-flight submission checks.
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-zinc-200/70 dark:border-zinc-800/70 text-xs font-semibold text-[#FF6B00]">
              <span>View specification sheet</span>
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </div>
          </a>
        </section>

        <section className="rounded-3xl bg-zinc-950 dark:bg-zinc-900 text-white p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-zinc-800">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF8A00]">
              <Sparkles className="size-3.5" />
              <span>Free In-Browser Tool</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              Ready to build your store screenshots?
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Import raw simulator captures, apply 2D or 3D device frames, validate against 11 store rules, and export a submission-ready ZIP with zero uploads.
            </p>
          </div>
          <Button
            type="button"
            onClick={onStartDesigning}
            className="bg-[#FF6B00] hover:bg-[#FF8A00] text-white font-semibold h-11 px-6 rounded-xl cursor-pointer shrink-0"
          >
            Launch Screenshot Studio
          </Button>
        </section>
      </main>
    </div>
  );
}
