import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  ANDROID_FRAME,
  ANDROID_FRAME_VARIANTS,
  FRAME,
  frameGeometryForVariant,
  IPAD_FRAME,
  IPAD_FRAME_VARIANTS,
} from "./frame.ts";
import {
  type FrameGeometry,
  isLayoutKey,
  isTemplateKey,
  LAYOUT_KEYS,
  type LayoutKey,
  needsSecondCapture,
  resolveScenes,
  TEMPLATE_KEYS,
} from "./layouts.ts";
import {
  type BacklightConfig,
  type Decoration,
  isRtlLocale,
  type Locale,
  type PatternType,
  type SceneCallout,
  type SceneTransform,
  type TemplateChoice,
  type Theme,
} from "./manifest-schema.ts";
import { DEVICES, type DeviceKey } from "./specs.ts";

export { type Decoration, isRtlLocale, type Locale, type SceneTransform, type Theme };

/** Bezel art bundled in AppAssets' own assets/, one PNG per variant. */
export const FRAME_VARIANTS = [
  "17-pro-silver",
  "17-pro-blue",
  "17-pro-orange",
  "17-pro-3d-titanium",
  "17-pro-3d-titanium-left",
] as const;
export type FrameVariant = (typeof FRAME_VARIANTS)[number];

/** All bundled frame slugs across iOS, Android, and iPadOS (for per-scene overrides). */
export const ALL_FRAME_VARIANTS = [
  ...FRAME_VARIANTS,
  ...ANDROID_FRAME_VARIANTS,
  ...IPAD_FRAME_VARIANTS,
] as const;
export type AnyFrameVariant = (typeof ALL_FRAME_VARIANTS)[number];

/** One still screenshot: a flow that navigates somewhere, plus the marketing copy around it. */
export type ScreenshotScene = {
  kind: "screenshot";
  id: string;
  /** Flow in the app's `.argent/flows`: a name ("home") or a path under it ("appassets/home.yaml"). Its final step captures the screenshot. */
  flow: string;
  /** Headline per locale. */
  headline: Record<Locale, string>;
  subhead?: Record<Locale, string>;
  /** Overrides the theme background for this scene. */
  background?: string;
  /** Overrides theme.layout for this scene; a key from src/layouts.ts. */
  layout?: LayoutKey;
  /** Overrides cfg.frame for this scene; a bundled FrameVariant or device-specific 2D/3D slug. */
  frame?: AnyFrameVariant;
  /** Per-scene device scale/rotation delta overriding layout defaults. */
  transform?: SceneTransform;
  /**
   * Id of another screenshot scene whose capture fills the second device in
   * the duo and panorama-duo layouts. Defaults to the next scene.
   */
  secondScene?: string;
  /** Badge and image layers drawn over the background, under the device, in addition to theme.decorations. */
  decorations?: Decoration[];
};


/**
 * The app preview video, built from short segments.
 *
 * Apple requires a preview to be a plain recording of the device screen, so
 * the segments are joined as captured: no bezel, background or captions.
 * Each segment is its own flow recorded into its own clip, which keeps a
 * single broken step from forcing a re-record of the whole story.
 */
export type PreviewScene = {
  kind: "preview";
  id: string;
  segments: Array<{
    id: string;
    /** Flow in the app's `.argent/flows`, same forms as a screenshot scene's. */
    flow: string;
    /** Hold the last frame this long after the flow ends, in seconds. */
    holdSeconds?: number;
  }>;
  /** Optional audio bed relative to the config file. A silent AAC track is written when absent. */
  audio?: string;
};

export type Scene = ScreenshotScene | PreviewScene;

/**
 * How the app presents itself on the App Store. Used by the studio to
 * render a realistic product page around the generated assets - it is the
 * surrounding chrome that tells you whether a headline still reads at
 * gallery size.
 */
export type StoreListing = {
  name: string;
  subtitle: Record<Locale, string>;
  developer: string;
  category: string;
  /** Shown in the ratings row; purely cosmetic. */
  rating: number;
  ratingCount: string;
  ageRating: string;
  price: string;
  description: Record<Locale, string>;
  /** Path to app icon image (relative or data URL). */
  icon?: string;
};

export type AppAssetsConfig = {
  /** Absolute path to the app repo. Holds `.argent/flows`; also used for messages and for locating the build. */
  appRoot: string;
  /**
   * Where the scene flows live. Defaults to `.argent/flows` inside `appRoot`,
   * so appassets and argent share one flow store: anything recorded with
   * `argent flow record` is replayable here by name, and vice versa. An
   * absolute path or a path relative to the config file overrides it.
   */
  flowsDir?: string;
  /** Simulator .app bundle to install. */
  appPath: string;
  bundleId: string;
  /** The .apk to install and its applicationId. Required when `devices` names an android key. */
  android?: {
    appPath: string;
    applicationId: string;
    /**
     * Bezel art for the android device, replacing the bundled Pixel 10 Pro
     * art, with its own geometry: the image (relative to the config), its
     * pixel size, the transparent screen cutout inside it, and the cutout's
     * corner radius. Android SDK emulator skins
     * (`$ANDROID_HOME/skins/<device>/`) carry exactly this: `back.webp` is the
     * frame and the `layout` file states the display rect and corner_radius;
     * punch the display rect transparent and point this at the result.
     */
    frame?: {
      image: string;
      width: number;
      height: number;
      screen: { x: number; y: number; width: number; height: number };
      screenRadius: number;
    };
  };
  devices: DeviceKey[];
  locales: Locale[];
  /** Simulator appearance for every capture. */
  appearance: "light" | "dark";
  /**
   * Device bezel art for the screenshots. Either a bundled variant from
   * assets/ (all variants share the cutout geometry in src/frame.ts) or a
   * custom PNG with a transparent screen cutout, relative to the config file.
   * Custom art means re-measuring the geometry in src/frame.ts.
   */
  frame: { variant: FrameVariant } | { image: string };
  theme: Theme;
  store: StoreListing;
  scenes: Scene[];
};

export type LoadedConfig = AppAssetsConfig & {
  /** Directory the config file lives in; every relative path resolves against it. */
  root: string;
  /** Absolute path of the config file itself. */
  configPath: string;
  /** Absolute directory the scene flows resolve against. */
  flowsDir: string;
  outDir: string;
  /**
   * The studio's per-scene layout overrides (appassets.design.json). Kept apart
   * from the scenes so the manifest reports only the config's own layouts;
   * baked into `scene.layout` they would outrank every later template choice.
   */
  sceneLayouts?: Record<string, LayoutKey>;
};

/**
 * Default config path: the APPASSETS_CONFIG env var when set, else
 * ./appassets.config.ts.
 */
export function defaultConfigPath(): string {
  if (process.env.APPASSETS_CONFIG) {
    return resolve(process.env.APPASSETS_CONFIG);
  }
  return resolve(process.cwd(), "appassets.config.ts");
}

/**
 * The config is TypeScript. Bun and Node >= 22.18 import it natively; older
 * Node lacks type stripping, so fall back to jiti, which transpiles on the fly.
 */
async function importConfig(path: string): Promise<any> {
  try {
    return await import(pathToFileURL(path).href);
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (
      code !== "ERR_UNKNOWN_FILE_EXTENSION" &&
      code !== "ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING"
    )
      throw err;
    const { createJiti } = await import("jiti");
    return createJiti(import.meta.url, { fsCache: false, moduleCache: false }).import(path);
  }
}

export async function loadConfig(path = defaultConfigPath()): Promise<LoadedConfig> {
  if (!existsSync(path)) throw new Error(`No config at ${path}`);
  const mod = await importConfig(path);
  const cfg: AppAssetsConfig = mod.default ?? mod.config;
  if (!cfg) throw new Error(`${path} has no default export`);
  const root = dirname(path);

  const loaded: LoadedConfig = {
    ...cfg,
    root,
    configPath: path,
    flowsDir: cfg.flowsDir
      ? resolve(root, cfg.flowsDir)
      : resolve(cfg.appRoot || root, ".argent/flows"),
    outDir: resolve(root, "out"),
  };
  if (!loaded.frame) {
    loaded.frame = { variant: "17-pro-blue" };
  }
  applyDesign(loaded, readDesign(path));
  framePath(loaded); // fail at load time on a bad variant or missing bezel PNG
  validateLayouts(loaded);
  return loaded;
}

/**
 * Design choices made in the studio, kept next to the config as
 * appassets.design.json so they survive a reload and apply to CLI runs too.
 * Every field is optional; a missing one leaves the config's value alone.
 */
export type DesignOverrides = {
  background?: string;
  frame?: FrameVariant;
  /** A full CSS font stack, as the studio's font picker produces. */
  fontFamily?: string;
  headlineColor?: string;
  subheadColor?: string;
  /** Copy edited in the studio, per screenshot scene id, then locale. */
  copy?: Record<string, SceneCopy>;
  /** Screenshot scene ids in the order the studio arranged them. */
  order?: string[];
  /** A built-in template key; "" means none (the layout below applies to every scene). */
  template?: string;
  /** Default layout for scenes the template does not cover. */
  layout?: LayoutKey;
  screenOnly?: boolean;
  /** Layout overrides per screenshot scene id. */
  sceneLayouts?: Record<string, LayoutKey>;
  /** Frame variant overrides per screenshot scene id (mix 2D and 3D mockups per slide). */
  sceneFrames?: Record<string, AnyFrameVariant | "">;
  /** Global device size scale multiplier and rotation delta. */
  deviceScale?: number;
  deviceRotate?: number;
  /** Per-scene device size scale and rotation overrides. */
  sceneTransforms?: Record<string, SceneTransform | null>;
  /** Per-scene background overrides. */
  sceneBackgrounds?: Record<string, string>;
  /** Per-scene badge decorations. */
  sceneBadges?: Record<
    string,
    {
      text: string;
      position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
      background?: string;
      color?: string;
      slice?: number;
    }
  >;
  /** Per-scene floating callout annotations. */
  sceneCallouts?: Record<string, SceneCallout[]>;
  /** Scaling multiplier for headline and subhead copy. */
  fontSizeScale?: number;
  /** Background pattern overlay (dot-grid, isometric-dot, blueprint). */
  backgroundPattern?: PatternType;
  /** Opacity for background pattern. */
  patternOpacity?: number;
  /** Custom stroke / dot color for the pattern. */
  patternColor?: string;
  /** Device backlight halo settings behind phone frame. */
  deviceBacklight?: boolean | BacklightConfig;
  /** Whether backgrounds are rendered as a continuous multi-slice panorama. */
  panoramaMode?: boolean;
  /** Locales configured or enabled in the studio. */
  locales?: string[];
  /** App icon image (relative path, /icon.png, or data URL). */
  appIcon?: string;
  /** App store info overrides (name, subtitle, category, developer, description, icon). */
  appInfo?: {
    name?: string;
    subtitle?: string;
    category?: string;
    developer?: string;
    description?: string;
    icon?: string;
  };
};

export type SceneCopy = {
  headline?: Record<string, string>;
  subhead?: Record<string, string>;
};

/** Path of the design sidecar for a config file. */
export function designPath(configPath: string): string {
  return resolve(dirname(configPath), "appassets.design.json");
}

export function readDesign(configPath: string): DesignOverrides {
  const file = designPath(configPath);
  if (!existsSync(file)) return {};
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return parsed && typeof parsed === "object" ? (parsed as DesignOverrides) : {};
  } catch (err) {
    throw new Error(`Unreadable ${file}: ${err instanceof Error ? err.message : err}`);
  }
}

/** Layers design overrides (the sidecar, or CLI flags) onto a loaded config. */
export function applyDesign(cfg: LoadedConfig, design: DesignOverrides): void {
  if (design.background) {
    cfg.theme.background = design.background;
    for (const scene of cfg.scenes) if (isScreenshot(scene)) scene.background = undefined;
    // The config's copy colors assume its own background; a dark override
    // would render near-black headlines on a near-black gradient, and a
    // light override under light copy colors is just as unreadable.
    const lum = backgroundLuminance(design.background);
    if (lum !== null && lum < 0.5) {
      cfg.theme.headlineColor = "#FFFFFF";
      cfg.theme.subheadColor = "#D9E1EA";
    } else if (lum !== null) {
      if ((backgroundLuminance(cfg.theme.headlineColor) ?? 0) > 0.5) {
        cfg.theme.headlineColor = "#0E1B2A";
      }
      if ((backgroundLuminance(cfg.theme.subheadColor) ?? 0) > 0.5) {
        cfg.theme.subheadColor = "#5A6A7D";
      }
    }
  }
  if (design.headlineColor) cfg.theme.headlineColor = design.headlineColor;
  if (design.subheadColor) cfg.theme.subheadColor = design.subheadColor;
  if (design.frame) {
    const cleanVariant = (
      typeof design.frame === "string"
        ? design.frame.replace(/^\/?frames\//, "").replace(/\.png$/, "")
        : design.frame
    ) as FrameVariant;
    cfg.frame = { variant: cleanVariant };
    framePath(cfg); // throws on an unknown variant
  }
  if (design.fontFamily) cfg.theme.fontFamily = design.fontFamily;
  if (design.fontSizeScale !== undefined) cfg.theme.fontSizeScale = design.fontSizeScale;
  if (design.copy) {
    for (const scene of cfg.scenes) {
      const copy = design.copy[scene.id];
      if (!isScreenshot(scene) || !copy) continue;
      if (copy.headline) scene.headline = { ...scene.headline, ...copy.headline };
      if (copy.subhead) scene.subhead = { ...scene.subhead, ...copy.subhead };
    }
  }
  if (design.order) cfg.scenes = reorderScenes(cfg.scenes, design.order);
  if (design.template !== undefined) {
    cfg.theme.template = design.template ? checkedTemplate(design.template) : undefined;
  }
  if (design.layout) cfg.theme.layout = checkedLayout(design.layout);
  if (design.screenOnly !== undefined) cfg.theme.screenOnly = design.screenOnly;
  if (design.sceneLayouts) {
    const overrides: Record<string, LayoutKey> = {};
    for (const scene of cfg.scenes) {
      const key = design.sceneLayouts[scene.id];
      if (isScreenshot(scene) && key) overrides[scene.id] = checkedLayout(key);
    }
    cfg.sceneLayouts = { ...cfg.sceneLayouts, ...overrides };
  }
  if (design.sceneFrames) {
    for (const scene of cfg.scenes) {
      if (!isScreenshot(scene) || !(scene.id in design.sceneFrames)) continue;
      const raw = design.sceneFrames[scene.id];
      if (!raw) {
        scene.frame = undefined;
        continue;
      }
      const clean = String(raw)
        .replace(/^\/?frames\//, "")
        .replace(/\.(png|webp)$/, "") as AnyFrameVariant;
      if (!ALL_FRAME_VARIANTS.includes(clean)) {
        throw new Error(
          `Unknown frame variant "${clean}". Available: ${ALL_FRAME_VARIANTS.join(", ")}`,
        );
      }
      scene.frame = clean;
    }
  }
  if (design.sceneBackgrounds) {
    for (const scene of cfg.scenes) {
      if (isScreenshot(scene) && design.sceneBackgrounds[scene.id]) {
        scene.background = design.sceneBackgrounds[scene.id];
      }
    }
  }
  if (design.sceneBadges) {
    for (const [key, b] of Object.entries(design.sceneBadges)) {
      const [sceneId, sliceStr] = key.split("#");
      const scene = cfg.scenes.find((s) => s.id === sceneId);
      if (!scene || !isScreenshot(scene)) continue;
      const textMap: Record<string, string> = {};
      for (const loc of cfg.locales) textMap[loc] = b.text;
      const sliceNum = sliceStr ? Number.parseInt(sliceStr, 10) - 1 : b.slice;
      const badgeDec: Decoration = {
        kind: "badge",
        text: textMap,
        position: b.position,
        background: b.background,
        color: b.color,
        ...(sliceNum !== undefined && !Number.isNaN(sliceNum) ? { slice: sliceNum } : {}),
      };
      scene.decorations = [...(scene.decorations ?? []), badgeDec];
    }
  }
  if (design.sceneCallouts) {
    for (const [key, list] of Object.entries(design.sceneCallouts)) {
      const [sceneId, sliceStr] = key.split("#");
      const scene = cfg.scenes.find((s) => s.id === sceneId);
      if (!scene || !isScreenshot(scene) || !Array.isArray(list)) continue;
      const sliceNum = sliceStr ? Number.parseInt(sliceStr, 10) - 1 : undefined;
      for (const c of list) {
        if (!c?.text?.trim()) continue;
        const textMap: Record<string, string> = {};
        for (const loc of cfg.locales) textMap[loc] = c.text;
        const resolvedSlice =
          sliceNum !== undefined && !Number.isNaN(sliceNum) ? sliceNum : c.slice;
        const calloutDec: Decoration = {
          kind: "callout",
          text: textMap,
          icon: c.icon,
          x: Math.max(0.05, Math.min(0.95, c.x)),
          y: Math.max(0.05, Math.min(0.95, c.y)),
          pointerDirection: c.pointerDirection ?? "bottom",
          background: c.background,
          color: c.color,
          ...(resolvedSlice !== undefined ? { slice: resolvedSlice } : {}),
        };
        scene.decorations = [...(scene.decorations ?? []), calloutDec];
      }
    }
  }
  if (design.locales && Array.isArray(design.locales) && design.locales.length > 0) {
    cfg.locales = Array.from(new Set([...cfg.locales, ...design.locales]));
  }
  if (design.deviceScale !== undefined && Number.isFinite(design.deviceScale)) {
    cfg.theme.deviceScale = Math.max(0.4, Math.min(2.0, design.deviceScale));
  }
  if (design.deviceRotate !== undefined && Number.isFinite(design.deviceRotate)) {
    cfg.theme.deviceRotate = Math.max(-180, Math.min(180, design.deviceRotate));
  }
  if (design.sceneTransforms) {
    for (const scene of cfg.scenes) {
      if (!isScreenshot(scene) || !(scene.id in design.sceneTransforms)) continue;
      const tr = design.sceneTransforms[scene.id];
      if (
        !tr ||
        (tr.scale === undefined &&
          tr.rotate === undefined &&
          tr.offsetX === undefined &&
          tr.offsetY === undefined)
      ) {
        scene.transform = undefined;
        continue;
      }
      scene.transform = {
        ...(tr.scale !== undefined && Number.isFinite(tr.scale)
          ? { scale: Math.max(0.4, Math.min(2.0, tr.scale)) }
          : {}),
        ...(tr.rotate !== undefined && Number.isFinite(tr.rotate)
          ? { rotate: Math.max(-180, Math.min(180, tr.rotate)) }
          : {}),
        ...(tr.offsetX !== undefined && Number.isFinite(tr.offsetX)
          ? { offsetX: Math.max(-0.5, Math.min(0.5, tr.offsetX)) }
          : {}),
        ...(tr.offsetY !== undefined && Number.isFinite(tr.offsetY)
          ? { offsetY: Math.max(-0.5, Math.min(0.5, tr.offsetY)) }
          : {}),
      };
    }
  }
  if (design.backgroundPattern !== undefined)
    cfg.theme.backgroundPattern = design.backgroundPattern;
  if (design.patternOpacity !== undefined) cfg.theme.patternOpacity = design.patternOpacity;
  if (design.patternColor !== undefined) cfg.theme.patternColor = design.patternColor;
  if (design.deviceBacklight !== undefined) cfg.theme.deviceBacklight = design.deviceBacklight;
  if (design.panoramaMode !== undefined) cfg.theme.panoramaMode = design.panoramaMode;
  if (design.appInfo) {
    cfg.store = cfg.store || ({} as any);
    if (design.appInfo.name?.trim()) {
      cfg.store.name = design.appInfo.name.trim();
    }
    if (design.appInfo.category?.trim()) {
      cfg.store.category = design.appInfo.category.trim();
    }
    if (design.appInfo.developer?.trim()) {
      cfg.store.developer = design.appInfo.developer.trim();
    }
    if (design.appInfo.subtitle?.trim()) {
      const sub = design.appInfo.subtitle.trim();
      cfg.store.subtitle = cfg.store.subtitle || {};
      for (const loc of cfg.locales) {
        cfg.store.subtitle[loc] = sub;
      }
      cfg.store.subtitle["en-US"] = sub;
    }
    if (design.appInfo.description?.trim()) {
      const desc = design.appInfo.description.trim();
      cfg.store.description = cfg.store.description || {};
      for (const loc of cfg.locales) {
        cfg.store.description[loc] = desc;
      }
      cfg.store.description["en-US"] = desc;
    }
    if (design.appInfo.icon?.trim()) {
      cfg.store.icon = design.appInfo.icon.trim();
    }
  }
  if (design.appIcon && !cfg.store?.icon) {
    cfg.store = cfg.store || ({} as any);
    cfg.store.icon = design.appIcon;
  }
}

function checkedLayout(key: string): LayoutKey {
  if (!isLayoutKey(key)) {
    throw new Error(`Unknown layout "${key}". Available: ${LAYOUT_KEYS.join(", ")}`);
  }
  return key;
}

function checkedTemplate(key: string): TemplateChoice {
  if (!isTemplateKey(key)) {
    throw new Error(`Unknown template "${key}". Available: ${TEMPLATE_KEYS.join(", ")}`);
  }
  return key;
}

/** Every screenshot scene with the layout and second capture it renders with, in strip order. */
export function resolvedScenes(cfg: LoadedConfig) {
  return resolveScenes(cfg.scenes.filter(isScreenshot), {
    template: cfg.theme.template,
    layout: cfg.theme.layout,
    sceneLayouts: cfg.sceneLayouts,
  });
}

/**
 * Fails early on a layout or template key the config misspelt, or a
 * two-device layout whose scene has no usable second capture.
 */
export function validateLayouts(cfg: LoadedConfig): void {
  if (cfg.theme.layout) checkedLayout(cfg.theme.layout);
  const template = cfg.theme.template;
  if (Array.isArray(template)) for (const key of template) checkedLayout(key);
  else if (template) checkedTemplate(template);
  const shots = cfg.scenes.filter(isScreenshot);
  if (shots.length <= 1) return;
  for (const { scene, layout, secondScene } of resolvedScenes(cfg)) {
    if (scene.layout) checkedLayout(scene.layout);
    if (!needsSecondCapture(layout)) continue;
    if (!secondScene) {
      throw new Error(
        `Scene "${scene.id}" uses the "${layout.key}" layout, which shows two screens, but there is no other scene to borrow from.`,
      );
    }
    if (secondScene === scene.id || !shots.some((s) => s.id === secondScene)) {
      throw new Error(
        `Scene "${scene.id}": secondScene "${secondScene}" is not another screenshot scene.`,
      );
    }
  }
}

/**
 * Puts the screenshot scenes in the saved order. Ids missing from the order
 * (scenes added to the config since) keep their config position relative to
 * each other and follow the ordered ones; unknown ids are ignored. Other
 * scenes (the preview) stay where they are.
 */
export function reorderScenes(scenes: Scene[], order: string[]): Scene[] {
  const shots = scenes.filter(isScreenshot);
  const rank = new Map(order.map((id, i) => [id, i]));
  const sorted = [...shots].sort((a, b) => {
    const ra = rank.get(a.id) ?? Number.POSITIVE_INFINITY;
    const rb = rank.get(b.id) ?? Number.POSITIVE_INFINITY;
    return ra === rb ? shots.indexOf(a) - shots.indexOf(b) : ra - rb;
  });
  let i = 0;
  return scenes.map((s) => (isScreenshot(s) ? sorted[i++]! : s));
}

/**
 * Mean relative luminance of the value's six-digit hex colors, or null when
 * it has none (keep the config's copy colors then).
 * For layered aurora/mesh backgrounds, checks the solid base color layer.
 */
export function backgroundLuminance(css: string): number | null {
  const layers = css.split(/,(?![^(]*\))/);
  const target = layers[layers.length - 1]?.trim() || css;

  const hexes = target.match(/#[0-9a-fA-F]{6}/g) ?? css.match(/#[0-9a-fA-F]{6}/g);
  if (!hexes || hexes.length === 0) return null;
  const luminance = (hex: string) => {
    const channel = (offset: number) => {
      const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  };
  return hexes.reduce((sum, hex) => sum + luminance(hex), 0) / hexes.length;
}

/**
 * Resolves headline and subhead colors against a background (such as a per-scene
 * background override), flipping between light and dark colors when needed for contrast.
 */
export function resolveCopyColors(
  theme: Theme,
  background?: string,
): { headlineColor: string; subheadColor: string } {
  const bg = background ?? theme.background;
  const bgLum = backgroundLuminance(bg);
  if (bgLum === null) {
    return { headlineColor: theme.headlineColor, subheadColor: theme.subheadColor };
  }

  const isDark = bgLum < 0.5;
  const isLight = bgLum >= 0.5;
  const lightColor = (c: string) => (backgroundLuminance(c) ?? 0) > 0.5;

  const resolvedHeadline = isDark
    ? !lightColor(theme.headlineColor)
      ? "#FFFFFF"
      : theme.headlineColor
    : isLight && lightColor(theme.headlineColor)
      ? "#0E1B2A"
      : theme.headlineColor;

  const resolvedSubhead = isDark
    ? !lightColor(theme.subheadColor)
      ? "#D9E1EA"
      : theme.subheadColor
    : isLight && lightColor(theme.subheadColor)
      ? "#5A6A7D"
      : theme.subheadColor;

  return { headlineColor: resolvedHeadline, subheadColor: resolvedSubhead };
}

const APPASSETS_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Absolute path to a bundled bezel variant's image (PNG or WebP). */
export function variantFramePath(variant: AnyFrameVariant | string): string {
  if (variant === "pixel-10-pro") {
    return resolve(APPASSETS_ROOT, "assets", ANDROID_FRAME.file);
  }
  return resolve(APPASSETS_ROOT, "assets", `${variant}.png`);
}

/** Absolute path to the bezel PNG the config selects. */
export function framePath(cfg: LoadedConfig): string {
  let file: string;
  if ("variant" in cfg.frame) {
    if (!FRAME_VARIANTS.includes(cfg.frame.variant)) {
      throw new Error(
        `Unknown frame variant "${cfg.frame.variant}". Available: ${FRAME_VARIANTS.join(", ")}`,
      );
    }
    file = variantFramePath(cfg.frame.variant);
  } else {
    file = resolve(cfg.root, cfg.frame.image);
  }
  if (!existsSync(file)) throw new Error(`Frame image not found: ${file}`);
  return file;
}

/**
 * Bezel art a device renders with: the config's `frame` on iOS, and on
 * android the bundled Pixel 10 Pro art unless the config supplies its own
 * `android.frame`. The geometry travels with the image, since the android art
 * has a different image box and cutout than the iOS variants.
 */
export function deviceFrame(
  cfg: LoadedConfig,
  deviceKey: DeviceKey,
): { image: string; geom: FrameGeometry } {
  if (DEVICES[deviceKey].platform === "ipad") {
    return { image: resolve(APPASSETS_ROOT, "assets", IPAD_FRAME.file), geom: IPAD_FRAME.geom };
  }
  if (DEVICES[deviceKey].platform !== "android") {
    const geom = "variant" in cfg.frame ? frameGeometryForVariant(cfg.frame.variant) : FRAME;
    return { image: framePath(cfg), geom };
  }
  const custom = cfg.android?.frame;
  if (custom) {
    const image = resolve(cfg.root, custom.image);
    if (!existsSync(image)) throw new Error(`Frame image not found: ${image}`);
    return { image, geom: custom };
  }
  return { image: resolve(APPASSETS_ROOT, "assets", ANDROID_FRAME.file), geom: ANDROID_FRAME.geom };
}

/**
 * Absolute path to a scene's flow YAML. A name or a relative path resolves
 * against `flowsDir`; `.yaml` is added when the value has no extension.
 */
export function flowPath(cfg: LoadedConfig, flow: string): string {
  const file = flow.endsWith(".yaml") || flow.endsWith(".yml") ? flow : `${flow}.yaml`;
  return resolve(cfg.flowsDir, file);
}

export const isPreview = (s: Scene): s is PreviewScene => s.kind === "preview";
export const isScreenshot = (s: Scene): s is ScreenshotScene => s.kind === "screenshot";
