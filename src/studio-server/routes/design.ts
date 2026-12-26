import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { exec } from "../../exec.ts";
import { assertValidLocale } from "../../security.ts";
import {
  extractLocalesFromConfig,
  PRESET_LOCALES,
  updateLocalesInConfig,
} from "../config-helpers.ts";
import {
  MAX_DESIGN_BODY_BYTES,
  MAX_JSON_BODY_BYTES,
  MAX_MEDIA_BODY_BYTES,
  readBody,
  sendRequestError,
} from "../http.ts";
import type { Handler, StudioApi } from "../types.ts";
import { getConfigPaths, getSessionIdFromRequest, resolveWorkspacePaths } from "../workspace.ts";

/** Handles /api/health and /health for container liveness and uptime monitoring. */
export function healthHandler({ paths: _paths }: StudioApi): Handler {
  const startedAt = Date.now();
  return (_req, res) => {
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(
      JSON.stringify({
        status: "ok",
        service: "appassets-studio",
        uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
        timestamp: new Date().toISOString(),
      }),
    );
  };
}

const DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i;

/**
 * Extracts inline base64 data:image/* strings from design/store JSON payloads,
 * writes them as static image files inside webDir, and replaces them with URL
 * paths (/asset-<hash>.<ext> or /icon.png) so store.json and /api/design stay ~3 KB.
 */
export async function externalizeInlineImages(
  rawJson: string,
  paths: { webDir: string; outDir: string },
  persistPath?: string,
): Promise<string> {
  if (!rawJson.includes("data:image/")) return rawJson;
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return rawJson;
  }
  let changed = false;
  const writeDataUrl = async (dataUrl: string, preferIconName: boolean): Promise<string> => {
    const m = DATA_URL_RE.exec(dataUrl.trim());
    if (!m) return dataUrl;
    const rawExt = m[1]!.toLowerCase();
    const ext = rawExt === "jpeg" ? "jpg" : rawExt;
    const buffer = Buffer.from(m[2]!, "base64");
    const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 12);
    const fileName = preferIconName && ext === "png" ? "icon.png" : `asset-${hash}.${ext}`;
    await mkdir(paths.webDir, { recursive: true });
    await writeFile(join(paths.webDir, fileName), buffer);
    if (preferIconName && ext === "png") {
      await mkdir(paths.outDir, { recursive: true });
      await writeFile(join(paths.outDir, fileName), buffer);
    }
    changed = true;
    return `/${fileName}`;
  };

  const walk = async (node: unknown, key?: string): Promise<unknown> => {
    if (typeof node === "string") {
      if (node.length > 4096 && node.startsWith("data:image/")) {
        const isIcon = key === "appIcon" || key === "icon";
        return writeDataUrl(node, isIcon);
      }
      return node;
    }
    if (Array.isArray(node)) {
      const out = new Array(node.length);
      for (let i = 0; i < node.length; i++) {
        out[i] = await walk(node[i]);
      }
      return out;
    }
    if (node && typeof node === "object") {
      const rec = node as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(rec)) {
        out[k] = await walk(v, k);
      }
      return out;
    }
    return node;
  };

  const updated = await walk(parsed);
  if (!changed) return rawJson;
  const serialized = `${JSON.stringify(updated, null, 2)}\n`;
  if (persistPath) {
    const tmp = `${persistPath}.tmp`;
    await writeFile(tmp, serialized);
    await rename(tmp, persistPath);
  }
  return serialized;
}

/** Handles /api/design. */
export function designHandler(api: StudioApi): Handler {
  return (req, res) => {
    const sessionId = getSessionIdFromRequest(req);
    const paths = resolveWorkspacePaths(api, sessionId);

    if (req.method === "GET") {
      (async () => {
        const tryServe = async (filePath: string) => {
          const raw = await readFile(filePath, "utf8");
          const slim = await externalizeInlineImages(raw, paths, filePath);
          res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
          res.end(slim);
        };
        try {
          await tryServe(paths.designFile);
        } catch {
          if (sessionId === "default" && existsSync(api.paths.designFile)) {
            try {
              await tryServe(api.paths.designFile);
              return;
            } catch {}
          }
          res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
          res.end("{}");
        }
      })();
      return;
    }
    if (req.method !== "PUT") {
      res.statusCode = 405;
      res.end("GET or PUT only");
      return;
    }
    (async () => {
      let body: string;
      try {
        body = await readBody(req, MAX_DESIGN_BODY_BYTES);
      } catch (err) {
        sendRequestError(res, err, false);
        return;
      }
      let design: Record<string, unknown>;
      try {
        design = JSON.parse(body);
        if (!design || typeof design !== "object") throw new Error();
      } catch {
        res.statusCode = 400;
        res.end("Body must be a JSON object.");
        return;
      }
      try {
        await mkdir(paths.configDir, { recursive: true });
        const slim = await externalizeInlineImages(JSON.stringify(design), paths);
        const tmp = `${paths.designFile}.tmp`;
        await writeFile(tmp, slim.endsWith("\n") ? slim : `${slim}\n`);
        await rename(tmp, paths.designFile);
        res.statusCode = 204;
        res.end();
      } catch (err) {
        res.statusCode = 500;
        res.end(`Failed to write ${paths.designFile}: ${err}`);
      }
    })();
  };
}

/**
 * Renders a pixel-perfect square PNG app icon at the target dimension (e.g. 512 for Google Play, 1024 for App Store).
 * Preserves aspect ratio, centers the icon mark, and applies optional background styling.
 */
export async function renderAppIconCanvas(
  iconSource: string | Buffer,
  size: number,
  options?: {
    scale?: number;
    bg?: string;
    offsetX?: number;
    offsetY?: number;
    cornerRadius?: number;
  },
): Promise<Buffer> {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");

  const cornerRadius = options?.cornerRadius ?? 0;
  if (cornerRadius > 0) {
    const radiusPx = (cornerRadius / 100) * size;
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, radiusPx);
    ctx.clip();
  }

  if (options?.bg && options.bg !== "transparent") {
    ctx.fillStyle = options.bg;
    ctx.fillRect(0, 0, size, size);
  }

  const img = await loadImage(iconSource);
  const scale = options?.scale ?? 1.0;
  const offsetX = options?.offsetX ?? 0;
  const offsetY = options?.offsetY ?? 0;

  const imgAspect = img.width / img.height;
  let drawW = size * scale;
  let drawH = size * scale;
  if (imgAspect > 1) {
    drawH = drawW / imgAspect;
  } else if (imgAspect < 1) {
    drawW = drawH * imgAspect;
  }

  const drawX = (size - drawW) / 2 + (offsetX / 100) * drawW;
  const drawY = (size - drawH) / 2 + (offsetY / 100) * drawH;

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  return canvas.toBuffer("image/png");
}

/** Handles /api/icon for uploading, retrieving, and resetting app icon/logo. */
export function iconHandler(api: StudioApi): Handler {
  return (req, res) => {
    const sessionId = getSessionIdFromRequest(req);
    const paths = resolveWorkspacePaths(api, sessionId);

    if (req.method === "GET") {
      (async () => {
        let iconUrl: string | null = null;
        if (existsSync(paths.designFile)) {
          try {
            const design = JSON.parse(await readFile(paths.designFile, "utf8"));
            if (design?.appIcon) iconUrl = design.appIcon;
          } catch {}
        }
        if (!iconUrl) {
          const webIcon = join(paths.webDir, "icon.png");
          const outIcon = join(paths.outDir, "icon.png");
          if (existsSync(webIcon) || existsSync(outIcon)) {
            iconUrl = "/icon.png";
          }
        }
        res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ iconUrl }));
      })();
      return;
    }

    if (req.method === "POST") {
      readBody(req, MAX_MEDIA_BODY_BYTES).then(
        async (body) => {
          try {
            const { dataUrl } = JSON.parse(body) as { dataUrl: string };
            if (!dataUrl) {
              res.statusCode = 400;
              res.end("dataUrl required");
              return;
            }

            const base64Data = dataUrl.includes(";base64,")
              ? dataUrl.split(";base64,")[1]!
              : dataUrl.replace(/^data:[^;]+;base64,/, "");
            const buffer = Buffer.from(base64Data, "base64");

            await mkdir(paths.webDir, { recursive: true });
            await mkdir(paths.outDir, { recursive: true });

            await writeFile(join(paths.webDir, "icon.png"), buffer);
            await writeFile(join(paths.outDir, "icon.png"), buffer);

            let design: Record<string, any> = {};
            if (existsSync(paths.designFile)) {
              try {
                design = JSON.parse(await readFile(paths.designFile, "utf8"));
              } catch {}
            }
            design.appIcon = "/icon.png";
            if (design.appInfo && typeof design.appInfo === "object") {
              design.appInfo.icon = "/icon.png";
            }
            const tmp = `${paths.designFile}.tmp`;
            await writeFile(tmp, `${JSON.stringify(design, null, 2)}\n`);
            await rename(tmp, paths.designFile);

            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true, iconUrl: "/icon.png" }));
          } catch (err) {
            sendRequestError(res, err, false);
          }
        },
        (err) => sendRequestError(res, err, false),
      );
      return;
    }

    if (req.method === "DELETE") {
      (async () => {
        try {
          const webIcon = join(paths.webDir, "icon.png");
          const outIcon = join(paths.outDir, "icon.png");
          if (existsSync(webIcon)) await rm(webIcon, { force: true });
          if (existsSync(outIcon)) await rm(outIcon, { force: true });

          if (existsSync(paths.designFile)) {
            try {
              const design = JSON.parse(await readFile(paths.designFile, "utf8"));
              delete design.appIcon;
              if (design.appInfo && typeof design.appInfo === "object") {
                delete design.appInfo.icon;
              }
              const tmp = `${paths.designFile}.tmp`;
              await writeFile(tmp, `${JSON.stringify(design, null, 2)}\n`);
              await rename(tmp, paths.designFile);
            } catch {}
          }

          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ success: true, iconUrl: null }));
        } catch (err) {
          res.statusCode = 500;
          res.end(err instanceof Error ? err.message : String(err));
        }
      })();
      return;
    }

    res.statusCode = 405;
    res.end("GET, POST, or DELETE only");
  };
}

/** Handles GET and POST /api/locales */
export function localesHandler(api: StudioApi): Handler {
  return (req, res) => {
    const sessionId = getSessionIdFromRequest(req);
    const paths = resolveWorkspacePaths(api, sessionId);
    const cli = api.cli;

    if (req.method === "GET") {
      (async () => {
        try {
          let currentLocales: string[] = [];
          if (existsSync(paths.designFile)) {
            try {
              const design = JSON.parse(await readFile(paths.designFile, "utf8"));
              if (Array.isArray(design.locales) && design.locales.length > 0) {
                currentLocales = design.locales;
              }
            } catch {}
          }
          if (currentLocales.length === 0) {
            const configFiles = getConfigPaths(paths);
            for (const cfgPath of configFiles) {
              try {
                const content = await readFile(cfgPath, "utf8");
                currentLocales = extractLocalesFromConfig(content);
                if (currentLocales.length > 0) break;
              } catch {}
            }
          }
          if (currentLocales.length === 0) {
            currentLocales = ["en-US"];
          }

          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ locales: currentLocales, presets: PRESET_LOCALES }));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
        }
      })();
      return;
    }

    if (req.method === "POST") {
      readBody(req, MAX_JSON_BODY_BYTES).then(
        async (body) => {
          try {
            const payload = JSON.parse(body || "{}") as {
              action?: "add" | "remove";
              locale?: string;
              locales?: string[];
            };

            let currentLocales: string[] = [];
            const configFiles = getConfigPaths(paths);
            for (const cfgPath of configFiles) {
              try {
                const content = await readFile(cfgPath, "utf8");
                currentLocales = extractLocalesFromConfig(content);
                if (currentLocales.length > 0) break;
              } catch {}
            }
            if (currentLocales.length === 0) currentLocales = ["en-US"];

            let updatedLocales: string[] = [...currentLocales];

            if (Array.isArray(payload.locales) && payload.locales.length > 0) {
              updatedLocales = Array.from(
                new Set(payload.locales.map((l) => assertValidLocale(l))),
              );
            } else if (payload.action === "add" && payload.locale) {
              const l = assertValidLocale(payload.locale);
              if (!updatedLocales.includes(l)) {
                updatedLocales.push(l);
              }
            } else if (payload.action === "remove" && payload.locale) {
              const l = assertValidLocale(payload.locale);
              if (updatedLocales.length <= 1) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: "Cannot remove the only remaining locale" }));
                return;
              }
              updatedLocales = updatedLocales.filter((item) => item !== l);
            } else {
              res.statusCode = 400;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ error: "Invalid locale request payload" }));
              return;
            }

            if (updatedLocales.length === 0) {
              updatedLocales = ["en-US"];
            }

            for (const cfgPath of configFiles) {
              try {
                const content = await readFile(cfgPath, "utf8");
                const updatedContent = updateLocalesInConfig(content, updatedLocales);
                await writeFile(cfgPath, updatedContent, "utf8");
              } catch {}
            }

            if (existsSync(paths.designFile)) {
              try {
                const design = JSON.parse(await readFile(paths.designFile, "utf8"));
                design.locales = updatedLocales;
                await writeFile(paths.designFile, JSON.stringify(design, null, 2), "utf8");
              } catch {}
            }

            const [bin, ...prefix] = cli;
            const manifestRes = await exec(
              bin!,
              [...prefix, "manifest", "--config", paths.configPath],
              { quiet: true },
            );
            if (manifestRes.code !== 0) {
              console.error(
                "Manifest failed in localesHandler:",
                manifestRes.stderr || manifestRes.stdout,
              );
            }

            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: true, locales: updatedLocales }));
          } catch (err) {
            sendRequestError(res, err, true);
          }
        },
        (err) => sendRequestError(res, err, true),
      );
      return;
    }

    res.statusCode = 405;
    res.end("Method Not Allowed");
  };
}
