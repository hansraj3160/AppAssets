import type { Quad2D } from "./perspective.ts";

/**
 * Bezel art geometry contract. Matches FrameGeometry in src/layouts.ts.
 */
export type BundledFrameGeometry = {
  width: number;
  height: number;
  screen: { x: number; y: number; width: number; height: number };
  screenRadius: number;
  screenQuad?: Quad2D;
  screenRef?: { width: number; height: number };
  style?: "2d" | "3d";
};

/**
 * Geometry of the bezel PNGs in assets/ (the 17-pro-* variants): the bezel
 * image and the transparent screen cutout inside it, both in the source PNG's
 * own pixels. All bundled variants share this geometry. Measured from the
 * alpha channel; re-measure if custom bezel art is used instead. Layouts built on it live
 * in layouts.ts.
 */
export const FRAME = {
  width: 606,
  height: 1252,
  screen: { x: 24, y: 21, width: 557, height: 1210 },
  /**
   * Corner radius of the screen cutout. The bezel ring is thinner than this
   * radius, so square screen content would poke past the phone's outer corner;
   * the compositor clips the content with the scaled radius instead.
   */
  screenRadius: 82,
} as const;

const TITANIUM_3D_QUAD: Quad2D = [
  [45.5, 38.0],
  [435.5, 65.0],
  [666.0, 910.0],
  [275.5, 938.0],
];

const TITANIUM_3D_W = 682;
const TITANIUM_3D_H = 1024;

/**
 * 3D perspective iPhone titanium mockup (right-facing angle, left rail visible).
 * Cutout quad measured from assets/17-pro-3d-titanium.png.
 */
export const IPHONE_3D_TITANIUM_FRAME: BundledFrameGeometry = {
  width: TITANIUM_3D_W,
  height: TITANIUM_3D_H,
  screen: { x: 46, y: 38, width: 620, height: 900 },
  screenRadius: 76,
  screenQuad: TITANIUM_3D_QUAD,
  screenRef: { width: FRAME.screen.width, height: FRAME.screen.height },
  style: "3d",
};

/**
 * 3D perspective iPhone titanium mockup mirrored horizontally (left-facing angle,
 * right rail visible). Vertex order keeps captures right-way-round (unmirrored).
 */
export const IPHONE_3D_TITANIUM_LEFT_FRAME: BundledFrameGeometry = {
  width: TITANIUM_3D_W,
  height: TITANIUM_3D_H,
  screen: { x: 16, y: 38, width: 621, height: 900 },
  screenRadius: 76,
  screenQuad: [
    [TITANIUM_3D_W - TITANIUM_3D_QUAD[1][0], TITANIUM_3D_QUAD[1][1]],
    [TITANIUM_3D_W - TITANIUM_3D_QUAD[0][0], TITANIUM_3D_QUAD[0][1]],
    [TITANIUM_3D_W - TITANIUM_3D_QUAD[3][0], TITANIUM_3D_QUAD[3][1]],
    [TITANIUM_3D_W - TITANIUM_3D_QUAD[2][0], TITANIUM_3D_QUAD[2][1]],
  ],
  screenRef: { width: FRAME.screen.width, height: FRAME.screen.height },
  style: "3d",
};

/** Bundled iPhone frame geometries keyed by variant slug. */
export const FRAME_GEOMETRIES: Record<string, BundledFrameGeometry> = {
  "17-pro-silver": FRAME,
  "17-pro-blue": FRAME,
  "17-pro-orange": FRAME,
  "17-pro-3d-titanium": IPHONE_3D_TITANIUM_FRAME,
  "17-pro-3d-titanium-left": IPHONE_3D_TITANIUM_LEFT_FRAME,
};

/** Resolves geometry for a bundled frame variant, falling back to 2D FRAME. */
export function frameGeometryForVariant(variant: string | null | undefined): BundledFrameGeometry {
  if (!variant) return FRAME;
  return FRAME_GEOMETRIES[variant] ?? FRAME;
}

/**
 * The android device's bundled bezel art and its geometry: the Pixel 10 Pro
 * emulator skin's `back.webp` from the Android SDK, with the display punched
 * transparent. The image box and screen cutout come from the skin's own
 * `layout` file (display 1280x2856 at 59,60); the cutout radius is measured
 * from the punched alpha. A config's `android.frame` overrides it.
 */
export const ANDROID_FRAME = {
  /** The art's file name in appassets' own assets/. */
  file: "pixel-10-pro.webp",
  geom: {
    width: 1410,
    height: 2968,
    screen: { x: 59, y: 60, width: 1280, height: 2856 },
    screenRadius: 178,
  },
} as const;

const PIXEL_3D_W = 720;
const PIXEL_3D_H = 1060;
const PIXEL_3D_QUAD: Quad2D = [
  [74.7, 44.0],
  [454.4, 72.0],
  [658.2, 945.0],
  [273.2, 976.5],
];

/** 3D perspective Pixel 10 Pro mockup (right-facing angle, left rail visible). */
export const ANDROID_3D_FRAME: BundledFrameGeometry = {
  width: PIXEL_3D_W,
  height: PIXEL_3D_H,
  screen: { x: 75, y: 44, width: 583, height: 932 },
  screenRadius: 72,
  screenQuad: PIXEL_3D_QUAD,
  screenRef: { width: ANDROID_FRAME.geom.screen.width, height: ANDROID_FRAME.geom.screen.height },
  style: "3d",
};

/** 3D perspective Pixel 10 Pro mockup mirrored horizontally (left-facing angle). */
export const ANDROID_3D_LEFT_FRAME: BundledFrameGeometry = {
  width: PIXEL_3D_W,
  height: PIXEL_3D_H,
  screen: { x: 62, y: 44, width: 583, height: 932 },
  screenRadius: 72,
  screenQuad: [
    [PIXEL_3D_W - PIXEL_3D_QUAD[1][0], PIXEL_3D_QUAD[1][1]],
    [PIXEL_3D_W - PIXEL_3D_QUAD[0][0], PIXEL_3D_QUAD[0][1]],
    [PIXEL_3D_W - PIXEL_3D_QUAD[3][0], PIXEL_3D_QUAD[3][1]],
    [PIXEL_3D_W - PIXEL_3D_QUAD[2][0], PIXEL_3D_QUAD[2][1]],
  ],
  screenRef: { width: ANDROID_FRAME.geom.screen.width, height: ANDROID_FRAME.geom.screen.height },
  style: "3d",
};

/**
 * The 13" iPad Pro bundled bezel art and its geometry:
 * Uniform slim bezels around the 2064x2752 screen cutout with rounded corners.
 */
export const IPAD_FRAME = {
  /** The art's file name in appassets' own assets/. */
  file: "ipad-13.png",
  geom: {
    width: 2184,
    height: 2872,
    screen: { x: 60, y: 60, width: 2064, height: 2752 },
    screenRadius: 72,
  },
} as const;

const IPAD_3D_W = 920;
const IPAD_3D_H = 1080;
const IPAD_3D_QUAD: Quad2D = [
  [69.1, 47.3],
  [668.2, 89.1],
  [865.5, 961.3],
  [259.1, 1002.8],
];

/** 3D perspective 13" iPad Pro mockup (right-facing angle, left rail visible). */
export const IPAD_3D_FRAME: BundledFrameGeometry = {
  width: IPAD_3D_W,
  height: IPAD_3D_H,
  screen: { x: 69, y: 47, width: 796, height: 956 },
  screenRadius: 34,
  screenQuad: IPAD_3D_QUAD,
  screenRef: { width: IPAD_FRAME.geom.screen.width, height: IPAD_FRAME.geom.screen.height },
  style: "3d",
};

/** 3D perspective 13" iPad Pro mockup mirrored horizontally (left-facing angle). */
export const IPAD_3D_LEFT_FRAME: BundledFrameGeometry = {
  width: IPAD_3D_W,
  height: IPAD_3D_H,
  screen: { x: 55, y: 47, width: 796, height: 956 },
  screenRadius: 34,
  screenQuad: [
    [IPAD_3D_W - IPAD_3D_QUAD[1][0], IPAD_3D_QUAD[1][1]],
    [IPAD_3D_W - IPAD_3D_QUAD[0][0], IPAD_3D_QUAD[0][1]],
    [IPAD_3D_W - IPAD_3D_QUAD[3][0], IPAD_3D_QUAD[3][1]],
    [IPAD_3D_W - IPAD_3D_QUAD[2][0], IPAD_3D_QUAD[2][1]],
  ],
  screenRef: { width: IPAD_FRAME.geom.screen.width, height: IPAD_FRAME.geom.screen.height },
  style: "3d",
};

export const ANDROID_FRAME_VARIANTS = [
  "pixel-10-pro",
  "pixel-10-pro-3d",
  "pixel-10-pro-3d-left",
] as const;

export const IPAD_FRAME_VARIANTS = [
  "ipad-13",
  "ipad-13-3d",
  "ipad-13-3d-left",
] as const;

Object.assign(FRAME_GEOMETRIES, {
  "pixel-10-pro": ANDROID_FRAME.geom,
  "pixel-10-pro-3d": ANDROID_3D_FRAME,
  "pixel-10-pro-3d-left": ANDROID_3D_LEFT_FRAME,
  "ipad-13": IPAD_FRAME.geom,
  "ipad-13-3d": IPAD_3D_FRAME,
  "ipad-13-3d-left": IPAD_3D_LEFT_FRAME,
});

/** Returns the available 2D and 3D frame variant slugs for a given platform. */
export function frameVariantsForPlatform(
  platform: "ios" | "ipad" | "android",
  iosVariants: readonly string[],
): string[] {
  if (platform === "android") return [...ANDROID_FRAME_VARIANTS];
  if (platform === "ipad") return [...IPAD_FRAME_VARIANTS];
  return [...iosVariants];
}
