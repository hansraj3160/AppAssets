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
<footer style="border-top:1px solid #e4e4e7;padding:2.5rem 1.5rem;margin-top:3rem;background:#fafafa;color:#52525b;font-size:0.8rem">
<div style="max-width:72rem;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.5rem">
<div><strong style="color:#09090b">AppAssets Studio</strong><p style="margin:0.4rem 0 0;max-width:22rem">Free in-browser App Store &amp; Google Play screenshot automation, device framing, and pre-flight store compliance checks.</p></div>
<div><strong style="color:#09090b">Resources &amp; Contact</strong><ul style="list-style:none;padding:0;margin:0.5rem 0 0;display:flex;flex-wrap:wrap;gap:1rem">
<li><a href="/guides" style="color:#52525b;text-decoration:none">Developer Guides</a></li>
<li><a href="/guidelines" style="color:#52525b;text-decoration:none">Store Guidelines</a></li>
<li><a href="/about" style="color:#52525b;text-decoration:none">About Us</a></li>
<li><a href="/contact" style="color:#52525b;text-decoration:none">Contact Us</a></li>
<li><a href="/privacy" style="color:#52525b;text-decoration:none">Privacy Policy</a></li>
<li><a href="/terms" style="color:#52525b;text-decoration:none">Terms &amp; Conditions</a></li>
</ul></div>
</div>
</footer>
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

  const officialRefsHtml = article.officialRefs?.length
    ? `<section style="margin-top:1.75rem;padding-top:1.25rem;border-top:1px solid #e4e4e7"><h2 style="font-size:1.1rem;font-weight:700;margin:0 0 0.5rem">Official Store Documentation</h2><ul style="padding-left:1.25rem;list-style:disc">${article.officialRefs.map((r) => `<li style="margin:0.3rem 0"><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" style="color:#FF6B00;font-weight:600;text-decoration:none">${escapeHtml(r.label)}</a></li>`).join("")}</ul></section>`
    : "";

  return wrapSsrShell(`<main><article>
<nav aria-label="Breadcrumb" style="font-size:0.8rem;color:#71717a;margin-bottom:1rem"><a href="/" style="color:#71717a;text-decoration:none">Home</a> &gt; <a href="/guides" style="color:#71717a;text-decoration:none">Guides</a> &gt; <span style="color:#18181b;font-weight:600">${escapeHtml(article.title)}</span></nav>
<header style="padding-bottom:1.5rem;border-bottom:1px solid #e4e4e7">
<h1 style="font-size:2rem;font-weight:800;line-height:1.2;margin:0 0 0.75rem;color:#09090b">${escapeHtml(article.title)}</h1>
<p style="font-size:1.05rem;color:#52525b;margin:0 0 0.75rem">${escapeHtml(article.summary)}</p>
<p style="font-size:0.85rem;color:#71717a;margin:0">By ${escapeHtml(article.author)} | Updated ${escapeHtml(article.updatedAt)} | ${escapeHtml(article.readTime)}</p>
</header>
${sectionsHtml}
<section style="margin-top:2.25rem;padding-top:1.5rem;border-top:1px solid #e4e4e7"><h2 style="font-size:1.4rem;font-weight:800;margin:0 0 0.75rem;color:#09090b">Frequently Asked Questions</h2>${faqsHtml}</section>
<section style="margin-top:2rem;padding:1.5rem;border-radius:1rem;background:#09090b;color:#ffffff"><h2 style="font-size:1.25rem;font-weight:800;margin:0 0 0.5rem">${escapeHtml(article.ctaTitle)}</h2><p style="margin:0 0 1rem;color:#d4d4d8">${escapeHtml(article.ctaBody)}</p><a href="/studio" style="display:inline-block;background:#FF6B00;color:#ffffff;padding:0.6rem 1.2rem;border-radius:0.6rem;font-weight:700;text-decoration:none">Try AppAssets Studio Screenshot Editor</a></section>
${officialRefsHtml}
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
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">App Store &amp; Google Play Screenshot Guidelines — Sizes &amp; Rules</h1>
<p style="color:#52525b;margin:0 0 1rem">Official pixel dimensions, color format requirements, and pre-flight submission checks for Apple App Store Connect and Google Play Console.</p>
<section><h2>Apple App Store Dimensions</h2><ul><li>iPhone 6.9-inch Display: 1320 × 2868 px (or 1290 × 2796 px) — sRGB 24-bit RGB PNG, no alpha channel.</li><li>iPhone 6.3-inch Display: 1206 × 2622 px.</li><li>iPhone 6.5-inch Display: 1284 × 2778 px.</li><li>iPad 13-inch Display: 2064 × 2752 px (mandatory if universal).</li><li>Apple App Store Master Icon: 1024 × 1024 px opaque square PNG.</li></ul></section>
<section><h2>Google Play Console Dimensions</h2><ul><li>Phone Screenshots: 1080 × 1920 px or 1290 × 2796 px (min 2, max 8).</li><li>Feature Graphic: 1024 × 500 px opaque PNG or JPEG (mandatory).</li><li>Google Play Store Icon: 512 × 512 px opaque PNG.</li></ul></section>
<section><h2>ASO Screenshot Best Practices</h2><p>Most users decide whether to explore an app from the first few screenshots they see in search results. Keep headlines short (3–5 words), use high-contrast typography, and validate all 11 pre-flight rules before exporting.</p></section>
<p><a href="/guides" style="color:#FF6B00;font-weight:600">Browse All 10 Developer Guides</a> | <a href="/studio" style="color:#FF6B00;font-weight:600">Open Screenshot Studio</a></p></main>`);
  }
  if (pathname === "/about") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">About AppAssets Studio</h1>
<p style="color:#52525b;margin:0 0 1rem">AppAssets Studio was created by Hans Raj, a mobile developer, to turn tedious App Store and Google Play screenshot preparation into a fast, privacy-first in-browser workflow.</p>
<section><h2>100% Local Browser Processing</h2><p>Unlike cloud design tools that require uploading unreleased app screens to remote servers, AppAssets Studio performs device framing, canvas compositing, contrast checks, and ZIP packaging directly on your device.</p></section>
<section><h2>Open Source &amp; Free</h2><p>AppAssets Studio and its CLI are open source under the MIT license, giving solo developers and mobile teams exact iOS, iPad, and Android exports with zero watermarks.</p></section>
<p><a href="/guides" style="color:#FF6B00;font-weight:600">Read Developer Guides</a> | <a href="/studio" style="color:#FF6B00;font-weight:600">Launch Studio</a></p></main>`);
  }
  if (pathname === "/privacy") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">Privacy Policy — AppAssets Studio</h1>
<p style="color:#52525b;margin:0 0 1rem">AppAssets Studio processes your app screenshots locally in your browser without uploading unreleased app captures to third-party servers.</p>
<section><h2>Cookies, Analytics &amp; Google AdSense</h2><p>With your consent, public pages use Google Analytics 4 (with IP anonymization) and Google AdSense cookies to measure traffic and serve relevant ads. You can accept or decline optional cookies at any time or opt out via Google Ads Settings.</p></section>
<section><h2>Local Storage</h2><p>Design presets, theme choices, and cookie consent preferences are stored locally in your browser's storage.</p></section></main>`);
  }
  if (pathname === "/terms") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">Terms &amp; Conditions — AppAssets Studio</h1>
<p style="color:#52525b;margin:0 0 1rem">By using AppAssets Studio, you retain 100% ownership of all screenshots, app icons, feature graphics, and exported ZIP packages you create.</p>
<section><h2>Store Compliance Responsibility</h2><p>While AppAssets Studio provides 11 automated pre-flight checks against Apple App Store and Google Play rules, final App Review and Play Console approval depends on your full app submission and metadata accuracy.</p></section></main>`);
  }
  if (pathname === "/contact") {
    return wrapSsrShell(`<main><h1 style="font-size:2rem;font-weight:800;margin:0 0 0.75rem">Contact Us — AppAssets Studio</h1>
<p style="color:#52525b;margin:0 0 1rem">Have a bug report, device frame request, or question about App Store or Google Play screenshot formatting? Reach out directly at <a href="mailto:support@appassetstudio.com" style="color:#FF6B00;font-weight:600">support@appassetstudio.com</a>.</p>
<section><h2>Support &amp; Partnerships</h2><p>We typically respond within 24–48 hours for developer support, feature requests, and documentation feedback.</p></section></main>`);
  }
  if (pathname === "/") {
    const guideLinks = GUIDE_ARTICLES.slice(-3)
      .reverse()
      .map(
        (a) =>
          `<li style="margin:0.5rem 0"><a href="${escapeHtml(a.path)}" style="color:#FF6B00;font-weight:700;text-decoration:none">${escapeHtml(a.title)}</a> — <span style="color:#52525b">${escapeHtml(a.summary)}</span></li>`,
      )
      .join("");
    return wrapSsrShell(`<main>
<section style="padding-bottom:2rem;border-bottom:1px solid #e4e4e7">
<h1 style="font-size:2.2rem;font-weight:800;line-height:1.15;margin:0 0 0.85rem;color:#09090b">AppAssets Studio — App Store &amp; Google Play Screenshot Automation</h1>
<p style="font-size:1.05rem;color:#52525b;margin:0 0 1.25rem">Free in-browser tool to frame iPhone, iPad, and Android screenshots in 2D or 3D bezels, build 1024×500 Google Play feature graphics, generate iOS and Android app icons, and run 11 pre-flight store compliance checks with zero uploads.</p>
<a href="/studio" style="display:inline-block;background:#FF6B00;color:#ffffff;padding:0.65rem 1.25rem;border-radius:0.65rem;font-weight:700;text-decoration:none">Start Designing Free</a>
</section>
<section style="margin-top:2rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem">
<div style="padding:1rem;border:1px solid #e4e4e7;border-radius:0.75rem"><strong>11 Review Rules</strong><p style="margin:0.25rem 0 0;color:#52525b;font-size:0.9rem">Automated Apple &amp; Google Play pre-flight checks.</p></div>
<div style="padding:1rem;border:1px solid #e4e4e7;border-radius:0.75rem"><strong>5 Layout Sequences</strong><p style="margin:0.25rem 0 0;color:#52525b;font-size:0.9rem">Single Focus, Duo Overlap, Trio Story, Panorama, and Offset.</p></div>
<div style="padding:1rem;border:1px solid #e4e4e7;border-radius:0.75rem"><strong>2 Stores, 1 ZIP</strong><p style="margin:0.25rem 0 0;color:#52525b;font-size:0.9rem">App Store Connect &amp; Play Console folders exported together.</p></div>
<div style="padding:1rem;border:1px solid #e4e4e7;border-radius:0.75rem"><strong>0 KB Uploaded</strong><p style="margin:0.25rem 0 0;color:#52525b;font-size:0.9rem">All rendering and framing happens locally in your browser.</p></div>
</section>
<section style="margin-top:2rem"><h2 style="font-size:1.35rem;font-weight:800;margin:0 0 0.75rem">Latest Developer Guides</h2><ul style="padding-left:1.25rem;list-style:disc">${guideLinks}</ul><p style="margin-top:0.75rem"><a href="/guides" style="color:#FF6B00;font-weight:600">Browse all 10 guides</a> · <a href="/guidelines" style="color:#FF6B00;font-weight:600">Store Guidelines</a></p></section>
<section style="margin-top:2rem"><h2 style="font-size:1.35rem;font-weight:800;margin:0 0 0.75rem">Frequently Asked Questions</h2>
<p><strong>Is AppAssets free?</strong> Yes, open source and free for personal and commercial apps.</p>
<p><strong>Are screenshots kept private?</strong> Yes, compositing and export run locally in your browser without uploading raw captures.</p>
<p><strong>Which sizes are supported?</strong> iPhone 6.9-inch (1320×2868), 6.3-inch (1206×2622), iPad 13-inch (2064×2752), Android Pixel, 1024×500 Feature Graphic, and 1024×1024 / 512×512 app icons.</p>
</section>
</main>`);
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
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${SITE_ORIGIN}/apple-touch-icon.png" />`,
    );

  if (jsonLd) {
    html = html.replace("</head>", `  ${jsonLd}\n  </head>`);
  }
  if (ssrBody) {
    html = html.replace('<div id="root"></div>', `<div id="root">${ssrBody}</div>`);
  }
  return html;
}
