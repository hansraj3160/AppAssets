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

function wrapSsrShell(innerHtml: string): string {
  return `<div style="min-height:100vh;background:#ffffff;color:#18181b;font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;line-height:1.65">
<header style="border-bottom:1px solid #e4e4e7;padding:0.85rem 1.5rem">
<div style="max-width:72rem;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:1rem">
<a href="/" style="display:inline-flex;align-items:center;gap:0.6rem;text-decoration:none;color:#09090b;font-weight:800;font-size:1.05rem"><img src="/favicon.svg" alt="AppAssets Logo" width="28" height="28" style="border-radius:0.5rem" /><span>App<span style="color:#FF6B00">Assets</span> Studio</span></a>
<nav style="display:flex;align-items:center;gap:1.25rem;font-size:0.875rem;font-weight:600">
<a href="/guides" style="color:#52525b;text-decoration:none">Guides</a>
<a href="/guidelines" style="color:#52525b;text-decoration:none">Guidelines</a>
<a href="/about" style="color:#52525b;text-decoration:none">About</a>
<a href="/studio" style="background:#FF6B00;color:#ffffff;padding:0.45rem 0.95rem;border-radius:0.6rem;text-decoration:none;font-size:0.8rem">Open Studio</a>
</nav>
</div>
</header>
<div style="max-width:56rem;margin:0 auto;padding:2.5rem 1.5rem">
${innerHtml}
</div>
</div>`;
}

function renderArticleSsrHtml(article: GuideArticleData): string {
  const sectionsHtml = article.sections
    .map((sec) => {
      const paragraphs = sec.paragraphs
        .map((p) => `<p style="margin:0.75rem 0;color:#3f3f46;font-size:1rem">${escapeHtml(p)}</p>`)
        .join("");
      const bullets = sec.bullets?.length
        ? `<ul style="margin:0.75rem 0;padding-left:1.25rem;list-style:disc;color:#3f3f46">${sec.bullets.map((b) => `<li style="margin:0.35rem 0">${escapeHtml(b)}</li>`).join("")}</ul>`
        : "";
      const table = sec.table
        ? `<table style="width:100%;border-collapse:collapse;margin:1.25rem 0;font-size:0.9rem;border:1px solid #e4e4e7">${sec.table.caption ? `<caption style="text-align:left;font-weight:600;padding:0.6rem 0.75rem;background:#fafafa;border-bottom:1px solid #e4e4e7">${escapeHtml(sec.table.caption)}</caption>` : ""}<thead><tr style="background:#fafafa">${sec.table.headers.map((h) => `<th style="text-align:left;padding:0.65rem 0.75rem;border-bottom:1px solid #e4e4e7;font-weight:700">${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${sec.table.rows.map((r) => `<tr>${r.map((c) => `<td style="padding:0.6rem 0.75rem;border-bottom:1px solid #f4f4f5;color:#3f3f46">${escapeHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`
        : "";
      const subs = (sec.subsections ?? [])
        .map(
          (sub) =>
            `<h3 style="font-size:1.15rem;font-weight:700;margin:1.25rem 0 0.5rem;color:#18181b">${escapeHtml(sub.heading)}</h3>${sub.paragraphs.map((p) => `<p style="margin:0.65rem 0;color:#3f3f46">${escapeHtml(p)}</p>`).join("")}`,
        )
        .join("");
      return `<section style="margin-top:2rem"><h2 style="font-size:1.45rem;font-weight:800;margin:0 0 0.75rem;color:#09090b">${escapeHtml(sec.heading)}</h2>${paragraphs}${bullets}${table}${subs}</section>`;
    })
    .join("");

  const faqsHtml = article.faqs
    .map(
      (f) =>
        `<div style="margin:1rem 0;padding:1rem 1.25rem;border:1px solid #e4e4e7;border-radius:0.75rem;background:#fafafa"><h3 style="font-size:1rem;font-weight:700;margin:0 0 0.35rem;color:#09090b">${escapeHtml(f.question)}</h3><p style="margin:0;color:#52525b;font-size:0.95rem">${escapeHtml(f.answer)}</p></div>`,
    )
    .join("");

  const relatedLinks = article.relatedSlugs
    .map((slug) => GUIDE_MAP[slug])
    .filter(Boolean)
    .map((rel) => `<li style="margin:0.35rem 0"><a href="${escapeHtml(rel.path)}" style="color:#FF6B00;font-weight:600;text-decoration:none">${escapeHtml(rel.title)}</a></li>`)
    .join("");

  return wrapSsrShell(`<main><article>
<nav aria-label="Breadcrumb" style="font-size:0.8rem;color:#71717a;margin-bottom:1rem"><a href="/" style="color:#71717a;text-decoration:none">Home</a> &gt; <a href="/guides" style="color:#71717a;text-decoration:none">Guides</a> &gt; <span style="color:#18181b;font-weight:600">${escapeHtml(article.title)}</span></nav>
<header style="padding-bottom:1.5rem;border-bottom:1px solid #e4e4e7">
<h1 style="font-size:2rem;font-weight:800;line-height:1.2;margin:0 0 0.75rem;color:#09090b">${escapeHtml(article.title)}</h1>
<p style="font-size:1.05rem;color:#52525b;margin:0 0 0.75rem">${escapeHtml(article.summary)}</p>
<p style="font-size:0.85rem;color:#71717a;margin:0">By ${escapeHtml(article.author)} | Updated ${escapeHtml(article.updatedAt)} | ${escapeHtml(article.readTime)}</p>
</header>
${sectionsHtml}
<section style="margin-top:2.25rem;padding-top:1.5rem;border-top:1px solid #e4e4e7"><h2 style="font-size:1.4rem;font-weight:800;margin:0 0 0.75rem;color:#09090b">Frequently Asked Questions</h2>${faqsHtml}</section>
<section style="margin-top:2rem;padding:1.5rem;border-radius:1rem;background:#09090b;color:#ffffff"><h2 style="font-size:1.25rem;font-weight:800;margin:0 0 0.5rem">${escapeHtml(article.ctaTitle)}</h2><p style="margin:0 0 1rem;color:#d4d4d8">${escapeHtml(article.ctaBody)}</p><a href="/studio" style="display:inline-block;background:#FF6B00;color:#ffffff;padding:0.6rem 1.2rem;border-radius:0.6rem;font-weight:700;text-decoration:none">Open AppAssets Studio</a></section>
<nav aria-label="Related guides" style="margin-top:2rem"><h2 style="font-size:1.15rem;font-weight:700;margin:0 0 0.5rem">Continue Reading</h2><ul style="padding-left:1.25rem;list-style:disc">${relatedLinks}<li style="margin:0.35rem 0"><a href="/guidelines" style="color:#FF6B00;font-weight:600;text-decoration:none">App Store &amp; Google Play Guidelines</a></li></ul></nav>
</article></main>`);
}

function renderGuidesIndexSsrHtml(): string {
  const items = GUIDE_ARTICLES.map(
    (a) =>
      `<article style="padding:1.25rem;border:1px solid #e4e4e7;border-radius:0.9rem;margin:1rem 0;background:#fafafa"><h2 style="font-size:1.2rem;font-weight:700;margin:0 0 0.4rem"><a href="${escapeHtml(a.path)}" style="color:#09090b;text-decoration:none">${escapeHtml(a.title)}</a></h2><p style="margin:0 0 0.4rem;color:#52525b">${escapeHtml(a.summary)}</p><p style="margin:0;font-size:0.8rem;color:#FF6B00;font-weight:600">${escapeHtml(a.category)} · ${escapeHtml(a.readTime)}</p></article>`,
  ).join("");
  return wrapSsrShell(`<main>
<nav aria-label="Breadcrumb" style="font-size:0.8rem;color:#71717a;margin-bottom:0.75rem"><a href="/" style="color:#71717a;text-decoration:none">Home</a> &gt; <span>Guides</span></nav>
<h1 style="font-size:2rem;font-weight:800;margin:0 0 0.6rem;color:#09090b">App Store &amp; Google Play Asset Guides</h1>
<p style="margin:0 0 1.5rem;color:#52525b">Practical specifications and checklists for creating compliant iOS, iPad, and Android screenshots, feature graphics, and app icons.</p>
${items}
<article style="padding:1.25rem;border:1px solid #e4e4e7;border-radius:0.9rem;margin:1rem 0;background:#fafafa"><h2 style="font-size:1.2rem;font-weight:700;margin:0 0 0.4rem"><a href="/guidelines" style="color:#09090b;text-decoration:none">App Store &amp; Google Play Screenshot Guidelines — Sizes &amp; Rules</a></h2><p style="margin:0;color:#52525b">Quick specification sheet for pixel dimensions, PNG format rules, and pre-flight checks.</p></article>
</main>`);
}

function renderStaticRouteSsrHtml(pathname: string): string {
  if (pathname === "/guides") return renderGuidesIndexSsrHtml();
  if (pathname.startsWith("/guides/")) {
    const article = getGuideBySlug(pathname.slice("/guides/".length));
    if (article) return renderArticleSsrHtml(article);
  }
  if (pathname === "/guidelines") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">App Store &amp; Google Play Screenshot Guidelines — Sizes &amp; Rules</h1><p style="color:#52525b;margin:0 0 1rem">Reference specifications for Apple App Store Connect (iPhone 6.9-inch 1320x2868, iPhone 6.3-inch 1206x2622, iPad 13-inch 2064x2752, 24-bit RGB PNG with no alpha transparency) and Google Play Console (1024x500 Feature Graphic, 512x512 App Icon, 108dp Adaptive Icons).</p><p><a href="/guides" style="color:#FF6B00;font-weight:600">Browse Developer Guides</a></p></main>`);
  }
  if (pathname === "/about") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">About AppAssets Studio</h1><p style="color:#52525b;margin:0 0 1rem">AppAssets Studio is a free in-browser screenshot, feature graphic, and app icon studio built by Hans Raj to help mobile developers ship App Store and Google Play assets faster with 100% local rendering.</p><p><a href="/guides" style="color:#FF6B00;font-weight:600">Developer Guides</a></p></main>`);
  }
  if (pathname === "/privacy") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">Privacy Policy — AppAssets Studio</h1><p style="color:#52525b">AppAssets Studio processes screenshots locally in your browser without uploading unreleased app captures to third-party servers. Google Analytics and Google AdSense cookie disclosures apply to public web pages.</p></main>`);
  }
  if (pathname === "/terms") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">Terms &amp; Conditions — AppAssets Studio</h1><p style="color:#52525b">Terms of use for AppAssets Studio, asset ownership, and App Store / Google Play compliance responsibilities.</p></main>`);
  }
  if (pathname === "/contact") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">Contact Us — AppAssets Studio</h1><p style="color:#52525b">Reach out to the AppAssets Studio team for bug reports, feature requests, or store specification questions.</p></main>`);
  }
  if (pathname === "/") {
    const guideLinks = GUIDE_ARTICLES.slice(-3)
      .reverse()
      .map((a) => `<li style="margin:0.45rem 0"><a href="${escapeHtml(a.path)}" style="color:#FF6B00;font-weight:600;text-decoration:none">${escapeHtml(a.title)}</a></li>`)
      .join("");
    return wrapSsrShell(`<main><h1 style="font-size:2.1rem;font-weight:800;line-height:1.2;margin:0 0 0.75rem;color:#09090b">AppAssets Studio — App Store &amp; Google Play Screenshot Automation</h1><p style="font-size:1.05rem;color:#52525b;margin:0 0 1.5rem">Free in-browser tool to frame iPhone, iPad, and Android screenshots, build 1024x500 Google Play feature graphics, generate iOS and Android app icons, and run 11 pre-flight store compliance checks with zero uploads.</p><section style="margin-top:1.5rem"><h2 style="font-size:1.25rem;font-weight:700;margin:0 0 0.5rem">Latest Guides</h2><ul style="padding-left:1.25rem;list-style:disc">${guideLinks}</ul></section></main>`);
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
