import {
  getGuideBySlug,
  getRouteSeoMeta,
  GUIDE_ARTICLES,
  GUIDE_MAP,
  type GuideArticleData,
  SITE_ORIGIN,
} from "../guides-data.ts";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderArticleSsrHtml(article: GuideArticleData): string {
  const sectionsHtml = article.sections
    .map((sec) => {
      const paragraphs = sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
      const bullets = sec.bullets?.length
        ? `<ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`
        : "";
      const table = sec.table
        ? `<table>${sec.table.caption ? `<caption>${escapeHtml(sec.table.caption)}</caption>` : ""}<thead><tr>${sec.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${sec.table.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`
        : "";
      const subs = (sec.subsections ?? [])
        .map(
          (sub) =>
            `<h3>${escapeHtml(sub.heading)}</h3>${sub.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}`,
        )
        .join("");
      return `<section><h2>${escapeHtml(sec.heading)}</h2>${paragraphs}${bullets}${table}${subs}</section>`;
    })
    .join("");

  const faqsHtml = article.faqs
    .map(
      (f) =>
        `<div><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`,
    )
    .join("");

  const relatedLinks = article.relatedSlugs
    .map((slug) => GUIDE_MAP[slug])
    .filter(Boolean)
    .map((rel) => `<li><a href="${escapeHtml(rel.path)}">${escapeHtml(rel.title)}</a></li>`)
    .join("");

  return `<main><article>
<nav aria-label="Breadcrumb"><a href="/">Home</a> &gt; <a href="/guides">Guides</a> &gt; <span>${escapeHtml(article.title)}</span></nav>
<header>
<h1>${escapeHtml(article.title)}</h1>
<p>${escapeHtml(article.summary)}</p>
<p>By ${escapeHtml(article.author)} | Updated ${escapeHtml(article.updatedAt)} | ${escapeHtml(article.readTime)}</p>
</header>
${sectionsHtml}
<section><h2>Frequently Asked Questions</h2>${faqsHtml}</section>
<section><h2>${escapeHtml(article.ctaTitle)}</h2><p>${escapeHtml(article.ctaBody)}</p><p><a href="/studio">Open AppAssets Studio</a></p></section>
<nav aria-label="Related guides"><h2>Continue Reading</h2><ul>${relatedLinks}<li><a href="/guidelines">App Store &amp; Google Play Guidelines</a></li></ul></nav>
</article></main>`;
}

function renderGuidesIndexSsrHtml(): string {
  const items = GUIDE_ARTICLES.map(
    (a) =>
      `<article><h2><a href="${escapeHtml(a.path)}">${escapeHtml(a.title)}</a></h2><p>${escapeHtml(a.summary)}</p><p>${escapeHtml(a.category)} · ${escapeHtml(a.readTime)}</p></article>`,
  ).join("");
  return `<main>
<nav aria-label="Breadcrumb"><a href="/">Home</a> &gt; <span>Guides</span></nav>
<h1>App Store &amp; Google Play Asset Guides</h1>
<p>Practical specifications and checklists for creating compliant iOS, iPad, and Android screenshots, feature graphics, and app icons.</p>
${items}
<article><h2><a href="/guidelines">App Store &amp; Google Play Screenshot Guidelines — Sizes &amp; Rules</a></h2><p>Quick specification sheet for pixel dimensions, PNG format rules, and pre-flight checks.</p></article>
<p><a href="/studio">Launch Screenshot Studio</a></p>
</main>`;
}

function renderStaticRouteSsrHtml(pathname: string): string {
  if (pathname === "/guides") return renderGuidesIndexSsrHtml();
  if (pathname.startsWith("/guides/")) {
    const article = getGuideBySlug(pathname.slice("/guides/".length));
    if (article) return renderArticleSsrHtml(article);
  }
  if (pathname === "/guidelines") {
    return `<main><h1>App Store &amp; Google Play Screenshot Guidelines — Sizes &amp; Rules</h1><p>Reference specifications for Apple App Store Connect (iPhone 6.9-inch 1320x2868, iPhone 6.3-inch 1206x2622, iPad 13-inch 2064x2752, 24-bit RGB PNG with no alpha transparency) and Google Play Console (1024x500 Feature Graphic, 512x512 App Icon, 108dp Adaptive Icons).</p><p><a href="/guides">Browse Developer Guides</a> | <a href="/studio">Open Studio</a></p></main>`;
  }
  if (pathname === "/about") {
    return `<main><h1>About AppAssets Studio</h1><p>AppAssets Studio is a free in-browser screenshot, feature graphic, and app icon studio built by Hans Raj to help mobile developers ship App Store and Google Play assets faster with 100% local rendering.</p><p><a href="/guides">Developer Guides</a> | <a href="/studio">Open Studio</a></p></main>`;
  }
  if (pathname === "/privacy") {
    return `<main><h1>Privacy Policy — AppAssets Studio</h1><p>AppAssets Studio processes screenshots locally in your browser without uploading unreleased app captures to third-party servers. Google Analytics and Google AdSense cookie disclosures apply to public web pages.</p></main>`;
  }
  if (pathname === "/terms") {
    return `<main><h1>Terms &amp; Conditions — AppAssets Studio</h1><p>Terms of use for AppAssets Studio, asset ownership, and App Store / Google Play compliance responsibilities.</p></main>`;
  }
  if (pathname === "/contact") {
    return `<main><h1>Contact Us — AppAssets Studio</h1><p>Reach out to the AppAssets Studio team for bug reports, feature requests, or store specification questions.</p></main>`;
  }
  if (pathname === "/") {
    const guideLinks = GUIDE_ARTICLES.slice(-3)
      .reverse()
      .map((a) => `<li><a href="${escapeHtml(a.path)}">${escapeHtml(a.title)}</a></li>`)
      .join("");
    return `<main><h1>AppAssets Studio — App Store &amp; Google Play Screenshot Automation</h1><p>Free in-browser tool to frame iPhone, iPad, and Android screenshots, build 1024x500 Google Play feature graphics, generate iOS and Android app icons, and run 11 pre-flight store compliance checks with zero uploads.</p><section><h2>Latest Guides</h2><ul>${guideLinks}</ul><p><a href="/guides">All Guides</a> | <a href="/guidelines">Store Guidelines</a> | <a href="/about">About</a> | <a href="/studio">Open Studio</a></p></section></main>`;
  }
  return "";
}

function buildJsonLd(pathname: string): string {
  if (pathname.startsWith("/guides/")) {
    const article = getGuideBySlug(pathname.slice("/guides/".length));
    if (!article) return "";
    const schema = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.title,
      description: article.metaDescription,
      author: {
        "@type": "Person",
        name: "Hans Raj",
        jobTitle: "Flutter Developer",
      },
      publisher: {
        "@type": "Organization",
        name: "AppAssets Studio",
        url: SITE_ORIGIN,
      },
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      mainEntityOfPage: `${SITE_ORIGIN}${article.path}`,
    };
    return `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
  }
  return "";
}

/**
 * Injects route-specific <title>, meta description, canonical URL, Open Graph tags,
 * JSON-LD Article schema, and crawler-readable semantic HTML into the SPA shell.
 */
export function injectRouteSeoHtml(templateHtml: string, pathnameRaw: string): string {
  const pathname = pathnameRaw.replace(/\/+$/, "") || "/";
  const seo = getRouteSeoMeta(pathname);
  const canonicalUrl = `${SITE_ORIGIN}${seo.path}`;
  const safeTitle = escapeHtml(seo.title);
  const safeDesc = escapeHtml(seo.description);
  const jsonLd = buildJsonLd(pathname);
  const ssrBody = renderStaticRouteSsrHtml(pathname);

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`,
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${seo.ogType}" />`,
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`,
    );

  if (jsonLd) {
    html = html.replace("</head>", `  ${jsonLd}\n  </head>`);
  }
  if (ssrBody) {
    html = html.replace('<div id="root"></div>', `<div id="root">${ssrBody}</div>`);
  }
  return html;
}
