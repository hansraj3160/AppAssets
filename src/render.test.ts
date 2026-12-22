import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import {
  drawAuroraGlow,
  drawCoverImage,
  drawDeviceBacklight,
  drawDeviceShadow,
  drawPatternOverlay,
  formatFfmpegConcatList,
  paint,
  pick,
  renderBackground,
  renderScreenshots,
} from "./render.ts";

describe("formatFfmpegConcatList", () => {
  test("formats standard POSIX paths for FFmpeg concat", () => {
    const paths = ["/out/previews/raw/intro.mp4", "/out/previews/raw/feature.mp4"];
    expect(formatFfmpegConcatList(paths)).toBe(
      "file '/out/previews/raw/intro.mp4'\nfile '/out/previews/raw/feature.mp4'",
    );
  });

  test("normalizes Windows backslashes to forward slashes", () => {
    const windowsPaths = [
      "C:\\Users\\admin\\app\\.appassets\\raw\\iphone-6.9\\01-intro.mp4",
      "D:\\data\\app\\clips\\02-feed.mp4",
    ];
    expect(formatFfmpegConcatList(windowsPaths)).toBe(
      "file 'C:/Users/admin/app/.appassets/raw/iphone-6.9/01-intro.mp4'\nfile 'D:/data/app/clips/02-feed.mp4'",
    );
  });

  test("escapes single quotes correctly alongside Windows backslash normalization", () => {
    const paths = ["C:\\Users\\admin\\app\\let's go\\intro.mp4"];
    expect(formatFfmpegConcatList(paths)).toBe("file 'C:/Users/admin/app/let'\\''s go/intro.mp4'");
  });

  test("handles empty list", () => {
    expect(formatFfmpegConcatList([])).toBe("");
  });
});

describe("pick localized copy helper", () => {
  test("returns exact locale match when present", () => {
    const map = { "en-US": "Hello", "hi-IN": "नमस्ते" };
    expect(pick(map, "hi-IN", "scene1", "headline")).toBe("नमस्ते");
    expect(pick(map, "en-US", "scene1", "headline")).toBe("Hello");
  });

  test("falls back to language-only prefix if specific region not present", () => {
    const map = { "en-US": "Hello", hi: "नमस्ते" };
    expect(pick(map, "hi-IN", "scene1", "headline")).toBe("नमस्ते");
  });

  test("falls back to en-US when requested locale is completely missing", () => {
    const map = { "en-US": "Default English headline" };
    expect(pick(map, "hi-IN", "scene1", "headline")).toBe("Default English headline");
    expect(pick(map, "ar-SA", "scene1", "headline")).toBe("Default English headline");
  });

  test("falls back to first available locale if en-US not present", () => {
    const map = { "es-ES": "Hola" };
    expect(pick(map, "hi-IN", "scene1", "headline")).toBe("Hola");
  });

  test("throws descriptive error when map is completely empty", () => {
    expect(() => pick({}, "hi-IN", "screenshot_1", "headline")).toThrow(
      'Scene "screenshot_1" has no headline for locale "hi-IN".',
    );
  });
});

describe("paint legacy background regression tests", () => {
  test("preserves solid hex colors as-is without modification", () => {
    const canvas = createCanvas(100, 100);
    const ctx = canvas.getContext("2d");
    expect(paint(ctx, "#FFFFFF", 100, 100)).toBe("#FFFFFF");
    expect(paint(ctx, "#1E3A8A", 100, 100)).toBe("#1E3A8A");
    expect(paint(ctx, "#000000", 100, 100)).toBe("#000000");
  });

  test("creates CanvasGradient for degree-based linear gradients", () => {
    const canvas = createCanvas(200, 400);
    const ctx = canvas.getContext("2d");
    const result = paint(
      ctx,
      "linear-gradient(160deg, #E8F1FF 0%, #F7FAFF 55%, #FFFFFF 100%)",
      200,
      400,
    );
    expect(typeof result).toBe("object");
    expect(result).not.toBeNull();

    // Verify it can be applied to fillStyle and drawn without throwing
    ctx.fillStyle = result;
    ctx.fillRect(0, 0, 200, 400);
    const pixel = ctx.getImageData(100, 200, 1, 1).data;
    // Opaque alpha
    expect(pixel[3]).toBe(255);
  });

  test("creates CanvasGradient for direction-based linear gradients (to right, to bottom)", () => {
    const canvas = createCanvas(100, 100);
    const ctx = canvas.getContext("2d");
    const result = paint(ctx, "linear-gradient(to right, #000000 0%, #FFFFFF 100%)", 100, 100);
    expect(typeof result).toBe("object");
    expect(result).not.toBeNull();

    ctx.fillStyle = result;
    ctx.fillRect(0, 0, 100, 100);
    const leftPixel = ctx.getImageData(5, 50, 1, 1).data;
    const rightPixel = ctx.getImageData(95, 50, 1, 1).data;
    // Left should be dark, right should be light
    expect(leftPixel[0]).toBeLessThan(rightPixel[0]);
  });
});

describe("modern background rendering system", () => {
  test("drawAuroraGlow renders multi-point radial spotlights", () => {
    const canvas = createCanvas(300, 600);
    const ctx = canvas.getContext("2d");
    // Start with black base
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 300, 600);

    const glowPoints = [
      { x: 0.3, y: 0.3, color: "#22D3EE", radius: 0.5, opacity: 0.5 },
      { x: 0.7, y: 0.7, color: "#8B5CF6", radius: 0.5, opacity: 0.5 },
    ];
    drawAuroraGlow(ctx, glowPoints, 300, 600);

    // Center of first glow (around 90, 180) should have cyan
    const pixel = ctx.getImageData(90, 180, 1, 1).data;
    expect(pixel[2]).toBeGreaterThan(0); // Blue component in cyan
    expect(pixel[3]).toBe(255); // Opaque composite
  });

  test("drawPatternOverlay renders dot-grid, isometric-dot, and blueprint without error", () => {
    const canvas = createCanvas(200, 200);
    const ctx = canvas.getContext("2d");

    // dot-grid
    expect(() =>
      drawPatternOverlay(
        ctx,
        { type: "dot-grid", opacity: 0.05, spacing: 20, color: "#FFFFFF" },
        200,
        200,
      ),
    ).not.toThrow();

    // isometric-dot
    expect(() =>
      drawPatternOverlay(
        ctx,
        { type: "isometric-dot", opacity: 0.05, spacing: 20, color: "#FFFFFF" },
        200,
        200,
      ),
    ).not.toThrow();

    // blueprint
    expect(() =>
      drawPatternOverlay(
        ctx,
        { type: "blueprint", opacity: 0.05, spacing: 20, color: "#FFFFFF" },
        200,
        200,
      ),
    ).not.toThrow();
  });

  test("drawDeviceBacklight and drawDeviceShadow render behind device without leaking transforms", () => {
    const canvas = createCanvas(400, 800);
    const ctx = canvas.getContext("2d");
    const device: any = {
      frame: { left: 50, top: 100, width: 300, height: 600 },
      screen: { left: 60, top: 110, width: 280, height: 580, radius: 40 },
      rotate: 5,
    };

    expect(() =>
      drawDeviceBacklight(ctx, device, { width: 400 }, { enabled: true, color: "#38BDF8" }),
    ).not.toThrow();
    expect(() => drawDeviceShadow(ctx, device, { width: 400 }, true)).not.toThrow();
    expect(() => drawDeviceShadow(ctx, device, { width: 400 }, false)).not.toThrow();

    // Ensure context transform wasn't leaked
    const transform = ctx.getTransform();
    expect(transform.a).toBe(1);
    expect(transform.d).toBe(1);
    expect(transform.e).toBe(0);
    expect(transform.f).toBe(0);
  });

  test("renderBackground composites structured aurora and tech-grid backgrounds", () => {
    const canvas = createCanvas(300, 600);
    const ctx = canvas.getContext("2d");

    // Structured Aurora
    expect(() =>
      renderBackground(
        ctx,
        {
          type: "aurora",
          baseColor: "#090A0F",
          glowPoints: [{ x: 0.5, y: 0.5, color: "#22D3EE", radius: 0.6 }],
        },
        300,
        600,
      ),
    ).not.toThrow();

    // Structured Tech Grid
    expect(() =>
      renderBackground(
        ctx,
        {
          type: "tech-grid",
          baseColor: "#0A192F",
          pattern: { type: "dot-grid", opacity: 0.05, spacing: 24 },
        },
        300,
        600,
      ),
    ).not.toThrow();
  });

  test("renderBackground handles panorama slice coordinate offsets", () => {
    const canvas1 = createCanvas(200, 400);
    const ctx1 = canvas1.getContext("2d");
    const canvas2 = createCanvas(200, 400);
    const ctx2 = canvas2.getContext("2d");

    const linearBg = {
      type: "linear-gradient" as const,
      angle: 90, // horizontal gradient from left to right
      stops: [
        { color: "#000000", at: 0 },
        { color: "#FFFFFF", at: 1 },
      ],
    };

    const slice1 = {
      sliceIndex: 0,
      totalSlices: 2,
      globalX: 0,
      totalWidth: 400,
      sliceWidth: 200,
      sliceHeight: 400,
    };

    const slice2 = {
      sliceIndex: 1,
      totalSlices: 2,
      globalX: 200,
      totalWidth: 400,
      sliceWidth: 200,
      sliceHeight: 400,
    };

    renderBackground(ctx1, linearBg, 200, 400, { panoramaOffset: slice1 });
    renderBackground(ctx2, linearBg, 200, 400, { panoramaOffset: slice2 });

    // The right edge of slice 1 (at x=199) and left edge of slice 2 (at x=0) should have nearly identical color
    const rightEdgeSlice1 = ctx1.getImageData(195, 200, 1, 1).data[0];
    const leftEdgeSlice2 = ctx2.getImageData(5, 200, 1, 1).data[0];
    expect(Math.abs(rightEdgeSlice1 - leftEdgeSlice2)).toBeLessThan(20);
  });

  test("drawCoverImage scales image to cover canvas", async () => {
    const imgCanvas = createCanvas(100, 200);
    const imgCtx = imgCanvas.getContext("2d");
    imgCtx.fillStyle = "#00FF00";
    imgCtx.fillRect(0, 0, 100, 200);
    const img = await loadImage(imgCanvas.toDataURL());

    const canvas = createCanvas(300, 300);
    const ctx = canvas.getContext("2d");
    drawCoverImage(ctx, img, 300, 300, "cover");

    const p = ctx.getImageData(150, 150, 1, 1).data;
    expect(p[1]).toBe(255);
  });

  test("renderBackground renders custom image with drawCoverImage", async () => {
    const imgCanvas = createCanvas(200, 100);
    const imgCtx = imgCanvas.getContext("2d");
    imgCtx.fillStyle = "#FF5500";
    imgCtx.fillRect(0, 0, 200, 100);
    const dataUrl = imgCanvas.toDataURL();
    const loadedImg = await loadImage(dataUrl);

    const canvas = createCanvas(300, 600);
    const ctx = canvas.getContext("2d");
    renderBackground(ctx, { type: "custom-image", src: dataUrl, fit: "cover" }, 300, 600, {
      customImage: loadedImg,
    });

    const pixel = ctx.getImageData(150, 300, 1, 1).data;
    expect(pixel[0]).toBe(255);
    expect(pixel[1]).toBe(85);
    expect(pixel[2]).toBe(0);
    expect(pixel[3]).toBe(255);
  });

  test("renderScreenshots composites 3D titanium frame with warped screen and masked Dynamic Island", async () => {
    const root = await mkdtemp(join(tmpdir(), "appassets-3d-render-"));
    const outDir = join(root, "out");
    try {
      const rawDir = join(outDir, "raw", "iphone-6.9");
      await mkdir(rawDir, { recursive: true });
      const shotPath = join(rawDir, "01-home.png");
      const capCanvas = createCanvas(600, 1300);
      const capCtx = capCanvas.getContext("2d");
      capCtx.fillStyle = "#00FF66";
      capCtx.fillRect(0, 0, 600, 1300);
      await writeFile(shotPath, capCanvas.toBuffer("image/png"));
      await writeFile(
        join(rawDir, "manifest.json"),
        JSON.stringify({
          device: "iphone-6.9",
          screenshots: [{ sceneId: "home", file: shotPath }],
          preview: null,
        }),
      );

      const cfg: any = {
        root,
        outDir,
        configPath: join(root, "appassets.config.ts"),
        flowsDir: join(root, "flows"),
        appRoot: root,
        appPath: root,
        bundleId: "com.test.app",
        appearance: "light",
        devices: ["iphone-6.9"],
        locales: ["en-US"],
        frame: { variant: "17-pro-3d-titanium" },
        store: {
          name: "Test",
          subtitle: { "en-US": "Sub" },
          developer: "Dev",
          category: "Finance",
          rating: 5,
          ratingCount: "1K",
          ageRating: "4+",
          price: "Free",
          description: { "en-US": "Desc" },
        },
        theme: {
          background: "#0B1220",
          headlineColor: "#FFFFFF",
          subheadColor: "#94A3B8",
          fontFamily: "system",
          copyHeightRatio: 0.24,
          deviceWidthRatio: 0.78,
          layout: "classic",
          screenOnly: false,
        },
        scenes: [
          {
            kind: "screenshot",
            id: "home",
            flow: "home",
            headline: { "en-US": "3D Preview" },
          },
        ],
      };

      const files = await renderScreenshots(cfg, "iphone-6.9", "en-US");
      expect(files).toHaveLength(1);

      const rendered = await loadImage(files[0]!);
      expect(rendered.width).toBe(1320);
      expect(rendered.height).toBe(2868);

      const checkCanvas = createCanvas(rendered.width, rendered.height);
      const checkCtx = checkCanvas.getContext("2d");
      checkCtx.drawImage(rendered, 0, 0);
      const data = checkCtx.getImageData(0, 0, rendered.width, rendered.height).data;

      // Center of tilted screen should contain bright green warped capture pixels
      const cx = Math.round(rendered.width * 0.5);
      const cy = Math.round(rendered.height * 0.56);
      const midIdx = (cy * rendered.width + cx) * 4;
      expect(data[midIdx + 1]).toBeGreaterThan(220);

      // Far top-left of tile (background) should remain dark slate, zero leak
      const bgIdx = (20 * rendered.width + 20) * 4;
      expect(data[bgIdx]).toBeLessThan(30);
      expect(data[bgIdx + 1]).toBeLessThan(40);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test("renderScreenshots mixes 2D and 3D frames across scenes in the same export", async () => {
    const root = await mkdtemp(join(tmpdir(), "appassets-mixed-2d3d-"));
    const outDir = join(root, "out");
    try {
      const rawDir = join(outDir, "raw", "iphone-6.9");
      await mkdir(rawDir, { recursive: true });
      const shot1 = join(rawDir, "01-home.png");
      const shot2 = join(rawDir, "02-detail.png");
      const mkShot = async (path: string, color: string) => {
        const c = createCanvas(600, 1300);
        const ctx = c.getContext("2d");
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 600, 1300);
        await writeFile(path, c.toBuffer("image/png"));
      };
      await mkShot(shot1, "#00FF66");
      await mkShot(shot2, "#FF0066");
      await writeFile(
        join(rawDir, "manifest.json"),
        JSON.stringify({
          device: "iphone-6.9",
          screenshots: [
            { sceneId: "home", file: shot1 },
            { sceneId: "detail", file: shot2 },
          ],
          preview: null,
        }),
      );

      const cfg: any = {
        root,
        outDir,
        configPath: join(root, "appassets.config.ts"),
        flowsDir: join(root, "flows"),
        appRoot: root,
        appPath: root,
        bundleId: "com.test.app",
        appearance: "light",
        devices: ["iphone-6.9"],
        locales: ["en-US"],
        frame: { variant: "17-pro-silver" }, // 2D default
        store: {
          name: "MixTest",
          subtitle: { "en-US": "Sub" },
          developer: "Dev",
          category: "Finance",
          rating: 5,
          ratingCount: "1K",
          ageRating: "4+",
          price: "Free",
          description: { "en-US": "Desc" },
        },
        theme: {
          background: "#0B1220",
          headlineColor: "#FFFFFF",
          subheadColor: "#94A3B8",
          fontFamily: "system",
          copyHeightRatio: 0.24,
          deviceWidthRatio: 0.78,
          layout: "classic",
          screenOnly: false,
        },
        scenes: [
          { kind: "screenshot", id: "home", flow: "home", headline: { "en-US": "2D Slide" } },
          {
            kind: "screenshot",
            id: "detail",
            flow: "detail",
            frame: "17-pro-3d-titanium",
            headline: { "en-US": "3D Slide" },
          },
        ],
      };

      const files = await renderScreenshots(cfg, "iphone-6.9", "en-US");
      expect(files).toHaveLength(2);
      const img1 = await loadImage(files[0]!);
      const img2 = await loadImage(files[1]!);
      expect(img1.width).toBe(1320);
      expect(img2.width).toBe(1320);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test("renders scaled and rotated 2D and 3D mockups per scene", async () => {
    const { mkdtemp, mkdir, rm, writeFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const { tmpdir } = await import("node:os");
    const { createCanvas, loadImage } = await import("@napi-rs/canvas");
    const { renderScreenshots } = await import("./render.ts");

    const root = await mkdtemp(join(tmpdir(), "appassets-transform-render-"));
    const outDir = join(root, "out");
    const rawDir = join(outDir, "raw", "iphone-6.9");
    await mkdir(rawDir, { recursive: true });

    try {
      const cap = createCanvas(400, 860);
      const ctx = cap.getContext("2d");
      ctx.fillStyle = "#10B981";
      ctx.fillRect(0, 0, 400, 860);
      const shot1 = join(rawDir, "home.png");
      await writeFile(shot1, cap.toBuffer("image/png"));

      await writeFile(
        join(rawDir, "manifest.json"),
        JSON.stringify({
          device: "iphone-6.9",
          screenshots: [{ sceneId: "home", file: shot1 }],
          preview: null,
        }),
      );

      const cfg: any = {
        root,
        outDir,
        configPath: join(root, "appassets.config.ts"),
        flowsDir: join(root, "flows"),
        appRoot: root,
        appPath: root,
        bundleId: "com.test.app",
        appearance: "light",
        devices: ["iphone-6.9"],
        locales: ["en-US"],
        frame: { variant: "17-pro-3d-titanium" },
        store: {
          name: "TransformTest",
          subtitle: { "en-US": "Sub" },
          developer: "Dev",
          category: "Finance",
          rating: 5,
          ratingCount: "1K",
          ageRating: "4+",
          price: "Free",
          description: { "en-US": "Desc" },
        },
        theme: {
          background: "#FFFFFF",
          headlineColor: "#111827",
          subheadColor: "#4B5563",
          fontFamily: "system",
          copyHeightRatio: 0.24,
          deviceWidthRatio: 0.78,
          layout: "classic",
          screenOnly: false,
          deviceScale: 0.85,
          deviceRotate: 12,
        },
        scenes: [
          {
            kind: "screenshot",
            id: "home",
            flow: "home",
            transform: { scale: 0.8, rotate: 12, offsetX: 0.08, offsetY: -0.05 },
            headline: { "en-US": "Rotated 3D" },
            decorations: [
              {
                kind: "callout",
                text: { "en-US": "Instant Sync" },
                icon: "✨",
                x: 0.5,
                y: 0.35,
                pointerDirection: "bottom",
              },
            ],
          },
        ],
      };

      const files = await renderScreenshots(cfg, "iphone-6.9", "en-US");
      expect(files).toHaveLength(1);
      const img = await loadImage(files[0]!);
      expect(img.width).toBe(1320);
      expect(img.height).toBe(2868);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test("renders 3D perspective frames on Android (pixel-10-pro-3d) and iPad (ipad-13-3d)", async () => {
    const { mkdtemp, mkdir, rm, writeFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const { tmpdir } = await import("node:os");
    const { createCanvas, loadImage } = await import("@napi-rs/canvas");
    const { renderScreenshots } = await import("./render.ts");

    const root = await mkdtemp(join(tmpdir(), "appassets-android-ipad-3d-"));
    const outDir = join(root, "out");
    await mkdir(join(outDir, "raw", "pixel-10-pro"), { recursive: true });
    await mkdir(join(outDir, "raw", "ipad-13"), { recursive: true });

    try {
      const mkShot = async (path: string, w: number, h: number) => {
        const c = createCanvas(w, h);
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#2563EB";
        ctx.fillRect(0, 0, w, h);
        await writeFile(path, c.toBuffer("image/png"));
      };

      const androidShot = join(outDir, "raw", "pixel-10-pro", "home.png");
      await mkShot(androidShot, 600, 1340);
      await writeFile(
        join(outDir, "raw", "pixel-10-pro", "manifest.json"),
        JSON.stringify({
          device: "pixel-10-pro",
          screenshots: [{ sceneId: "home", file: androidShot }],
          preview: null,
        }),
      );

      const ipadShot = join(outDir, "raw", "ipad-13", "home.png");
      await mkShot(ipadShot, 1032, 1376);
      await writeFile(
        join(outDir, "raw", "ipad-13", "manifest.json"),
        JSON.stringify({
          device: "ipad-13",
          screenshots: [{ sceneId: "home", file: ipadShot }],
          preview: null,
        }),
      );

      const cfg: any = {
        root,
        outDir,
        configPath: join(root, "appassets.config.ts"),
        flowsDir: join(root, "flows"),
        appRoot: root,
        appPath: root,
        bundleId: "com.test.app",
        appearance: "light",
        devices: ["pixel-10-pro", "ipad-13"],
        locales: ["en-US"],
        frame: { variant: "17-pro-silver" },
        store: {
          name: "CrossPlatform3D",
          subtitle: { "en-US": "Sub" },
          developer: "Dev",
          category: "Finance",
          rating: 5,
          ratingCount: "1K",
          ageRating: "4+",
          price: "Free",
          description: { "en-US": "Desc" },
        },
        theme: {
          background: "#0F172A",
          headlineColor: "#FFFFFF",
          subheadColor: "#94A3B8",
          fontFamily: "system",
          copyHeightRatio: 0.24,
          deviceWidthRatio: 0.78,
          layout: "classic",
          screenOnly: false,
        },
        scenes: [
          {
            kind: "screenshot",
            id: "home",
            flow: "home",
            headline: { "en-US": "Cross-Platform 3D" },
          },
        ],
      };

      const { applyDesign } = await import("./config.ts");
      applyDesign(cfg, { sceneFrames: { home: "pixel-10-pro-3d" } });
      const androidFiles = await renderScreenshots(cfg, "pixel-10-pro", "en-US");
      expect(androidFiles).toHaveLength(1);
      const aImg = await loadImage(androidFiles[0]!);
      expect(aImg.width).toBe(1080);
      expect(aImg.height).toBe(1920);

      applyDesign(cfg, { sceneFrames: { home: "ipad-13-3d" } });
      const ipadFiles = await renderScreenshots(cfg, "ipad-13", "en-US");
      expect(ipadFiles).toHaveLength(1);
      const iImg = await loadImage(ipadFiles[0]!);
      expect(iImg.width).toBe(2064);
      expect(iImg.height).toBe(2752);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
