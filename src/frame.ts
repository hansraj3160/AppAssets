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
