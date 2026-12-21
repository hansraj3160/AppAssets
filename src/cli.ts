#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { capture } from "./capture.ts";
import {
  applyDesign,
  type FrameVariant,
  type LoadedConfig,
  loadConfig,
  validateLayouts,
} from "./config.ts";
import * as device from "./device.ts";
import { doctor } from "./doctor.ts";
import { FONT_KEYS, fontStack } from "./fonts.ts";
import { LAYOUT_KEYS, type LayoutKey, TEMPLATE_KEYS } from "./layouts.ts";
import { writeManifest } from "./manifest.ts";
import { renderPreview, renderScreenshots, verify } from "./render.ts";
import { FlowFailure, repairBrief } from "./repair.ts";
import type { DeviceKey } from "./specs.ts";
import { openInBrowser, serveStudio, studioPaths } from "./studio-server.ts";

const USAGE = `
AppAssets - App Store screenshots and previews, driven by argent

  appassets doctor     Check the toolchain, simulators, flags and flows
  appassets capture    Replay every scene flow and save raw captures
  appassets frame      Composite raw screenshots into framed, captioned PNGs
  appassets preview    Join the raw clips into the preview video (App Store upload; YouTube for Play)
  appassets verify     Check finished assets against the store spec tables
  appassets manifest   Write out/store.json for the studio app
  appassets studio     Serve the studio at http://localhost:4321 (--port <n>, --no-open)
  appassets all        capture -> frame -> preview -> manifest -> verify
  appassets version    Print the installed AppAssets version (-v, --version)

Options
  --config <path>   Config file (default ./appassets.config.ts)
  --device <key>    Only this device key (default: every device in the config)
  --locale <code>   Only this locale (default: every locale in the config)
  --background <css>  Override theme.background for this run (also clears per-scene backgrounds); "transparent" keeps alpha
  --frame <variant>   Override the screenshot bezel variant for this run (17-pro-silver | 17-pro-blue | 17-pro-orange)
  --font <key>        Override theme.fontFamily for this run (system | ${FONT_KEYS.join(" | ")})
  --font-size-scale <scale> Override theme.fontSizeScale multiplier for this run
  --template <key>    Override theme.template for this run (${TEMPLATE_KEYS.join(" | ")}; "none" for one layout)
  --layout <key>      Override theme.layout for this run (${LAYOUT_KEYS.join(" | ")})
  --screen-only       Render bare screens with no bezel for this run
`;

async function main() {
  const argv = process.argv.slice(2);
  const command = argv[0];
  const opt = (name: string) => {
    const i = argv.indexOf(`--${name}`);
    return i === -1 ? undefined : argv[i + 1];
  };

  if (!command || command === "help" || command === "--help") {
    console.log(USAGE);
    return 0;
  }

  if (command === "version" || command === "-v" || command === "--version") {
    console.log(packageVersion());
    return 0;
  }

  const cfg = await loadConfig(opt("config") ? resolve(process.cwd(), opt("config")!) : undefined);

  // One-run overrides on top of the config and appassets.design.json (the
  // studio's saved choices). Copy a value into the config to keep it.
  const font = opt("font");
  const fontSizeScale = opt("font-size-scale");
  const deviceScaleOpt = opt("device-scale");
  const deviceRotateOpt = opt("device-rotate");
  const sceneFrameArg = opt("scene-frame");
  let cliSceneFrames: Record<string, FrameVariant> | undefined;
  if (sceneFrameArg) {
    const eq = sceneFrameArg.indexOf("=");
    if (eq > 0) {
      cliSceneFrames = {
        [sceneFrameArg.slice(0, eq)]: sceneFrameArg.slice(eq + 1) as FrameVariant,
      };
    }
  }
  const sceneTransformArg = opt("scene-transform");
  let cliSceneTransforms:
    | Record<string, { scale?: number; rotate?: number; offsetX?: number; offsetY?: number }>
    | undefined;
  if (sceneTransformArg) {
    const eq = sceneTransformArg.indexOf("=");
    if (eq > 0) {
      const sid = sceneTransformArg.slice(0, eq);
      const [sStr, rStr, oxStr, oyStr] = sceneTransformArg.slice(eq + 1).split(",");
      cliSceneTransforms = {
        [sid]: {
          ...(sStr ? { scale: Number(sStr) } : {}),
          ...(rStr ? { rotate: Number(rStr) } : {}),
          ...(oxStr ? { offsetX: Number(oxStr) } : {}),
          ...(oyStr ? { offsetY: Number(oyStr) } : {}),
        },
      };
    }
  }
  applyDesign(cfg, {
    background: opt("background"),
    frame: opt("frame") as FrameVariant | undefined,
    sceneFrames: cliSceneFrames,
    deviceScale: deviceScaleOpt !== undefined ? Number(deviceScaleOpt) : undefined,
    deviceRotate: deviceRotateOpt !== undefined ? Number(deviceRotateOpt) : undefined,
    sceneTransforms: cliSceneTransforms,
    fontFamily: font ? fontStack(font) : undefined, // throws on an unknown key
    template: opt("template") === "none" ? "" : opt("template"),
    layout: opt("layout") as LayoutKey | undefined,
    screenOnly: argv.includes("--screen-only") ? true : undefined,
    fontSizeScale: fontSizeScale ? Number(fontSizeScale) : undefined,
  });
  validateLayouts(cfg);

  const devices = (opt("device") ? [opt("device") as DeviceKey] : cfg.devices) as DeviceKey[];
  const locales = opt("locale") ? [opt("locale")!] : cfg.locales;

  switch (command) {
    case "doctor":
      return (await doctor(cfg)) ? 0 : 1;

    case "capture":
      await runCapture(cfg, devices);
      return 0;

    case "frame":
      for (const d of devices) for (const l of locales) await renderScreenshots(cfg, d, l);
      return 0;

    case "preview":
      for (const d of devices) for (const l of locales) await renderPreview(cfg, d, l);
      return 0;

    case "verify":
      return (await verifyAll(cfg, devices, locales)) ? 0 : 1;

    case "manifest":
      console.log(await writeManifest(cfg));
      return 0;

    case "studio": {
      await writeManifest(cfg);
      const url = await serveStudio(
        {
          paths: studioPaths(cfg.configPath),
          cli: [process.execPath, fileURLToPath(import.meta.url)],
        },
        opt("port") ? Number(opt("port")) : Number(process.env.PORT) || 3000,
        opt("host") || process.env.HOST || "0.0.0.0",
      );
      console.log(`studio  ${url}`);
      if (!argv.includes("--no-open")) await openInBrowser(url);
      return new Promise<number>(() => {}); // serve until killed
    }

    case "all": {
      if (!(await doctor(cfg))) return 1;
      await runCapture(cfg, devices);
      for (const d of devices) {
        for (const l of locales) {
          await renderScreenshots(cfg, d, l);
          await renderPreview(cfg, d, l);
        }
      }
      await writeManifest(cfg);
      console.log("\nverify");
      return (await verifyAll(cfg, devices, locales)) ? 0 : 1;
    }

    default:
      console.error(`Unknown command "${command}"\n${USAGE}`);
      return 1;
  }
}

// Works from both src/cli.ts and the bundled dist/cli.js: package.json is one
// directory up from either.
function packageVersion(): string {
  const pkg = new URL("../package.json", import.meta.url);
  return JSON.parse(readFileSync(pkg, "utf8")).version;
}

async function runCapture(cfg: LoadedConfig, devices: DeviceKey[]) {
  for (const d of devices) {
    const udid = await device.resolveUdid(d);
    try {
      await capture(cfg, d);
    } finally {
      // Leave the device as it was found; a pinned status bar is sticky.
      await device.clearStatusBar(d, udid);
    }
  }
}

async function verifyAll(cfg: LoadedConfig, devices: DeviceKey[], locales: string[]) {
  let ok = true;
  for (const d of devices) for (const l of locales) ok = (await verify(cfg, d, l)) && ok;
  return ok;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    if (err instanceof FlowFailure) {
      console.error(repairBrief(err));
      process.exit(2);
    }
    console.error(`\n${err instanceof Error ? err.message : err}\n`);
    process.exit(1);
  });
