import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { GUIDE_ARTICLES } from "../src/guides-data.ts";
import { injectRouteSeoHtml } from "../src/studio-server/seo.ts";

const ROOT = resolve(import.meta.dirname, "..");
const DIST_DIR = join(ROOT, "studio", "dist");
const BASE_HTML_PATH = join(DIST_DIR, "index.html");

if (!existsSync(BASE_HTML_PATH)) {
  console.error(`Missing Vite build output at ${BASE_HTML_PATH}`);
  process.exit(1);
}

const templateHtml = readFileSync(BASE_HTML_PATH, "utf8");

// Save client-rendered shell for /studio before overwriting studio/dist/index.html
const studioHtml = injectRouteSeoHtml(templateHtml, "/studio");
writeFileSync(join(DIST_DIR, "studio.html"), studioHtml, "utf8");

const PRERENDER_ROUTES = [
  "/",
  "/guides",
  ...GUIDE_ARTICLES.map((a) => a.path),
  "/guidelines",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
];

for (const route of PRERENDER_ROUTES) {
  const html = injectRouteSeoHtml(templateHtml, route);
  const outPath =
    route === "/" ? join(DIST_DIR, "index.html") : join(DIST_DIR, route.slice(1), "index.html");
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, html, "utf8");
}

console.log(`Prerendered ${PRERENDER_ROUTES.length} static routes + /studio shell into ${DIST_DIR}`);
