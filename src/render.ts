import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { deflateSync } from "node:zlib";
import {
  type Canvas,
  type CanvasGradient,
  createCanvas,
  type Image,
  loadImage,
  type SKRSContext2D,
} from "@napi-rs/canvas";
import {
  type BacklightConfig,
  backgroundToCss,
  type GlowPoint,
  type PanoramaSliceInfo,
  type PatternConfig,
  parseBackground,
  type StructuredBackground,
  withOpacity,
} from "./background.ts";
import type { CaptureManifest } from "./capture.ts";
import {
  type Decoration,
  deviceFrame,
  isPreview,
  isRtlLocale,
  type LoadedConfig,
  resolveCopyColors,
  resolvedScenes,
  type Theme,
  variantFramePath,
} from "./config.ts";
import { frameGeometryForVariant } from "./frame.ts";
import { execOrThrow } from "./exec.ts";
import {
  ensureCjkFontsLoaded,
  needsCjkFont,
  registerFonts,
  withGlyphFallback,
} from "./fonts.ts";
import { pngInfo } from "./image.ts";
import { BADGE, type Composition, compose, SCREEN_SHADOW, TYPE } from "./layouts.ts";
import { invert3x3, type Quad2D, quadBounds, solveHomography } from "./perspective.ts";
import { DEVICES, type DeviceKey, PREVIEW } from "./specs.ts";

async function readManifest(cfg: LoadedConfig, deviceKey: DeviceKey): Promise<CaptureManifest> {
  const file = join(cfg.outDir, "raw", deviceKey, "manifest.json");
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    throw new Error(`No capture manifest at ${file}. Run: appassets capture`);
  }
}

/**
 * Composites each raw screenshot into its layout on the theme background:
 * copy, decorations, then the device(s), bezel on top. Drawn with a 2D
 * canvas from the geometry compose() returns, the same call the studio's
 * ScreenshotScene makes, so the export is what the browser showed. A
 * panorama layout draws once at span × width and is sliced into store-sized
 * tiles.
 */
export async function renderScreenshots(cfg: LoadedConfig, deviceKey: DeviceKey, locale: string) {
  const spec = DEVICES[deviceKey];
  const manifest = await readManifest(cfg, deviceKey);
  // Releases before 0.3 keyed this dir by spec.label; a stale label dir
  // would otherwise ride along into the export zip.
  if (spec.label !== deviceKey)
    await rm(join(cfg.outDir, "screenshots", spec.label), { recursive: true, force: true });
  const outDir = join(cfg.outDir, "screenshots", deviceKey, locale);
  await mkdir(outDir, { recursive: true });
  // A layout change renumbers the files; stale ones would otherwise be exported.
  for (const name of await readdir(outDir)) {
    if (name.endsWith(".png")) await rm(join(outDir, name), { force: true });
  }
  // Each device brings its own bezel art and geometry: the config's frame on
  // iOS, the bundled (or config-supplied) Pixel art on android. A device spec
  // can force screen-only rendering, which drops the bezel entirely.
  const defaultFrame = deviceFrame(cfg, deviceKey);
  const screenOnly = Boolean(cfg.theme.screenOnly || spec.screenOnly);
  const bezelCache = new Map<string, Promise<Image>>();
  const loadBezel = (imagePath: string) => {
    let p = bezelCache.get(imagePath);
    if (!p) {
      p = loadImage(imagePath);
      bezelCache.set(imagePath, p);
    }
    return p;
  };

  const tile = spec.screenshot;
  const findShot = (sceneId: string) => {
    const shot = manifest.screenshots.find((s) => s.sceneId === sceneId);
    if (!shot)
      throw new Error(`Scene "${sceneId}" is in the config but not in the capture manifest.`);
    return shot;
  };

  // Output numbers count tiles, so a panorama takes two consecutive slots.
  let slot = 0;
  const jobs = resolvedScenes(cfg).map((r) => {
    const first = slot;
    slot += r.layout.span;
    return { ...r, first };
  });

  // Register compact Latin WOFF2 fonts eagerly, and lazy-load CJK fonts only
  // when rendering Chinese/CJK locales, CJK copy, or explicit Noto Sans SC.
  registerFonts();
  const renderedTexts: Array<string | undefined> = [];
  for (const { scene } of jobs) {
    renderedTexts.push(scene.headline[locale] ?? scene.headline["en-US"]);
    if (scene.subhead) renderedTexts.push(scene.subhead[locale] ?? scene.subhead["en-US"]);
    for (const d of [...(cfg.theme.decorations ?? []), ...(scene.decorations ?? [])]) {
      if (d.kind === "badge" || d.kind === "callout") {
        renderedTexts.push(d.text[locale] ?? d.text["en-US"]);
      }
    }
  }
  const useCjk = needsCjkFont({
    locale,
    fontFamily: cfg.theme.fontFamily,
    texts: renderedTexts,
  });
  if (useCjk) {
    await ensureCjkFontsLoaded();
  }

  const totalTiles = jobs.reduce((sum, j) => sum + j.layout.span, 0);
  const totalWidth = totalTiles * tile.width;

  const files = await Promise.all(
    jobs.map(async ({ scene, layout, secondScene, first }) => {
      console.log(`  frame ${scene.id}`);
      const platformAllowed = (v: string) => {
        if (spec.platform === "android") return v.startsWith("pixel-10-pro");
        if (spec.platform === "ipad") return v.startsWith("ipad-13");
        return !v.startsWith("pixel-10-pro") && !v.startsWith("ipad-13");
      };
      const sceneVariant = scene.frame && platformAllowed(scene.frame) ? scene.frame : undefined;
      const sceneGeom = sceneVariant ? frameGeometryForVariant(sceneVariant) : defaultFrame.geom;
      const sceneImage = sceneVariant ? variantFramePath(sceneVariant) : defaultFrame.image;
      const bezel = screenOnly ? null : await loadBezel(sceneImage);
      const deviceScale = scene.transform?.scale ?? cfg.theme.deviceScale;
      const deviceRotate = scene.transform?.rotate ?? cfg.theme.deviceRotate;
      const deviceOffsetX = scene.transform?.offsetX;
      const deviceOffsetY = scene.transform?.offsetY;
      const c = compose(layout, tile, cfg.theme, {
        screenOnly,
        geom: sceneGeom,
        deviceScale,
        deviceRotate,
        deviceOffsetX,
        deviceOffsetY,
      });

      const canvas = createCanvas(c.width, c.height);
      const ctx = canvas.getContext("2d");
      const background = scene.background ?? cfg.theme.background;
      const transparent = isTransparent(background);
      if (!transparent) {
        let customBgImage: Image | null = null;
        const parsedBg = parseBackground(background);
        if (parsedBg.type === "custom-image" && parsedBg.src) {
          try {
            const srcPath =
              parsedBg.src.startsWith("data:") ||
              parsedBg.src.startsWith("http://") ||
              parsedBg.src.startsWith("https://")
                ? parsedBg.src
                : resolve(cfg.root, parsedBg.src);
            customBgImage = await loadImage(srcPath);
          } catch (err) {
            console.warn(`Failed to load custom background image: ${err}`);
          }
        }

        const sliceInfo: PanoramaSliceInfo = {
          sliceIndex: first,
          totalSlices: totalTiles,
          globalX: first * tile.width,
          totalWidth: totalWidth,
          sliceWidth: c.width,
          sliceHeight: c.height,
        };
        const pattern: PatternConfig | undefined = cfg.theme.backgroundPattern
          ? {
              type: cfg.theme.backgroundPattern,
              opacity: cfg.theme.patternOpacity ?? 0.05,
              color: cfg.theme.patternColor,
            }
          : undefined;

        renderBackground(ctx, background, c.width, c.height, {
          pattern,
          panoramaOffset: cfg.theme.panoramaMode ? sliceInfo : undefined,
          customImage: customBgImage ?? undefined,
        });
      }

      if (c.copy) {
        const resolvedColors = resolveCopyColors(cfg.theme, background);
        drawCopy(
          ctx,
          c.copy,
          { width: c.designWidth, height: c.height },
          { ...cfg.theme, ...resolvedColors },
          {
            headline: pick(scene.headline, locale, scene.id, "headline"),
            subhead: scene.subhead ? pick(scene.subhead, locale, scene.id, "subhead") : undefined,
          },
          resolvedColors,
          locale,
          useCjk,
        );
      }

      const allDecorations = [...(cfg.theme.decorations ?? []), ...(scene.decorations ?? [])];
      await drawDecorations(
        ctx,
        cfg,
        allDecorations.filter((d) => d.kind !== "callout"),
        c,
        tile,
        locale,
        scene.id,
        useCjk,
      );

      for (const device of c.devices) {
        const sceneId = device.capture === "secondary" ? secondScene || scene.id : scene.id;
        const capture = await loadImage(findShot(sceneId).file);
        drawDevice(
          ctx,
          device,
          capture,
          bezel,
          { width: c.designWidth },
          cfg.theme.deviceBacklight,
        );
      }

      await drawDecorations(
        ctx,
        cfg,
        allDecorations.filter((d) => d.kind === "callout"),
        c,
        tile,
        locale,
        scene.id,
        useCjk,
      );

      const out: string[] = [];
      for (let i = 0; i < layout.span; i++) {
        const slice = createCanvas(tile.width, tile.height);
        slice.getContext("2d").drawImage(canvas, -i * tile.width, 0);
        const suffix = layout.span > 1 ? `-${i + 1}` : "";
        const name = `${String(first + i + 1).padStart(2, "0")}-${scene.id}${suffix}.png`;
        out.push(await writePng(slice, outDir, name, transparent));
      }
      return out;
    }),
  );
  return files.flat();
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const chunk = Buffer.allocUnsafe(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 4, "ascii");
  chunk.set(data, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 8 + data.length)), 8 + data.length);
  return chunk;
}

/**
 * Encodes a Canvas as an 8-bit RGB24 PNG (colorType 2, no alpha channel)
 * in-process so App Store exports never require an external ffmpeg binary.
 */
function encodeRgb24Png(canvas: Canvas): Buffer {
  const { width, height } = canvas;
  const rgba = canvas.getContext("2d").getImageData(0, 0, width, height).data;
  const stride = width * 3 + 1;
  const raw = Buffer.allocUnsafe(height * stride);

  for (let y = 0; y < height; y++) {
    const rowOut = y * stride;
    raw[rowOut] = 0; // filter type: None
    let src = y * width * 4;
    let dst = rowOut + 1;
    for (let x = 0; x < width; x++) {
      raw[dst++] = rgba[src++]!;
      raw[dst++] = rgba[src++]!;
      raw[dst++] = rgba[src++]!;
      src++; // skip alpha
    }
  }

  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const idat = deflateSync(raw);
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * Writes the canvas as an opaque RGB24 PNG. App Store rejects screenshots
 * carrying an alpha channel, and canvas.encode("png") always emits RGBA, so
 * opaque exports strip alpha on the way out. A transparent background keeps
 * the alpha channel for compositing elsewhere.
 */
async function writePng(
  canvas: Canvas,
  outDir: string,
  name: string,
  keepAlpha = false,
): Promise<string> {
  const final = join(outDir, name);
  if (keepAlpha) {
    await writeFile(final, await canvas.encode("png"));
    return final;
  }
  await writeFile(final, encodeRgb24Png(canvas));
  return final;
}

/** The headline and subhead, top-anchored or bottom-anchored per the composition. */
function drawCopy(
  ctx: SKRSContext2D,
  copy: NonNullable<Composition["copy"]>,
  tile: { width: number; height: number },
  theme: Theme,
  text: { headline: string; subhead?: string },
  colors?: { headlineColor?: string; subheadColor?: string },
  locale?: string,
  includeCjk = false,
) {
  const rtl = isRtlLocale(locale);
  const family = withGlyphFallback(theme.fontFamily, { includeCjk });
  const headlineColor = colors?.headlineColor ?? theme.headlineColor;
  const subheadColor = colors?.subheadColor ?? theme.subheadColor;
  const scale = theme.fontSizeScale ?? 1;
  const blocks = [
    {
      text: text.headline,
      font: `${TYPE.headlineWeight} ${tile.width * TYPE.headlineSize * scale}px ${family}`,
      color: headlineColor,
      lineHeight: TYPE.headlineLineHeight,
      letterSpacing: tile.width * TYPE.headlineTracking * scale,
    },
    ...(text.subhead
      ? [
          {
            text: text.subhead,
            font: `${TYPE.subheadWeight} ${tile.width * TYPE.subheadSize * scale}px ${family}`,
            color: subheadColor,
            lineHeight: TYPE.subheadLineHeight,
            letterSpacing: 0,
          },
        ]
      : []),
  ].map((b) => ({ ...b, lines: wrapLines(ctx, b.text, b.font, b.letterSpacing, copy.maxWidth) }));

  const gap = tile.height * TYPE.gap;
  const total =
    blocks.reduce((sum, b) => sum + b.lines.length * fontSize(b.font) * b.lineHeight, 0) +
    gap * (blocks.length - 1);
  let y = copy.position === "top" ? copy.y : copy.y - total;
  const align = rtl && copy.align === "left" ? "right" : copy.align;
  const x = rtl && copy.align === "left" ? tile.width - copy.x : copy.x;

  for (const b of blocks) {
    y = drawLines(ctx, { ...b, x, y, align, rtl });
    y += gap;
  }
}

/**
 * One device: the capture cover-fitted and clipped to the rounded screen,
 * then the bezel over it (its cutout is transparent), or a drop shadow
 * under the bare screen when there is no bezel. Rotated about its centre.
 */
function drawDevice(
  ctx: SKRSContext2D,
  device: Composition["devices"][number],
  capture: Image,
  bezel: Image | null,
  tile: { width: number },
  backlight?: boolean | BacklightConfig,
) {
  const { frame, screen } = device;
  ctx.save();
  if (device.rotate) {
    const cx = frame.left + frame.width / 2;
    const cy = frame.top + frame.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((device.rotate * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  // 1. Ambient backlight halo behind phone
  if (backlight) {
    drawDeviceBacklight(ctx, device, tile, backlight);
  }

  // 2. Realistic shadows behind device
  drawDeviceShadow(ctx, device, tile, Boolean(bezel), bezel);
  if (device.screenQuad && device.screenRef) {
    drawWarpedCapture(ctx, capture, device.screenQuad, device.screenRef);
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(screen.left, screen.top, screen.width, screen.height, screen.radius);
    ctx.clip();
    const scale = Math.max(screen.width / capture.width, screen.height / capture.height);
    const w = capture.width * scale;
    const h = capture.height * scale;
    const dy = h > screen.height ? screen.top : screen.top + (screen.height - h) / 2;
    ctx.drawImage(capture, screen.left + (screen.width - w) / 2, dy, w, h);
    ctx.restore();
  }
  if (bezel) ctx.drawImage(bezel, frame.left, frame.top, frame.width, frame.height);
  ctx.restore();
}

/**
 * Computes signed distance to a rounded rectangle `[0, 0, w, h]` with radius `r` (<= 0 inside).
 */
function roundedRectSdf(x: number, y: number, w: number, h: number, r: number): number {
  const halfW = w * 0.5;
  const halfH = h * 0.5;
  const qx = Math.abs(x - halfW) - (halfW - r);
  const qy = Math.abs(y - halfH) - (halfH - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/**
 * Prepares a cover-fitted source capture buffer at target un-warped reference dimensions,
 * step-down mipmapping when downscaling strongly so UI text remains crisp under 3D warp.
 */
function prepareCoverCapture(
  capture: Image,
  srcW: number,
  srcH: number,
): Uint8ClampedArray {
  let current: Image | Canvas = capture;
  // Progressive 2x halving while source exceeds 2.2x target size
  while (current.width > srcW * 2.2 && current.height > srcH * 2.2) {
    const nextW = Math.max(srcW, Math.round(current.width * 0.5));
    const nextH = Math.max(srcH, Math.round(current.height * 0.5));
    const step = createCanvas(nextW, nextH);
    const sCtx = step.getContext("2d");
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = "high";
    sCtx.drawImage(current, 0, 0, nextW, nextH);
    current = step;
  }

  const canvas = createCanvas(srcW, srcH);
  const cCtx = canvas.getContext("2d");
  cCtx.imageSmoothingEnabled = true;
  cCtx.imageSmoothingQuality = "high";
  const scale = Math.max(srcW / current.width, srcH / current.height);
  const drawW = current.width * scale;
  const drawH = current.height * scale;
  cCtx.drawImage(current, (srcW - drawW) / 2, (srcH - drawH) / 2, drawW, drawH);
  return cCtx.getImageData(0, 0, srcW, srcH).data;
}

/**
 * Warps a rectangular capture into a 3D perspective `screenQuad` via exact inverse
 * homography with bilinear texture filtering and anti-aliased 3D rounded corners.
 */
export function drawWarpedCapture(
  ctx: SKRSContext2D,
  capture: Image,
  screenQuad: Quad2D,
  ref: { width: number; height: number; radius: number },
) {
  const srcW = Math.max(1, Math.round(ref.width));
  const srcH = Math.max(1, Math.round(ref.height));
  const srcData = prepareCoverCapture(capture, srcW, srcH);

  const bounds = quadBounds(screenQuad);
  const minX = Math.floor(bounds.x);
  const minY = Math.floor(bounds.y);
  const dstW = Math.max(1, Math.ceil(bounds.x + bounds.width) - minX);
  const dstH = Math.max(1, Math.ceil(bounds.y + bounds.height) - minY);

  const localQuad: Quad2D = [
    [screenQuad[0][0] - minX, screenQuad[0][1] - minY],
    [screenQuad[1][0] - minX, screenQuad[1][1] - minY],
    [screenQuad[2][0] - minX, screenQuad[2][1] - minY],
    [screenQuad[3][0] - minX, screenQuad[3][1] - minY],
  ];
  const srcQuad: Quad2D = [
    [0, 0],
    [srcW, 0],
    [srcW, srcH],
    [0, srcH],
  ];
  const hInv = invert3x3(solveHomography(srcQuad, localQuad));
  const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = hInv as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];

  const dstCanvas = createCanvas(dstW, dstH);
  const dstCtx = dstCanvas.getContext("2d");
  const outImg = dstCtx.createImageData(dstW, dstH);
  const dstData = outImg.data;
  const maxSx = srcW - 1;
  const maxSy = srcH - 1;
  const radius = ref.radius;

  for (let dy = 0; dy < dstH; dy++) {
    const py = dy + 0.5;
    const rowW = m7 * py + m8;
    const rowX = m1 * py + m2;
    const rowY = m4 * py + m5;
    const dstRowOff = dy * dstW * 4;

    for (let dx = 0; dx < dstW; dx++) {
      const px = dx + 0.5;
      const w = m6 * px + rowW;
      if (Math.abs(w) < 1e-9) continue;
      const sx = (m0 * px + rowX) / w;
      const sy = (m3 * px + rowY) / w;
      if (sx < -1 || sy < -1 || sx > srcW + 1 || sy > srcH + 1) continue;

      const dist = roundedRectSdf(sx, sy, srcW, srcH, radius);
      if (dist > 0.75) continue;
      const coverage = dist < -0.75 ? 1 : (0.75 - dist) / 1.5;

      const cx = sx < 0 ? 0 : Math.min(sx, maxSx);
      const cy = sy < 0 ? 0 : Math.min(sy, maxSy);
      const x0 = Math.floor(cx);
      const y0 = Math.floor(cy);
      const x1 = x0 < maxSx ? x0 + 1 : x0;
      const y1 = y0 < maxSy ? y0 + 1 : y0;
      const fx = cx - x0;
      const fy = cy - y0;
      const fx1 = 1 - fx;
      const fy1 = 1 - fy;

      const w00 = fx1 * fy1;
      const w10 = fx * fy1;
      const w01 = fx1 * fy;
      const w11 = fx * fy;

      const i00 = (y0 * srcW + x0) * 4;
      const i10 = (y0 * srcW + x1) * 4;
      const i01 = (y1 * srcW + x0) * 4;
      const i11 = (y1 * srcW + x1) * 4;

      const outIdx = dstRowOff + dx * 4;
      dstData[outIdx] =
        srcData[i00]! * w00 + srcData[i10]! * w10 + srcData[i01]! * w01 + srcData[i11]! * w11;
      dstData[outIdx + 1] =
        srcData[i00 + 1]! * w00 +
        srcData[i10 + 1]! * w10 +
        srcData[i01 + 1]! * w01 +
        srcData[i11 + 1]! * w11;
      dstData[outIdx + 2] =
        srcData[i00 + 2]! * w00 +
        srcData[i10 + 2]! * w10 +
        srcData[i01 + 2]! * w01 +
        srcData[i11 + 2]! * w11;
      dstData[outIdx + 3] = Math.round(
        (srcData[i00 + 3]! * w00 +
          srcData[i10 + 3]! * w10 +
          srcData[i01 + 3]! * w01 +
          srcData[i11 + 3]! * w11) *
          coverage,
      );
    }
  }

  dstCtx.putImageData(outImg, 0, 0);
  ctx.drawImage(dstCanvas, minX, minY);
}

/** Badge pills in the composition's corners and image layers placed by tile fractions. */
async function drawDecorations(
  ctx: SKRSContext2D,
  cfg: LoadedConfig,
  decorations: Decoration[],
  _c: Composition,
  tile: { width: number; height: number },
  locale: string,
  sceneId: string,
  includeCjk = false,
) {
  for (const d of decorations) {
    if (d.kind === "badge") {
      const text = pick(d.text, locale, sceneId, "badge");
      const font = `${BADGE.weight} ${tile.width * BADGE.fontSize}px ${withGlyphFallback(cfg.theme.fontFamily, { includeCjk })}`;
      ctx.font = font;
      ctx.letterSpacing = "0px";
      const size = fontSize(font);
      const w = ctx.measureText(text).width + 2 * tile.width * BADGE.padX;
      const h = size * 1.2 + 2 * tile.width * BADGE.padY;
      const inset = Math.min(tile.width, tile.height) * BADGE.inset;
      const slice = d.slice ?? 0;
      const sliceOffset = slice * tile.width;
      const left = sliceOffset + (d.position.endsWith("left") ? inset : tile.width - inset - w);
      const top = d.position.startsWith("top") ? inset : tile.height - inset - h;
      ctx.fillStyle = d.background ?? "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.roundRect(left, top, w, h, h / 2);
      ctx.fill();
      ctx.fillStyle = d.color ?? cfg.theme.headlineColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, left + w / 2, top + h / 2);
    } else if (d.kind === "callout") {
      const text = pick(d.text, locale, sceneId, "callout");
      const label = d.icon ? `${d.icon} ${text}` : text;
      const font = `700 ${tile.width * 0.032}px ${withGlyphFallback(cfg.theme.fontFamily, { includeCjk })}`;
      ctx.save();
      ctx.font = font;
      ctx.letterSpacing = "0px";
      const size = fontSize(font) ?? tile.width * 0.032;
      const padX = tile.width * 0.034;
      const padY = tile.width * 0.018;
      const w = Math.min(tile.width * 0.86, ctx.measureText(label).width + 2 * padX);
      const h = size * 1.25 + 2 * padY;
      const sliceOffset = (d.slice ?? 0) * tile.width;
      const cx = sliceOffset + tile.width * d.x;
      const cy = tile.height * d.y;
      const left = Math.max(sliceOffset + 8, Math.min(sliceOffset + tile.width - w - 8, cx - w / 2));
      const top = Math.max(8, Math.min(tile.height - h - 8, cy - h / 2));
      const ptr = d.pointerDirection ?? "bottom";
      const ptrSize = tile.width * 0.016;
      const fill = d.background ?? "rgba(15, 23, 42, 0.92)";

      ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
      ctx.shadowBlur = tile.width * 0.03;
      ctx.shadowOffsetY = tile.width * 0.012;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(left, top, w, h, h * 0.36);
      ctx.fill();

      if (ptr !== "none") {
        ctx.beginPath();
        if (ptr === "bottom") {
          ctx.moveTo(cx - ptrSize, top + h - 1);
          ctx.lineTo(cx, top + h + ptrSize);
          ctx.lineTo(cx + ptrSize, top + h - 1);
        } else if (ptr === "top") {
          ctx.moveTo(cx - ptrSize, top + 1);
          ctx.lineTo(cx, top - ptrSize);
          ctx.lineTo(cx + ptrSize, top + 1);
        } else if (ptr === "left") {
          ctx.moveTo(left + 1, cy - ptrSize);
          ctx.lineTo(left - ptrSize, cy);
          ctx.lineTo(left + 1, cy + ptrSize);
        } else if (ptr === "right") {
          ctx.moveTo(left + w - 1, cy - ptrSize);
          ctx.lineTo(left + w + ptrSize, cy);
          ctx.lineTo(left + w - 1, cy + ptrSize);
        }
        ctx.closePath();
        ctx.fill();
      }

      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = Math.max(1, tile.width * 0.002);
      ctx.beginPath();
      ctx.roundRect(left, top, w, h, h * 0.36);
      ctx.stroke();

      ctx.fillStyle = d.color ?? "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, left + w / 2, top + h / 2);
      ctx.restore();
    } else {
      const image = await loadImage(resolve(cfg.root, d.src));
      const w = tile.width * d.width;
      const h = (w * image.height) / image.width;
      const left = tile.width * d.x;
      const top = tile.height * d.y;
      ctx.save();
      if (d.rotate) {
        ctx.translate(left + w / 2, top + h / 2);
        ctx.rotate((d.rotate * Math.PI) / 180);
        ctx.translate(-(left + w / 2), -(top + h / 2));
      }
      ctx.drawImage(image, left, top, w, h);
      ctx.restore();
    }
  }
}

const fontSize = (font: string) => Number(font.match(/(\d+(?:\.\d+)?)px/)?.[1]);

const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });

/**
 * Splits a paragraph at the points a line may break. Splitting on spaces
 * alone would leave CJK copy as one unbreakable run (those scripts use no
 * spaces), so segmentation finds the word boundaries instead. Whitespace and
 * punctuation glue to the preceding unit, so a line never starts with them.
 */
function breakableUnits(paragraph: string): string[] {
  const units: string[] = [];
  for (const s of segmenter.segment(paragraph)) {
    if (s.isWordLike || units.length === 0) units.push(s.segment);
    else units[units.length - 1] += s.segment;
  }
  return units;
}

/** Word-wraps text to `maxWidth`, honouring explicit newlines. */
export function wrapLines(
  ctx: SKRSContext2D,
  text: string,
  font: string,
  letterSpacing: number,
  maxWidth: number,
): string[] {
  ctx.font = font;
  ctx.letterSpacing = `${letterSpacing}px`;
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const unit of breakableUnits(paragraph.replace(/\s+/g, " ").trim())) {
      const next = line + unit;
      if (line && ctx.measureText(next.trimEnd()).width > maxWidth) {
        lines.push(line.trimEnd());
        line = unit;
      } else {
        line = next;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

/** Draws wrapped lines from `y` down. Returns the y below the last line. */
function drawLines(
  ctx: SKRSContext2D,
  o: {
    lines: string[];
    font: string;
    color: string;
    lineHeight: number;
    letterSpacing: number;
    x: number;
    y: number;
    align: "left" | "center" | "right";
    rtl?: boolean;
  },
): number {
  ctx.save();
  if (o.rtl && "direction" in ctx) {
    try {
      (ctx as any).direction = "rtl";
    } catch {
      // ignore if unsupported
    }
  }
  ctx.font = o.font;
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align;
  ctx.textBaseline = "top";
  ctx.letterSpacing = `${o.letterSpacing}px`;
  const size = fontSize(o.font);
  const step = size * o.lineHeight;
  let y = o.y;
  for (const line of o.lines) {
    // Centre the glyph box inside the line box, as CSS line-height does.
    ctx.fillText(line, o.x, y + (step - size) / 2);
    y += step;
  }
  ctx.restore();
  return y;
}

/** Whether a CSS background asks for no fill at all. */
function isTransparent(css: string): boolean {
  return css.trim().toLowerCase() === "transparent";
}

/**
 * Draws an ambient halo backlight behind the device frame.
 */
export function drawDeviceBacklight(
  ctx: SKRSContext2D,
  device: Composition["devices"][number],
  _tile: { width: number },
  backlight?: boolean | BacklightConfig,
) {
  if (!backlight) return;
  if (typeof backlight === "object" && backlight.enabled === false) return;

  const { frame } = device;
  const cx = frame.left + frame.width / 2;
  const cy = frame.top + frame.height * 0.45;
  const rx = frame.width * 0.85;
  const ry = frame.height * 0.65;

  const haloColor = (typeof backlight === "object" && backlight.color) || "rgba(56, 189, 248, 0.4)";
  const intensity =
    typeof backlight === "object" && backlight.intensity !== undefined ? backlight.intensity : 0.45;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  grad.addColorStop(0, withOpacity(haloColor, intensity));
  grad.addColorStop(0.5, withOpacity(haloColor, intensity * 0.4));
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Builds a solid silhouette canvas for a 3D angled device (filling the inner screen quad
 * and compositing the bezel silhouette on top so the cutout leaves no shadow hole).
 */
function create3dSilhouette(
  frameW: number,
  frameH: number,
  localQuad: Quad2D,
  bezel: Image | null | undefined,
  cornerFrac = 0.14,
): Canvas {
  const sil = createCanvas(frameW, frameH);
  const sCtx = sil.getContext("2d");

  const [tl, tr, br, bl] = localQuad;
  const lerp = (a: readonly [number, number], b: readonly [number, number], t: number) =>
    [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as const;

  const t = bezel ? 0 : Math.min(0.25, Math.max(0.04, cornerFrac));
  sCtx.fillStyle = "#000000";
  sCtx.beginPath();
  if (t > 0) {
    const tlStart = lerp(tl, bl, t);
    const tlEnd = lerp(tl, tr, t);
    const trStart = lerp(tr, tl, t);
    const trEnd = lerp(tr, br, t);
    const brStart = lerp(br, tr, t);
    const brEnd = lerp(br, bl, t);
    const blStart = lerp(bl, br, t);
    const blEnd = lerp(bl, tl, t);
    sCtx.moveTo(tlEnd[0], tlEnd[1]);
    sCtx.lineTo(trStart[0], trStart[1]);
    sCtx.quadraticCurveTo(tr[0], tr[1], trEnd[0], trEnd[1]);
    sCtx.lineTo(brStart[0], brStart[1]);
    sCtx.quadraticCurveTo(br[0], br[1], brEnd[0], brEnd[1]);
    sCtx.lineTo(blStart[0], blStart[1]);
    sCtx.quadraticCurveTo(bl[0], bl[1], blEnd[0], blEnd[1]);
    sCtx.lineTo(tlStart[0], tlStart[1]);
    sCtx.quadraticCurveTo(tl[0], tl[1], tlEnd[0], tlEnd[1]);
  } else {
    sCtx.moveTo(tl[0], tl[1]);
    sCtx.lineTo(tr[0], tr[1]);
    sCtx.lineTo(br[0], br[1]);
    sCtx.lineTo(bl[0], bl[1]);
  }
  sCtx.closePath();
  sCtx.fill();

  if (bezel) {
    const bezelMask = createCanvas(frameW, frameH);
    const bCtx = bezelMask.getContext("2d");
    bCtx.drawImage(bezel, 0, 0, frameW, frameH);
    bCtx.globalCompositeOperation = "source-in";
    bCtx.fillStyle = "#000000";
    bCtx.fillRect(0, 0, frameW, frameH);
    sCtx.drawImage(bezelMask, 0, 0);
  }
  return sil;
}

/**
 * Draws realistic drop shadows behind the device frame (sharp contact + soft ambient).
 */
export function drawDeviceShadow(
  ctx: SKRSContext2D,
  device: Composition["devices"][number],
  tile: { width: number },
  isBezel: boolean,
  bezel?: Image | null,
) {
  const { frame, screen } = device;

  if (device.screenQuad) {
    const fw = Math.max(1, Math.round(frame.width));
    const fh = Math.max(1, Math.round(frame.height));
    const localQuad: Quad2D = [
      [device.screenQuad[0][0] - frame.left, device.screenQuad[0][1] - frame.top],
      [device.screenQuad[1][0] - frame.left, device.screenQuad[1][1] - frame.top],
      [device.screenQuad[2][0] - frame.left, device.screenQuad[2][1] - frame.top],
      [device.screenQuad[3][0] - frame.left, device.screenQuad[3][1] - frame.top],
    ];
    const sil = create3dSilhouette(fw, fh, localQuad, isBezel ? bezel : null);
    const OFFSCREEN = 20000;
    const rad = ((device.rotate || 0) * Math.PI) / 180;
    const offDx = -OFFSCREEN * Math.cos(rad);
    const offDy = OFFSCREEN * Math.sin(rad);

    if (!isBezel) {
      ctx.save();
      ctx.shadowColor = SCREEN_SHADOW.color;
      ctx.shadowBlur = tile.width * SCREEN_SHADOW.blur;
      ctx.shadowOffsetX = OFFSCREEN;
      ctx.shadowOffsetY = tile.width * SCREEN_SHADOW.offsetY;
      ctx.drawImage(sil, frame.left + offDx, frame.top + offDy);
      ctx.restore();
      return;
    }

    // Contact shadow along angled silhouette
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = tile.width * 0.022;
    ctx.shadowOffsetX = OFFSCREEN;
    ctx.shadowOffsetY = tile.width * 0.016;
    ctx.drawImage(sil, frame.left + offDx, frame.top + offDy);
    ctx.restore();

    // Diffused ambient shadow along angled silhouette
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
    ctx.shadowBlur = tile.width * 0.085;
    ctx.shadowOffsetX = OFFSCREEN;
    ctx.shadowOffsetY = tile.width * 0.04;
    ctx.drawImage(sil, frame.left + offDx, frame.top + offDy);
    ctx.restore();
    return;
  }

  if (!isBezel) {
    ctx.save();
    ctx.shadowColor = SCREEN_SHADOW.color;
    ctx.shadowBlur = tile.width * SCREEN_SHADOW.blur;
    ctx.shadowOffsetY = tile.width * SCREEN_SHADOW.offsetY;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.roundRect(screen.left, screen.top, screen.width, screen.height, screen.radius);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Sharp contact shadow under phone bottom
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = tile.width * 0.022;
  ctx.shadowOffsetY = tile.width * 0.016;
  ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
  ctx.beginPath();
  ctx.roundRect(
    frame.left + 3,
    frame.top + 3,
    frame.width - 6,
    frame.height - 6,
    screen.radius * 1.12,
  );
  ctx.fill();
  ctx.restore();

  // Diffused ambient elevation blur around phone
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
  ctx.shadowBlur = tile.width * 0.085;
  ctx.shadowOffsetY = tile.width * 0.04;
  ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
  ctx.beginPath();
  ctx.roundRect(
    frame.left + 4,
    frame.top + 4,
    frame.width - 8,
    frame.height - 8,
    screen.radius * 1.12,
  );
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a solid or simple background fill onto the canvas.
 */
export function drawBaseBackground(
  ctx: SKRSContext2D,
  base: string,
  width: number,
  height: number,
) {
  ctx.save();
  if (base.startsWith("linear-gradient")) {
    ctx.fillStyle = paint(ctx, base, width, height);
  } else {
    ctx.fillStyle = base;
  }
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

/**
 * Renders an Aurora mesh glow with multi-point radial light sources.
 */
export function drawAuroraGlow(
  ctx: SKRSContext2D,
  glowPoints: GlowPoint[],
  width: number,
  height: number,
  panoramaOffset?: PanoramaSliceInfo,
) {
  const totalW = panoramaOffset ? panoramaOffset.totalWidth : width;
  for (const pt of glowPoints) {
    const cx = panoramaOffset
      ? panoramaOffset.totalWidth * pt.x - panoramaOffset.globalX
      : width * pt.x;
    const cy = height * pt.y;
    const radius = Math.max(totalW, height) * (pt.radius || 0.6);

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    const glowColor = withOpacity(pt.color, pt.opacity ?? 0.4);
    grad.addColorStop(0, glowColor);
    grad.addColorStop(0.5, withOpacity(pt.color, (pt.opacity ?? 0.4) * 0.4));
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

/**
 * Draws a subtle tech pattern overlay (micro dot grid, isometric dots, or fine blueprint grid lines).
 */
export function drawPatternOverlay(
  ctx: SKRSContext2D,
  pattern: PatternConfig,
  width: number,
  height: number,
  panoramaOffset?: PanoramaSliceInfo,
) {
  if (!pattern || pattern.type === "none" || pattern.opacity <= 0) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, pattern.opacity));
  const color = pattern.color || "#FFFFFF";
  const spacing =
    pattern.spacing && pattern.spacing > 1
      ? pattern.spacing
      : Math.round(width * (pattern.spacing || 0.035));
  const xOffset = panoramaOffset ? -(panoramaOffset.globalX % spacing) : 0;

  if (pattern.type === "dot-grid") {
    const dotRadius = Math.max(1.5, spacing * 0.04);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let x = xOffset; x <= width + spacing; x += spacing) {
      for (let y = 0; y <= height + spacing; y += spacing) {
        ctx.moveTo(x + dotRadius, y);
        ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  } else if (pattern.type === "isometric-dot") {
    const dotRadius = Math.max(1.5, spacing * 0.04);
    ctx.fillStyle = color;
    ctx.beginPath();
    let rowIndex = 0;
    for (let y = 0; y <= height + spacing; y += spacing * 0.866) {
      const stagger = rowIndex % 2 === 1 ? spacing * 0.5 : 0;
      for (let x = xOffset + stagger; x <= width + spacing; x += spacing) {
        ctx.moveTo(x + dotRadius, y);
        ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
      }
      rowIndex++;
    }
    ctx.fill();
  } else if (pattern.type === "blueprint") {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, spacing * 0.02);
    ctx.beginPath();
    for (let x = xOffset; x <= width + spacing; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height + spacing; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a custom background image with cover or contain scaling,
 * accounting for panorama offsets when present.
 */
export function drawCoverImage(
  ctx: SKRSContext2D,
  img: Image,
  width: number,
  height: number,
  fit: "cover" | "contain" = "cover",
  panoramaOffset?: PanoramaSliceInfo,
) {
  const targetW = panoramaOffset ? panoramaOffset.totalWidth : width;
  const targetH = height;
  const imgRatio = img.width / img.height;
  const targetRatio = targetW / targetH;

  let scaledW = targetW;
  let scaledH = targetH;
  let offX = 0;
  let offY = 0;

  if (fit === "cover") {
    if (imgRatio > targetRatio) {
      scaledH = targetH;
      scaledW = img.width * (targetH / img.height);
      offX = (targetW - scaledW) / 2;
    } else {
      scaledW = targetW;
      scaledH = img.height * (targetW / img.width);
      offY = (targetH - scaledH) / 2;
    }
  } else {
    // contain
    if (imgRatio > targetRatio) {
      scaledW = targetW;
      scaledH = img.height * (targetW / img.width);
      offY = (targetH - scaledH) / 2;
    } else {
      scaledH = targetH;
      scaledW = img.width * (targetH / img.height);
      offX = (targetW - scaledW) / 2;
    }
  }

  const finalX = panoramaOffset ? offX - panoramaOffset.globalX : offX;
  const finalY = offY;

  ctx.drawImage(img, finalX, finalY, scaledW, scaledH);
}

/**
 * Composites the full screenshot background: base fill/gradient, aurora glow,
 * pattern overlay, and panorama coordinate support.
 */
export function renderBackground(
  ctx: SKRSContext2D,
  background: string | StructuredBackground,
  width: number,
  height: number,
  options?: {
    pattern?: PatternConfig;
    panoramaOffset?: PanoramaSliceInfo;
    customImage?: Image;
  },
) {
  const bg = parseBackground(background);

  if (bg.type === "solid") {
    if (bg.color !== "transparent" && bg.color !== "") {
      ctx.save();
      ctx.fillStyle = bg.color;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  } else if (bg.type === "linear-gradient") {
    ctx.save();
    if (options?.panoramaOffset) {
      const rad = (bg.angle * Math.PI) / 180;
      const totalW = options.panoramaOffset.totalWidth;
      const length = Math.abs(totalW * Math.sin(rad)) + Math.abs(height * Math.cos(rad));
      const dx = (Math.sin(rad) * length) / 2;
      const dy = (-Math.cos(rad) * length) / 2;
      const globalCx = totalW / 2 - options.panoramaOffset.globalX;
      const globalCy = height / 2;
      const grad = ctx.createLinearGradient(
        globalCx - dx,
        globalCy - dy,
        globalCx + dx,
        globalCy + dy,
      );
      for (const s of bg.stops) {
        grad.addColorStop(s.at ?? 0, s.color);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = paint(ctx, backgroundToCss(bg), width, height);
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  } else if (bg.type === "aurora") {
    drawBaseBackground(ctx, bg.baseColor, width, height);
    drawAuroraGlow(ctx, bg.glowPoints, width, height, options?.panoramaOffset);
  } else if (bg.type === "tech-grid") {
    drawBaseBackground(ctx, bg.baseColor, width, height);
    if (bg.linearGradient) {
      ctx.save();
      ctx.fillStyle = paint(ctx, backgroundToCss(bg.linearGradient), width, height);
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    if (bg.glowPoints && bg.glowPoints.length > 0) {
      drawAuroraGlow(ctx, bg.glowPoints, width, height, options?.panoramaOffset);
    }
    drawPatternOverlay(ctx, bg.pattern, width, height, options?.panoramaOffset);
  } else if (bg.type === "custom-image") {
    ctx.save();
    if (options?.customImage) {
      drawCoverImage(ctx, options.customImage, width, height, bg.fit, options?.panoramaOffset);
      if (bg.overlayColor && bg.overlayColor !== "transparent") {
        ctx.fillStyle = bg.overlayColor;
        ctx.fillRect(0, 0, width, height);
      }
    } else {
      ctx.fillStyle = bg.overlayColor || "#000000";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  // Draw standalone pattern overlay if configured via options and not already drawn
  if (options?.pattern && bg.type !== "tech-grid") {
    drawPatternOverlay(ctx, options.pattern, width, height, options?.panoramaOffset);
  }
}

/**
 * A canvas fill for a CSS background: a plain color, or a `linear-gradient()`
 * with an optional angle / `to <side>` and color stops with optional
 * percentages. Anything else is handed to the canvas as-is.
 */
export function paint(
  ctx: SKRSContext2D,
  css: string,
  width: number,
  height: number,
): string | CanvasGradient {
  const m = css.trim().match(/^linear-gradient\((.*)\)$/s);
  if (!m) return css;
  const parts = splitTopLevel(m[1]!);

  let angle = 180;
  const first = parts[0]!.trim();
  const deg = first.match(/^(-?\d+(?:\.\d+)?)deg$/);
  if (deg) {
    angle = Number(deg[1]);
    parts.shift();
  } else if (first.startsWith("to ")) {
    const sides: Record<string, number> = { top: 0, right: 90, bottom: 180, left: 270 };
    const words = first.slice(3).split(/\s+/);
    const angles = words.map((w) => sides[w]).filter((a): a is number => a !== undefined);
    if (angles.length === 2 && angles.includes(0) && angles.includes(270)) angle = 315;
    else if (angles.length === 2) angle = (angles[0]! + angles[1]!) / 2;
    else if (angles.length === 1) angle = angles[0]!;
    parts.shift();
  }

  // CSS gradient line: through the centre, long enough that the corners meet
  // the first and last stop exactly.
  const rad = (angle * Math.PI) / 180;
  const length = Math.abs(width * Math.sin(rad)) + Math.abs(height * Math.cos(rad));
  const dx = (Math.sin(rad) * length) / 2;
  const dy = (-Math.cos(rad) * length) / 2;
  const gradient = ctx.createLinearGradient(
    width / 2 - dx,
    height / 2 - dy,
    width / 2 + dx,
    height / 2 + dy,
  );

  const stops = parts.map((p) => {
    const s = p.trim().match(/^(.*?)(?:\s+(-?\d+(?:\.\d+)?)%)?$/);
    return { color: s![1]!.trim(), at: s![2] !== undefined ? Number(s![2]) / 100 : undefined };
  });
  if (stops.length && stops[0]!.at === undefined) stops[0]!.at = 0;
  if (stops.length && stops[stops.length - 1]!.at === undefined) stops[stops.length - 1]!.at = 1;
  for (let i = 0; i < stops.length; i++) {
    if (stops[i]!.at !== undefined) continue;
    let j = i;
    while (stops[j]!.at === undefined) j++;
    const from = stops[i - 1]!.at!;
    const to = stops[j]!.at!;
    for (let k = i; k < j; k++) stops[k]!.at = from + ((to - from) * (k - i + 1)) / (j - i + 1);
  }
  let last = 0;
  for (const s of stops) {
    last = Math.min(1, Math.max(last, s.at!));
    gradient.addColorStop(last, s.color);
  }
  return gradient;
}

/** Splits on commas that are not inside parentheses (rgb(), hsl()). */
function splitTopLevel(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

/**
 * Normalizes file paths for FFmpeg concat demuxer (normalizes backslashes for Windows and escapes single quotes).
 */
export function formatFfmpegConcatList(filePaths: string[]): string {
  return filePaths
    .map((file) => `file '${file.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`)
    .join("\n");
}

/**
 * Joins the raw segment clips into one plain screen recording at the spec's
 * preview size. App Store previews must be the device screen and nothing
 * else, so no bezel, background or captions are added; only an audio track,
 * which Apple requires even when it is silent. The android video follows the
 * same shape, destined for the YouTube promo link the user posts themselves.
 */
export async function renderPreview(cfg: LoadedConfig, deviceKey: DeviceKey, locale: string) {
  const spec = DEVICES[deviceKey];
  const scene = cfg.scenes.find(isPreview);
  if (!scene) return null;
  if (!spec.preview) {
    console.log(`  ${deviceKey} has no preview pipeline`);
    return null;
  }
  const manifest = await readManifest(cfg, deviceKey);
  if (!manifest.preview)
    throw new Error("No preview clips in the capture manifest. Run: appassets capture");

  const clips = scene.segments.map((segment) => {
    const clip = manifest.preview!.clips.find((c) => c.segmentId === segment.id);
    if (!clip)
      throw new Error(`Segment "${segment.id}" is in the config but not in the capture manifest.`);
    return clip;
  });

  const seconds = clips.reduce((s, c) => s + c.durationSeconds, 0);
  // The 15-30s window is Apple's upload rule; a YouTube video has no bounds.
  if (
    (spec.platform === "ios" || spec.platform === "ipad") &&
    (seconds < PREVIEW.minSeconds || seconds > PREVIEW.maxSeconds)
  ) {
    throw new Error(
      `Preview is ${seconds.toFixed(1)}s; Apple requires ${PREVIEW.minSeconds}-${PREVIEW.maxSeconds}s. ` +
        `Adjust the segment flows or their holdSeconds and re-capture.`,
    );
  }

  if (spec.label !== deviceKey)
    await rm(join(cfg.outDir, "previews", spec.label), { recursive: true, force: true });
  const outDir = join(cfg.outDir, "previews", deviceKey, locale);
  await mkdir(outDir, { recursive: true });
  const list = join(outDir, `.${scene.id}.clips.txt`);
  await writeFile(list, formatFfmpegConcatList(clips.map((c) => c.file)));
  const final = join(outDir, `${scene.id}.mp4`);

  const { width, height } = spec.preview;
  const audio = scene.audio
    ? ["-i", resolve(cfg.root, scene.audio), "-filter:a", "volume=0.35"]
    : ["-f", "lavfi", "-i", `anullsrc=r=${PREVIEW.audioSampleRate}:cl=stereo`];

  console.log(`  render preview (${seconds.toFixed(1)}s)`);
  await execOrThrow("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    list,
    ...audio,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    // Cover the upload size and crop the sliver the aspect ratios disagree on.
    "-vf",
    `scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${width}:${height},fps=${PREVIEW.fps},format=yuv420p`,
    "-c:v",
    "libx264",
    "-profile:v",
    "high",
    "-b:v",
    PREVIEW.videoBitrate,
    "-c:a",
    "aac",
    "-b:a",
    PREVIEW.audioBitrate,
    "-ar",
    String(PREVIEW.audioSampleRate),
    "-shortest",
    "-movflags",
    "+faststart",
    final,
  ]);
  await rm(list, { force: true });

  return final;
}

/**
 * Resolves localized copy with smart fallback:
 * 1. Exact locale (e.g. "hi-IN")
 * 2. Language-only code (e.g. "hi")
 * 3. Base/default locale ("en-US" or "en")
 * 4. First available translation in the map
 */
export function pick(
  map: Record<string, string>,
  locale: string,
  sceneId: string,
  field: string,
): string {
  if (!map) {
    throw new Error(`Scene "${sceneId}" has no ${field} mapping.`);
  }
  // 1. Exact locale match
  if (map[locale] !== undefined) {
    return map[locale];
  }
  // 2. Language-only prefix match (e.g. "hi" for "hi-IN")
  const lang = locale.split("-")[0];
  if (lang && map[lang] !== undefined) {
    return map[lang];
  }
  // 3. Fallback to default en-US or en
  if (map["en-US"] !== undefined) {
    return map["en-US"];
  }
  if (map.en !== undefined) {
    return map.en;
  }
  // 4. Fallback to first available translation
  const values = Object.values(map);
  if (values.length > 0 && values[0] !== undefined) {
    return values[0];
  }
  throw new Error(`Scene "${sceneId}" has no ${field} for locale "${locale}".`);
}

/** Compares finished assets against the Apple spec table and prints a report. */
export async function verify(
  cfg: LoadedConfig,
  deviceKey: DeviceKey,
  locale: string,
): Promise<boolean> {
  const spec = DEVICES[deviceKey];
  let ok = true;

  const shotDir = join(cfg.outDir, "screenshots", deviceKey, locale);
  for (const file of await filesWithExt(shotDir, ".png")) {
    const { width, height, hasAlpha: alpha } = await pngInfo(file);
    // A transparent theme background keeps its alpha on purpose.
    const alphaOk = !alpha || isTransparent(cfg.theme.background);
    const good = width === spec.screenshot.width && height === spec.screenshot.height && alphaOk;
    ok &&= good;
    console.log(
      `  ${good ? "ok  " : "FAIL"} ${basename(file)}  ${width}x${height}` +
        `${alpha ? (alphaOk ? "  transparent (not for upload)" : "  alpha channel present") : ""}` +
        `${good ? "" : `  expected ${spec.screenshot.width}x${spec.screenshot.height}, no alpha`}`,
    );
  }

  // A null preview spec means no video pipeline; screenshots are the whole story.
  const previewSpec = spec.preview;
  if (!previewSpec) return ok;

  const previewDir = join(cfg.outDir, "previews", deviceKey, locale);
  for (const file of await filesWithExt(previewDir, ".mp4")) {
    const r = await execOrThrow("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "stream=codec_type,codec_name,width,height,avg_frame_rate,sample_rate,channels:format=duration",
      "-of",
      "json",
      file,
    ]);
    const probe = JSON.parse(r.stdout);
    const video = probe.streams.find((s: any) => s.codec_type === "video");
    const audio = probe.streams.find((s: any) => s.codec_type === "audio");
    const duration = Number(probe.format.duration);
    const fps = evalRatio(video?.avg_frame_rate ?? "0/1");
    const bytes = (await stat(file)).size;

    // Duration and file-size bounds are Apple upload rules; the android video
    // goes to YouTube, so only the pipeline's own output is checked there.
    const appleBounds = spec.platform === "ios" || spec.platform === "ipad";
    const checks: Array<[string, boolean, string]> = [
      [
        "size",
        video?.width === previewSpec.width && video?.height === previewSpec.height,
        `${video?.width}x${video?.height} (need ${previewSpec.width}x${previewSpec.height})`,
      ],
      ["codec", video?.codec_name === "h264", String(video?.codec_name)],
      ["fps", fps <= PREVIEW.fps + 0.01, fps.toFixed(2)],
      [
        "duration",
        !appleBounds || (duration >= PREVIEW.minSeconds && duration <= PREVIEW.maxSeconds),
        `${duration.toFixed(1)}s`,
      ],
      [
        "audio",
        Boolean(audio) && audio.codec_name === "aac",
        audio ? `${audio.codec_name} ${audio.sample_rate}Hz` : "none",
      ],
      [
        "filesize",
        !appleBounds || bytes <= PREVIEW.maxBytes,
        `${(bytes / 1024 / 1024).toFixed(1)} MB`,
      ],
    ];
    for (const [name, good, detail] of checks) {
      ok &&= good;
      console.log(`  ${good ? "ok  " : "FAIL"} ${basename(file)}  ${name}: ${detail}`);
    }
  }

  return ok;
}

/** Absolute paths of the files in `dir` with the extension, sorted; empty when the dir is missing. */
async function filesWithExt(dir: string, ext: string): Promise<string[]> {
  const names = await readdir(dir).catch(() => [] as string[]);
  return names
    .filter((n) => n.endsWith(ext))
    .sort()
    .map((n) => join(dir, n));
}

const evalRatio = (r: string) => {
  const [n, d] = r.split("/").map(Number);
  return d ? n / d : 0;
};
