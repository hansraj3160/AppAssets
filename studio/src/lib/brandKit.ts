import type { BacklightConfig, PatternType } from "../../../src/background";

export interface BrandKit {
  schemaVersion: 1;
  name?: string;
  exportedAt: string;
  theme: {
    background: string;
    frame?: string;
    fontFamily: string;
    headlineColor?: string;
    subheadColor?: string;
    fontSizeScale?: number;
    template?: string;
    layout?: string;
    screenOnly?: boolean;
    backgroundPattern?: PatternType;
    patternOpacity?: number;
    patternColor?: string;
    deviceBacklight?: boolean | BacklightConfig;
    panoramaMode?: boolean;
    deviceScale?: number;
    deviceRotate?: number;
  };
}

export function serializeBrandKit(
  input: BrandKit["theme"],
  name?: string,
): BrandKit {
  return {
    schemaVersion: 1,
    ...(name ? { name } : {}),
    exportedAt: new Date().toISOString(),
    theme: {
      background: input.background,
      ...(input.frame ? { frame: input.frame } : {}),
      fontFamily: input.fontFamily,
      ...(input.headlineColor ? { headlineColor: input.headlineColor } : {}),
      ...(input.subheadColor ? { subheadColor: input.subheadColor } : {}),
      ...(input.fontSizeScale !== undefined && input.fontSizeScale !== 1
        ? { fontSizeScale: input.fontSizeScale }
        : {}),
      ...(input.template !== undefined ? { template: input.template } : {}),
      ...(input.layout ? { layout: input.layout } : {}),
      ...(input.screenOnly !== undefined ? { screenOnly: input.screenOnly } : {}),
      ...(input.backgroundPattern && input.backgroundPattern !== "none"
        ? { backgroundPattern: input.backgroundPattern }
        : {}),
      ...(input.patternOpacity !== undefined && input.patternOpacity !== 0.05
        ? { patternOpacity: input.patternOpacity }
        : {}),
      ...(input.patternColor ? { patternColor: input.patternColor } : {}),
      ...(input.deviceBacklight ? { deviceBacklight: input.deviceBacklight } : {}),
      ...(input.panoramaMode ? { panoramaMode: input.panoramaMode } : {}),
      ...(input.deviceScale !== undefined && input.deviceScale !== 1
        ? { deviceScale: input.deviceScale }
        : {}),
      ...(input.deviceRotate !== undefined && input.deviceRotate !== 0
        ? { deviceRotate: input.deviceRotate }
        : {}),
    },
  };
}

export function parseBrandKit(raw: string): BrandKit {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Invalid JSON file. Please select a valid .appassets-kit.json preset.");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid Brand Kit format.");
  }
  const obj = parsed as Record<string, unknown>;
  const theme = obj.theme as Record<string, unknown> | undefined;
  if (!theme || typeof theme !== "object" || typeof theme.background !== "string" || typeof theme.fontFamily !== "string") {
    throw new Error("Brand Kit is missing required theme.background or theme.fontFamily.");
  }
  return {
    schemaVersion: 1,
    name: typeof obj.name === "string" ? obj.name : undefined,
    exportedAt: typeof obj.exportedAt === "string" ? obj.exportedAt : new Date().toISOString(),
    theme: {
      background: theme.background,
      frame: typeof theme.frame === "string" ? theme.frame : undefined,
      fontFamily: theme.fontFamily,
      headlineColor: typeof theme.headlineColor === "string" ? theme.headlineColor : undefined,
      subheadColor: typeof theme.subheadColor === "string" ? theme.subheadColor : undefined,
      fontSizeScale: typeof theme.fontSizeScale === "number" ? theme.fontSizeScale : undefined,
      template: typeof theme.template === "string" ? theme.template : undefined,
      layout: typeof theme.layout === "string" ? theme.layout : undefined,
      screenOnly: typeof theme.screenOnly === "boolean" ? theme.screenOnly : undefined,
      backgroundPattern:
        typeof theme.backgroundPattern === "string"
          ? (theme.backgroundPattern as PatternType)
          : undefined,
      patternOpacity: typeof theme.patternOpacity === "number" ? theme.patternOpacity : undefined,
      patternColor: typeof theme.patternColor === "string" ? theme.patternColor : undefined,
      deviceBacklight:
        typeof theme.deviceBacklight === "boolean" ||
        (typeof theme.deviceBacklight === "object" && theme.deviceBacklight !== null)
          ? (theme.deviceBacklight as boolean | BacklightConfig)
          : undefined,
      panoramaMode: typeof theme.panoramaMode === "boolean" ? theme.panoramaMode : undefined,
      deviceScale: typeof theme.deviceScale === "number" ? theme.deviceScale : undefined,
      deviceRotate: typeof theme.deviceRotate === "number" ? theme.deviceRotate : undefined,
    },
  };
}

export function downloadBrandKitFile(kit: BrandKit, appName?: string) {
  const slug =
    (appName || kit.name || "appassets")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-|-$/g, "") || "appassets";
  const blob = new Blob([JSON.stringify(kit, null, 2)], { type: "application/json" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}.appassets-kit.json`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  a.remove();
}
