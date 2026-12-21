import { describe, expect, test } from "bun:test";
import { applyDesign, type LoadedConfig } from "./config.ts";

function makeConfig(): LoadedConfig {
  return {
    appRoot: "/tmp",
    appPath: "/tmp/app",
    bundleId: "com.test.app",
    appearance: "light",
    frame: { variant: "17-pro-blue" },
    store: {
      name: "TestApp",
      subtitle: { "en-US": "Test" },
      developer: "Dev",
      category: "Productivity",
      rating: 4.9,
      ratingCount: "100",
      ageRating: "4+",
      price: "Free",
      description: { "en-US": "Test Description" },
    },
    root: "/tmp",
    configPath: "/tmp/appassets.config.ts",
    flowsDir: "/tmp/flows",
    outDir: "/tmp/out",
    devices: ["iphone-6.9"],
    locales: ["en-US"],
    scenes: [
      {
        kind: "screenshot",
        id: "home",
        flow: "home",
        headline: { "en-US": "Welcome" },
      },
      {
        kind: "screenshot",
        id: "detail",
        flow: "detail",
        headline: { "en-US": "Detail" },
      },
    ],
    theme: {
      background: "#FFFFFF",
      fontFamily: "system",
      headlineColor: "#0E1B2A",
      subheadColor: "#5A6A7D",
      copyHeightRatio: 0.24,
      deviceWidthRatio: 0.84,
      layout: "classic",
      screenOnly: false,
    },
  };
}

describe("applyDesign Phase 2 features", () => {
  test("applies headlineColor and subheadColor overrides", () => {
    const cfg = makeConfig();
    applyDesign(cfg, {
      headlineColor: "#2563EB",
      subheadColor: "#9333EA",
    });
    expect(cfg.theme.headlineColor).toBe("#2563EB");
    expect(cfg.theme.subheadColor).toBe("#9333EA");
  });

  test("applies sceneBackgrounds overrides", () => {
    const cfg = makeConfig();
    applyDesign(cfg, {
      sceneBackgrounds: {
        home: "#000000",
        detail: "linear-gradient(160deg, #0EA5E9 0%, #2563EB 100%)",
      },
    });
    expect((cfg.scenes[0] as any).background).toBe("#000000");
    expect((cfg.scenes[1] as any).background).toBe(
      "linear-gradient(160deg, #0EA5E9 0%, #2563EB 100%)",
    );
  });

  test("preserves un-overridden scenes to inherit global theme background", () => {
    const cfg = makeConfig();
    applyDesign(cfg, {
      background: "#1E293B",
      sceneBackgrounds: {
        home: "#FF0000",
      },
    });
    expect((cfg.scenes[0] as any).background).toBe("#FF0000");
    expect((cfg.scenes[1] as any).background).toBeUndefined();
    expect(cfg.theme.background).toBe("#1E293B");
  });

  test("applies sceneBadges as decorations", () => {
    const cfg = makeConfig();
    applyDesign(cfg, {
      sceneBadges: {
        home: {
          text: "NEW",
          position: "top-right",
          background: "#EF4444",
          color: "#FFFFFF",
        },
      },
    });
    const home = cfg.scenes[0] as any;
    expect(home.decorations).toHaveLength(1);
    expect(home.decorations[0]).toEqual({
      kind: "badge",
      text: { "en-US": "NEW" },
      position: "top-right",
      background: "#EF4444",
      color: "#FFFFFF",
    });
  });

  test("applies rich store trust badges and awards with multi-locale mapping", () => {
    const cfg = makeConfig();
    cfg.locales = ["en-US", "es-ES"];
    applyDesign(cfg, {
      sceneBadges: {
        home: {
          text: "4.9 ★ (50K+ Reviews)",
          position: "top-left",
          background: "#1E293B",
          color: "#FBBF24",
        },
        detail: {
          text: "Editor's Choice 🏆",
          position: "top-right",
          background: "#4338CA",
          color: "#FDE047",
        },
      },
    });
    const home = cfg.scenes[0] as any;
    expect(home.decorations[0]).toEqual({
      kind: "badge",
      text: { "en-US": "4.9 ★ (50K+ Reviews)", "es-ES": "4.9 ★ (50K+ Reviews)" },
      position: "top-left",
      background: "#1E293B",
      color: "#FBBF24",
    });
    const detail = cfg.scenes[1] as any;
    expect(detail.decorations[0]).toEqual({
      kind: "badge",
      text: { "en-US": "Editor's Choice 🏆", "es-ES": "Editor's Choice 🏆" },
      position: "top-right",
      background: "#4338CA",
      color: "#FDE047",
    });
  });

  test("applies per-slice badges for multi-span panorama layouts (e.g. home#1, home#2)", () => {
    const cfg = makeConfig();
    applyDesign(cfg, {
      sceneBadges: {
        "home#1": {
          text: "4.9 ★ (50K+ Reviews)",
          position: "top-right",
          background: "#F59E0B",
          color: "#0F172A",
        },
        "home#2": {
          text: "Apple Design Award 🌟",
          position: "top-left",
          background: "#0EA5E9",
          color: "#FFFFFF",
        },
      },
    });
    const home = cfg.scenes[0] as any;
    expect(home.decorations).toHaveLength(2);
    expect(home.decorations[0]).toEqual({
      kind: "badge",
      text: { "en-US": "4.9 ★ (50K+ Reviews)" },
      position: "top-right",
      background: "#F59E0B",
      color: "#0F172A",
      slice: 0,
    });
    expect(home.decorations[1]).toEqual({
      kind: "badge",
      text: { "en-US": "Apple Design Award 🌟" },
      position: "top-left",
      background: "#0EA5E9",
      color: "#FFFFFF",
      slice: 1,
    });
  });

  test("applies fontSizeScale override to theme", () => {
    const cfg = makeConfig();
    applyDesign(cfg, {
      fontSizeScale: 1.2,
    });
    expect(cfg.theme.fontSizeScale).toBe(1.2);
  });

  test("applies locales overrides to config", () => {
    const cfg = makeConfig();
    expect(cfg.locales).toEqual(["en-US"]);
    applyDesign(cfg, {
      locales: ["en-US", "ar-SA", "ja-JP"],
    });
    expect(cfg.locales).toEqual(["en-US", "ar-SA", "ja-JP"]);
  });
});

describe("isRtlLocale detection", () => {
  test("identifies RTL locales correctly", async () => {
    const { isRtlLocale } = await import("./config.ts");
    expect(isRtlLocale("ar-SA")).toBe(true);
    expect(isRtlLocale("ar")).toBe(true);
    expect(isRtlLocale("he-IL")).toBe(true);
    expect(isRtlLocale("he")).toBe(true);
    expect(isRtlLocale("iw")).toBe(true);
    expect(isRtlLocale("fa-IR")).toBe(true);
    expect(isRtlLocale("fa")).toBe(true);
    expect(isRtlLocale("ur-PK")).toBe(true);
    expect(isRtlLocale("ur")).toBe(true);
    expect(isRtlLocale("yi")).toBe(true);
  });

  test("identifies LTR locales correctly", async () => {
    const { isRtlLocale } = await import("./config.ts");
    expect(isRtlLocale("en-US")).toBe(false);
    expect(isRtlLocale("en")).toBe(false);
    expect(isRtlLocale("es-ES")).toBe(false);
    expect(isRtlLocale("fr-FR")).toBe(false);
    expect(isRtlLocale("ja-JP")).toBe(false);
    expect(isRtlLocale("zh-Hans")).toBe(false);
    expect(isRtlLocale(undefined)).toBe(false);
    expect(isRtlLocale("")).toBe(false);
  });
});

describe("Config resolution without legacy fallbacks", () => {
  test("defaultConfigPath resolves APPASSETS_CONFIG or appassets.config.ts", async () => {
    const { defaultConfigPath } = await import("./config.ts");
    const prevAppAssets = process.env.APPASSETS_CONFIG;
    try {
      delete process.env.APPASSETS_CONFIG;
      expect(defaultConfigPath().endsWith("appassets.config.ts")).toBe(true);

      process.env.APPASSETS_CONFIG = "/tmp/custom-appassets.config.ts";
      expect(defaultConfigPath()).toBe("/tmp/custom-appassets.config.ts");
    } finally {
      if (prevAppAssets === undefined) delete process.env.APPASSETS_CONFIG;
      else process.env.APPASSETS_CONFIG = prevAppAssets;
    }
  });

  test("designPath always resolves appassets.design.json without legacy fallback", async () => {
    const { mkdir, writeFile, rm } = await import("node:fs/promises");
    const { designPath } = await import("./config.ts");
    const tmpDir = `/tmp/appassets-test-${Date.now()}`;
    await mkdir(tmpDir, { recursive: true });
    try {
      await writeFile(`${tmpDir}/legacy.design.json`, "{}");
      const resolved = designPath(`${tmpDir}/appassets.config.ts`);
      expect(resolved).toBe(`${tmpDir}/appassets.design.json`);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test("validateLayouts allows single screenshot when multi-device layout is active", async () => {
    const { validateLayouts } = await import("./config.ts");
    const cfg: any = {
      theme: { layout: "duo-tilt" },
      scenes: [
        {
          kind: "screenshot",
          id: "single",
          headline: { "en-US": "Single" },
        },
      ],
    };
    expect(() => validateLayouts(cfg)).not.toThrow();
  });
});

describe("Per-scene contrast discrepancy resolution", () => {
  test("flips dark text to light text on dark scene backgrounds", async () => {
    const { resolveCopyColors } = await import("./config.ts");
    const lightTheme: any = {
      background: "#FFFFFF",
      headlineColor: "#0E1B2A",
      subheadColor: "#5A6A7D",
    };

    // Dark background override
    const colors = resolveCopyColors(lightTheme, "#000000");
    expect(colors.headlineColor).toBe("#FFFFFF");
    expect(colors.subheadColor).toBe("#D9E1EA");
  });

  test("flips light text to dark text on light scene backgrounds", async () => {
    const { resolveCopyColors } = await import("./config.ts");
    const darkTheme: any = {
      background: "#121212",
      headlineColor: "#FFFFFF",
      subheadColor: "#D9E1EA",
    };

    // Light background override
    const colors = resolveCopyColors(darkTheme, "#F8FAFC");
    expect(colors.headlineColor).toBe("#0E1B2A");
    expect(colors.subheadColor).toBe("#5A6A7D");
  });

  test("preserves existing colors when contrast is already sufficient", async () => {
    const { resolveCopyColors } = await import("./config.ts");
    const lightTheme: any = {
      background: "#FFFFFF",
      headlineColor: "#0E1B2A",
      subheadColor: "#5A6A7D",
    };

    const colors = resolveCopyColors(lightTheme, "#F0F4F8");
    expect(colors.headlineColor).toBe("#0E1B2A");
    expect(colors.subheadColor).toBe("#5A6A7D");
  });

  test("computes luminance and flips text for layered aurora backgrounds", async () => {
    const { backgroundLuminance, resolveCopyColors } = await import("./config.ts");
    const auroraBg =
      "radial-gradient(circle at 30% 40%, rgba(34, 211, 238, 0.4) 0%, transparent 60%), #090A0F";
    const lum = backgroundLuminance(auroraBg);
    expect(lum).not.toBeNull();
    expect(lum!).toBeLessThan(0.1); // Deep dark obsidian

    const lightTheme: any = {
      background: "#FFFFFF",
      headlineColor: "#0E1B2A",
      subheadColor: "#5A6A7D",
    };
    const colors = resolveCopyColors(lightTheme, auroraBg);
    expect(colors.headlineColor).toBe("#FFFFFF");
    expect(colors.subheadColor).toBe("#D9E1EA");
  });

  test("applyDesign applies modern background options", async () => {
    const cfg = makeConfig();
    applyDesign(cfg, {
      backgroundPattern: "dot-grid",
      patternOpacity: 0.05,
      patternColor: "#FFFFFF",
      deviceBacklight: { enabled: true, color: "#22D3EE", intensity: 0.5 },
      panoramaMode: true,
    });
    expect(cfg.theme.backgroundPattern).toBe("dot-grid");
    expect(cfg.theme.patternOpacity).toBe(0.05);
    expect(cfg.theme.patternColor).toBe("#FFFFFF");
    expect(cfg.theme.deviceBacklight).toEqual({ enabled: true, color: "#22D3EE", intensity: 0.5 });
    expect(cfg.theme.panoramaMode).toBe(true);
  });

  test("applyDesign applies appInfo store identity overrides", () => {
    const cfg = makeConfig();
    cfg.locales = ["en-US", "es-ES"];
    applyDesign(cfg, {
      appInfo: {
        name: "SavvyDivvy",
        subtitle: "Track Your Finances",
        category: "Finance & Banking",
        developer: "Zunava Tech Solution",
        description: "All your income, expenses & balance in one place",
        icon: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      },
    });

    expect(cfg.store?.name).toBe("SavvyDivvy");
    expect(cfg.store?.category).toBe("Finance & Banking");
    expect(cfg.store?.developer).toBe("Zunava Tech Solution");
    expect(cfg.store?.subtitle?.["en-US"]).toBe("Track Your Finances");
    expect(cfg.store?.subtitle?.["es-ES"]).toBe("Track Your Finances");
    expect(cfg.store?.description?.["en-US"]).toBe(
      "All your income, expenses & balance in one place",
    );
    expect(cfg.store?.icon).toContain("data:image/png;base64");
  });

  test("applyDesign applies per-scene 2D and 3D frame overrides without clobbering global frame", () => {
    const cfg = makeConfig();
    applyDesign(cfg, {
      frame: "17-pro-silver",
      sceneFrames: {
        home: "17-pro-3d-titanium",
      },
    });
    expect("variant" in cfg.frame && cfg.frame.variant).toBe("17-pro-silver");
    expect((cfg.scenes[0] as any).frame).toBe("17-pro-3d-titanium");
    expect((cfg.scenes[1] as any).frame).toBeUndefined();

    // Clearing a single scene reverts it to global frame
    applyDesign(cfg, {
      sceneFrames: {
        home: "",
      },
    });
    expect((cfg.scenes[0] as any).frame).toBeUndefined();
  });
});
