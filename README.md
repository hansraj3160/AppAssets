# AppAssets: App Store & Google Play Screenshot Generator

AppAssets makes App Store and Google Play screenshots, promotional banners, and App Store preview videos for mobile apps.

Use it in two ways:
1. **Browser Editor (Zero Setup):** Open [AppAssets Studio](https://appassetstudio.com/) to import screenshots, customize 2D & 3D device frames, headlines, backgrounds, translations, badges, and export store-ready ZIP packages directly in your browser.
2. **Local CLI Built from Source:** Run automated [argent](https://github.com/software-mansion/argent) UI flows against iOS simulators or Android emulators, composite screenshots with `@napi-rs/canvas`, join preview clips with `ffmpeg`, and launch AppAssets Studio locally.

AppAssets is framework agnostic — it works identically for SwiftUI, UIKit, Jetpack Compose, Flutter, React Native, and Kotlin Multiplatform apps.

---

## Path 1: Browser Editor (`https://appassetstudio.com/`)

1. Visit **[https://appassetstudio.com/](https://appassetstudio.com/)**.
2. Drag and drop your app screenshots (or click **Import**).
3. Pick **iPhone**, **iPad**, or **Android**, customize 2D or 3D Titanium frames, templates, backgrounds, typography, badges, and localized copy.
4. Click **Export** to download your App Store & Google Play-ready ZIP archive.

---

## Path 2: Local CLI Built from Source

### Prerequisites

- [Bun](https://bun.sh/) `1.4.x` (and Node.js 20+ runtime compatibility)
- `ffmpeg` on `PATH` (`brew install ffmpeg` on macOS, `apt install ffmpeg` on Linux, `winget install ffmpeg` on Windows)
- **iOS captures:** macOS with Xcode & iOS Simulators
- **Android captures:** Android Emulator AVD (`pixel-10-pro` / Pixel 9 Pro `1280 x 2856` hardware profile; Linux hosts also need [argent Linux emulator prerequisites](https://github.com/software-mansion/argent#linux-host-extra-prerequisites-for-android-emulators))

### Build & Run from Source

```bash
git clone https://github.com/hansraj3160/AppAssets.git
cd AppAssets
bun install
bun run build
```

Run directly with Bun or link the compiled `appassets` CLI locally:

```bash
# Option A: Link the compiled `appassets` binary globally on your machine
npm link
appassets --help

# Option B: Run straight from the source checkout
APPASSETS_CONFIG=/path/to/appassets.config.ts bun run src/cli.ts studio
```

### Add the Coding Agent Skill

Point your agent directly at the local `skills/appassets` directory inside your AppAssets checkout (or copy/symlink `skills/appassets` into your agent's workspace skills folder, e.g. `.claude/skills/appassets`).

Ask from your app repo:

```text
create app store screenshots using appassets
```

---

## Workflow by Hand

Copy `appassets.config.example.ts` to `appassets.config.ts`. Point its scenes at argent flows in `.argent/flows`. Then run:

```bash
appassets doctor     # Check tools, simulators/emulators, and flows
appassets all        # Capture, frame, render preview video, manifest, and verify
appassets studio     # Preview and customize assets in the browser
```

Outputs are written under `out/screenshots/<device>/<locale>/` and `out/previews/<device>/<locale>/`:
- **iPhone:** `1320 x 2868` rendered base PNGs (packaged into App Store Connect `1206 x 2622` 6.3" slots in export ZIP) and `886 x 1920` H.264 preview video (`15–30s`).
- **iPad (`ipad-13`):** `2064 x 2752` PNGs and `1200 x 1600` preview video.
- **Google Play (`pixel-10-pro`):** `1080 x 1920` PNGs and portrait `1080 x 2400` promo video.

---

## Google Play

The `pixel-10-pro` device key renders Google Play phone screenshots (`1080 x 1920`) from the same scenes and argent flows. Reuse a running emulator or let `appassets` boot an AVD matching the Pixel 10 Pro / Pixel 9 Pro screen (`1280 x 2856`):

```ts
devices: ["iphone-6.9", "pixel-10-pro"],
android: {
  appPath: "/path/to/app-release.apk",
  applicationId: "com.example.app",
},
```

`appassets` frames Android tiles with the bundled Pixel 10 Pro bezel (override via `android.frame`).

---

## Design & Framing

Studio saves edits to `appassets.design.json` beside `appassets.config.ts`, keeping CLI exports and Studio previews identical. Supported config highlights:

- **`frame`:** 2D finishes (`17-pro-silver`, `17-pro-blue`, `17-pro-orange`), **3D perspective titanium mockups** (`17-pro-3d-titanium`, `17-pro-3d-titanium-left`), or a custom transparent bezel PNG; `theme.screenOnly: true` renders bare screens with soft shadows.
- **`theme.template`:** `editorial`, `showcase`, `magazine`, `storyboard`, `dynamic`, `app-launch`, `trio-flow`, `showcase-pro`, or a custom layout array from `src/layouts.ts`.
- **`theme.fontFamily`:** System stack or bundled WOFF2 / CJK fonts (`Merriweather`, `DM Mono`, `Lato`, `DM Sans`, `Montserrat`, `Noto Sans SC`).
- **`decorations`:** Corner badges or custom PNG sticker layers behind/over tiles.

---

## Environment Variables

- `APPASSETS_CONFIG` — Path to `appassets.config.ts` (defaults to `./appassets.config.ts`)
- `APPASSETS_ARGENT_BIN` — Explicit path to the `argent` CLI executable (defaults to bundled `@swmansion/argent`)
- `APPASSETS_FONT_CDN_BASE` / `APPASSETS_FONT_CACHE_DIR` — Optional CJK font CDN base URL and disk cache folder
- `GEMINI_API_KEY` — Optional key enabling Studio AI marketing copy generation

---

## Remarks & Dependencies

- Use Release builds for captures. Debug builds often display LogBox/dev banners on screenshots.
- Built on top of [`@swmansion/argent`](https://github.com/software-mansion/argent) for deterministic iOS/Android flow automation. See `LICENSE` and `assets/ATTRIBUTION.md` for copyright, CC BY 4.0 bezel frame credits, and OFL 1.1 font licenses.
