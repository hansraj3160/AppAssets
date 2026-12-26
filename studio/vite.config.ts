import { createReadStream, existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import { resolveContainedPath } from "../src/security.ts";
import {
  aiCopyHandler,
  bannerExportHandler,
  deleteAllHandler,
  deleteHandler,
  designHandler,
  eventsHandler,
  exportHandler,
  faviconExportHandler,
  getSessionIdFromRequest,
  healthHandler,
  iconHandler,
  importHandler,
  localesHandler,
  markInternalWrite,
  replaceCaptureHandler,
  resolveWorkspacePaths,
  selectedExportZipHandler,
  type StudioApi,
  singleExportHandler,
  studioPaths,
  syncCapturesHandler,
} from "../src/studio-server.ts";

const SRC_DIR = resolve(import.meta.dirname, "src");
const APPASSETS_ROOT = resolve(import.meta.dirname, "..");
const STUDIO_PUBLIC = resolve(import.meta.dirname, "public");

// APPASSETS_CONFIG points at a config outside this repo; out/ and the design
// sidecar live next to it.
const CONFIG = process.env.APPASSETS_CONFIG
  ? resolve(process.env.APPASSETS_CONFIG)
  : join(APPASSETS_ROOT, "appassets.config.ts");
const PATHS = studioPaths(CONFIG);

/**
 * Dev server: `out/web` is the static root - the manifest, the bezel art and
 * symlinks to the raw captures and finished assets, all served from `/`.
 * Nothing is copied into the studio, so a re-run of `appassets capture` shows
 * up on reload. Run `appassets manifest` first; the directory does not exist
 * before that. `fs.allow` covers the root because the studio imports
 * src/layouts.ts for the shared geometry.
 *
 * Build: no publicDir, so studio/dist is just the app shell. `appassets studio`
 * serves it together with the app's out/web and the same API (see
 * src/studio-server.ts); that is what the npm package ships.
 */
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss(), appassetsApi()],
  resolve: { alias: { "@": SRC_DIR } },
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  publicDir: command === "build" ? resolve(import.meta.dirname, "public") : PATHS.webDir,
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/firebase") || id.includes("node_modules/@firebase")) {
            return "vendor-firebase";
          }
          if (id.includes("node_modules/motion") || id.includes("node_modules/framer-motion")) {
            return "vendor-motion";
          }
        },
      },
    },
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
    open: false,
    fs: { allow: [APPASSETS_ROOT, PATHS.outDir] },
  },
}));

/** Mounts the shared /api handlers on the dev server, running the CLI from source. */
function appassetsApi(): Plugin {
  const api: StudioApi = {
    paths: PATHS,
    cli: [process.execPath, join(APPASSETS_ROOT, "src", "cli.ts")],
  };
  const design = designHandler(api);
  const exp = exportHandler(api);
  const expSingle = singleExportHandler(api);
  const expSelectedZip = selectedExportZipHandler(api);
  const expBanner = bannerExportHandler(api);
  const expFavicon = faviconExportHandler(api);
  const icon = iconHandler(api);
  const imp = importHandler(api);
  const repCapture = replaceCaptureHandler(api);
  const syncCaptures = syncCapturesHandler(api);
  const del = deleteHandler(api);
  const delAll = deleteAllHandler(api);
  const locales = localesHandler(api);
  const aiCopy = aiCopyHandler(api);
  const health = healthHandler(api);
  const events = eventsHandler(api);
  return {
    name: "appassets-api",
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, _res, next) => {
        if (req.method && req.method !== "GET" && req.url?.startsWith("/api/")) {
          markInternalWrite(getSessionIdFromRequest(req));
        }
        next();
      });
      server.middlewares.use("/api/events", events);
      server.middlewares.use("/api/health", health);
      server.middlewares.use("/health", health);
      server.middlewares.use("/api/ai/generate-copy", aiCopy);
      server.middlewares.use("/api/design", design);
      server.middlewares.use("/api/locales", locales);
      server.middlewares.use("/api/icon", icon);
      server.middlewares.use("/api/export-single", expSingle);
      server.middlewares.use("/api/export-selected-zip", expSelectedZip);
      server.middlewares.use("/api/export-banner", expBanner);
      server.middlewares.use("/api/export-favicon", expFavicon);
      server.middlewares.use("/api/export", (req, res) => exp(req.url ?? "")(req, res));
      server.middlewares.use("/api/import", imp);
      server.middlewares.use("/api/replace-capture", repCapture);
      server.middlewares.use("/api/sync-captures", syncCaptures);
      server.middlewares.use("/api/delete-all", delAll);
      server.middlewares.use("/api/delete", del);
      server.middlewares.use((req, res, next) => {
        const sessionId = getSessionIdFromRequest(req);
        if (sessionId !== "default") {
          const sessionPaths = resolveWorkspacePaths(api, sessionId);
          const rawUrl = req.url ?? "/";
          const path = rawUrl.split("?")[0]!;

          if (path === "/store.json" && existsSync(join(sessionPaths.webDir, "store.json"))) {
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "no-store");
            createReadStream(join(sessionPaths.webDir, "store.json")).pipe(res);
            return;
          }

          let decodedPath: string;
          try {
            decodedPath = decodeURIComponent(path);
          } catch {
            decodedPath = "";
          }
          const sessionFilePath = decodedPath
            ? resolveContainedPath(sessionPaths.webDir, [decodedPath.replace(/^\/+/, "")])
            : null;
          if (sessionFilePath && existsSync(sessionFilePath) && statSync(sessionFilePath).isFile()) {
            createReadStream(sessionFilePath).pipe(res);
            return;
          }
        }

        const cleanUrlPath = (req.url ?? "/").split("?")[0] ?? "/";
        const extMatch = cleanUrlPath.match(/\.(png|svg|ico|webp)$/i);
        if (extMatch) {
          let decodedClean: string;
          try {
            decodedClean = decodeURIComponent(cleanUrlPath);
          } catch {
            decodedClean = "";
          }
          const mimeTypes: Record<string, string> = {
            png: "image/png",
            svg: "image/svg+xml",
            ico: "image/x-icon",
            webp: "image/webp",
          };
          const relPath = decodedClean.replace(/^\/+/, "");
          const studioFile = relPath ? resolveContainedPath(STUDIO_PUBLIC, [relPath]) : null;
          const rootPublicFile = relPath
            ? resolveContainedPath(join(APPASSETS_ROOT, "public"), [relPath])
            : null;
          const resolvedFile =
            studioFile && existsSync(studioFile) && statSync(studioFile).isFile()
              ? studioFile
              : rootPublicFile && existsSync(rootPublicFile) && statSync(rootPublicFile).isFile()
                ? rootPublicFile
                : null;
          if (resolvedFile) {
            const ext = extMatch[1]?.toLowerCase() ?? "png";
            res.setHeader("Content-Type", mimeTypes[ext] ?? "application/octet-stream");
            createReadStream(resolvedFile).pipe(res);
            return;
          }
        }
        next();
      });
    },
  };
}
