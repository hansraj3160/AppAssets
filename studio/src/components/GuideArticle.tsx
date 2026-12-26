import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MoonIcon,
  Sparkles,
  SunIcon,
  User,
} from "lucide-react";
import { isModifiedEvent } from "@/lib/utils";
import { getGuideBySlug, GUIDE_MAP, type GuideSlug } from "../../../src/guides-data";
import { Button } from "./ui/button";

const appLogo = "/favicon.svg";

interface GuideArticleProps {
  slug: GuideSlug;
  onNavigateHome: () => void;
  onNavigateGuides: () => void;
  onNavigateGuidelines: () => void;
  onNavigateGuide: (slug: GuideSlug) => void;
  onStartDesigning: () => void;
  dark: boolean;
  onToggleDark: () => void;
}

export function GuideArticle({
  slug,
  onNavigateHome,
  onNavigateGuides,
  onNavigateGuidelines,
  onNavigateGuide,
  onStartDesigning,
  dark,
  onToggleDark,
}: GuideArticleProps) {
  const article = getGuideBySlug(slug);
  if (!article) return null;

  const related = article.relatedSlugs.map((s) => GUIDE_MAP[s]).filter(Boolean);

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
                {article.category}
              </span>
            </div>
          </a>

          <div className="flex items-center gap-3">
            <a
              href="/guides"
              onClick={(e) => {
                if (!isModifiedEvent(e)) {
                  e.preventDefault();
                  onNavigateGuides();
                }
              }}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800"
            >
              <ArrowLeft className="size-3.5" />
              All Guides
            </a>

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

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-10 sm:py-14">
        <article className="space-y-10">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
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
            <a
              href="/guides"
              onClick={(e) => {
                if (!isModifiedEvent(e)) {
                  e.preventDefault();
                  onNavigateGuides();
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Guides
            </a>
            <span>/</span>
            <span className="text-zinc-900 dark:text-zinc-200 font-medium">{article.title}</span>
          </nav>

          {/* Article Header */}
          <header className="space-y-4 border-b border-zinc-200 dark:border-zinc-800 pb-8">
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/20 text-xs font-semibold text-[#FF6B00]">
              {article.category}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-950 dark:text-white leading-tight">
              {article.title}
            </h1>
            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {article.summary}
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <User className="size-3.5 text-[#FF6B00]" />
                By {article.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                Updated {article.updatedAt}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" />
                {article.readTime}
              </span>
            </div>
          </header>

          {/* Sections */}
          <div className="space-y-10">
            {article.sections.map((section) => (
              <section key={section.heading} className="space-y-4">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p) => (
                  <p key={p.slice(0, 48)} className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {p}
                  </p>
                ))}
                {section.bullets && section.bullets.length > 0 ? (
                  <ul className="space-y-2.5 pl-1">
                    {section.bullets.map((b) => (
                      <li key={b.slice(0, 48)} className="flex items-start gap-2.5 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        <CheckCircle2 className="size-4 text-[#FF6B00] shrink-0 mt-1" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.table ? (
                  <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 my-4">
                    <table className="w-full text-left border-collapse text-sm">
                      {section.table.caption ? (
                        <caption className="px-4 py-2.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 text-left">
                          {section.table.caption}
                        </caption>
                      ) : null}
                      <thead>
                        <tr className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                          {section.table.headers.map((header) => (
                            <th key={header} className="px-4 py-3 font-semibold text-zinc-900 dark:text-white whitespace-nowrap">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {section.table.rows.map((row) => (
                          <tr key={row.join("|")} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/30">
                            {row.map((cell) => (
                              <td key={`${row[0]}-${cell}`} className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
                {section.subsections?.map((sub) => (
                  <div key={sub.heading} className="pt-2 space-y-2.5">
                    <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                      {sub.heading}
                    </h3>
                    {sub.paragraphs.map((p) => (
                      <p key={p.slice(0, 48)} className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </div>

          {/* FAQ Block */}
          <section className="space-y-4 pt-6 border-t border-zinc-200 dark:border-zinc-800">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {article.faqs.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-5 space-y-2"
                >
                  <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                    {faq.question}
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* CTA Card */}
          <section className="rounded-3xl bg-zinc-950 dark:bg-zinc-900 text-white p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-zinc-800">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF8A00]">
                <Sparkles className="size-3.5" />
                <span>AppAssets Studio</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{article.ctaTitle}</h2>
              <p className="text-sm text-zinc-300 leading-relaxed">{article.ctaBody}</p>
            </div>
            <a
              href="/studio"
              onClick={(e) => {
                if (!isModifiedEvent(e)) {
                  e.preventDefault();
                  onStartDesigning();
                }
              }}
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl bg-[#FF6B00] hover:bg-[#FF8A00] text-white font-semibold text-sm shrink-0 transition-colors"
            >
              Open Studio Free
            </a>
          </section>

          {/* Related Links */}
          <section className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">Continue Reading</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {related.map((rel) => (
                <a
                  key={rel.slug}
                  href={rel.path}
                  onClick={(e) => {
                    if (!isModifiedEvent(e)) {
                      e.preventDefault();
                      onNavigateGuide(rel.slug);
                    }
                  }}
                  className="group rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 hover:border-[#FF6B00]/50 transition-colors flex flex-col justify-between gap-2"
                >
                  <span className="text-xs font-semibold text-[#FF6B00]">{rel.category}</span>
                  <span className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-[#FF6B00] transition-colors">
                    {rel.title}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Read <ArrowRight className="size-3" />
                  </span>
                </a>
              ))}
              <a
                href="/guidelines"
                onClick={(e) => {
                  if (!isModifiedEvent(e)) {
                    e.preventDefault();
                    onNavigateGuidelines();
                  }
                }}
                className="group rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 hover:border-[#FF6B00]/50 transition-colors flex flex-col justify-between gap-2"
              >
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Specification</span>
                <span className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-[#FF6B00] transition-colors">
                  App Store &amp; Google Play Guidelines Sheet
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Open <ArrowRight className="size-3" />
                </span>
              </a>
            </div>
          </section>
        </article>
      </main>
    </div>
  );
}
