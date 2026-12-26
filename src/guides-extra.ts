import type { GuideArticleData } from "./guides-data.ts";

export const EXTRA_GUIDE_ARTICLES: GuideArticleData[] = [
  {
    slug: "play-store-screenshot-sizes",
    path: "/guides/play-store-screenshot-sizes",
    title: "Google Play Screenshot Sizes: Phone, Tablet & Feature Graphic (2026)",
    metaTitle: "Google Play Screenshot Sizes: Phone, Tablet & Feature Graphic (2026) | AppAssets Studio Guides",
    metaDescription:
      "Complete 2026 Google Play Console screenshot dimensions for Android phones, 7-inch and 10-inch tablets, 9:16 and 16:9 aspect ratio rules, and PNG export tips.",
    summary:
      "Exact Google Play Console pixel dimensions, minimum and maximum aspect ratios for phones and tablets, and formatting rules so Play Console accepts every upload.",
    category: "Google Play Console",
    readTime: "6 min read",
    publishedAt: "2026-12-26",
    updatedAt: "2026-12-26",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Export Google Play Phone & Tablet Screenshots Free",
    ctaBody:
      "Frame your Android captures inside a clean Pixel mockup in AppAssets Studio and export Play Console PNGs plus your 1024×500 Feature Graphic in one ZIP.",
    relatedSlugs: ["google-play-feature-graphic", "screenshot-rejection-reasons"],
    officialRefs: [
      {
        label: "Google Play Console — Add Preview Assets to Showcase Your App",
        url: "https://support.google.com/googleplay/android-developer/answer/9866151",
      },
    ],
    sections: [
      {
        heading: "How Google Play Console Validates Screenshot Dimensions",
        paragraphs: [
          "Unlike Apple App Store Connect—which enforces exact pixel dimensions per iPhone or iPad display class—Google Play Console validates screenshots using minimum edge lengths, maximum edge lengths, and aspect-ratio bounds. That flexibility makes it easier to upload captures from different Android emulators, yet many developers still hit console errors when uploading mismatched tablet crops or oversized 4K renders.",
          "Understanding Google Play's device buckets ensures your listing looks sharp across Android phones, foldables, 7-inch tablets, and 10-inch tablets without triggering quality warnings inside Play Console.",
        ],
        bullets: [
          "Minimum 2 screenshots required for Phone; up to 8 screenshots per device category.",
          "Accepted file formats: 24-bit PNG (no alpha transparency) or JPEG.",
          "Minimum dimension on any side: 320 px. Maximum dimension on any side: 3840 px.",
          "Maximum aspect ratio: the long side cannot exceed twice the short side (2:1 max, except specific 16:9 landscape promotions).",
        ],
      },
      {
        heading: "Google Play Phone, Tablet & Chromebook Size Table",
        paragraphs: [
          "Although Google Play accepts a range of resolutions, targeting standard 1080p or 1440p portrait dimensions gives you crisp typography on high-DPI OLED screens while keeping file sizes well under Play Console's 8 MB per-image ceiling.",
        ],
        table: {
          caption: "Recommended Google Play Console Screenshot Dimensions (2026)",
          headers: ["Device Category", "Recommended Portrait (px)", "Recommended Landscape (px)", "Slot Requirement"],
          rows: [
            ["Android Phone", "1080 × 1920 or 1290 × 2796 (9:16–9:19.5)", "1920 × 1080 (16:9)", "Mandatory (min 2, up to 8)"],
            ["7-inch Tablet", "1200 × 1920", "1920 × 1200", "Recommended for tablet badge"],
            ["10-inch Tablet", "1600 × 2560 or 2048 × 2732", "2560 × 1600", "Recommended for large screens"],
            ["Feature Graphic", "N/A (landscape only)", "1024 × 500", "Mandatory for every listing"],
            ["Chromebook / Desktop", "N/A (landscape preferred)", "1920 × 1080", "Optional (up to 8)"],
          ],
        },
        subsections: [
          {
            heading: "Why Portrait 9:16 Works Best for Phone Search Results",
            paragraphs: [
              "In Google Play mobile search results, portrait screenshots appear side-by-side in a horizontal strip directly beneath your app title and rating. Choosing a tall portrait ratio (such as 9:16 or 9:18) lets two or three cards sit comfortably in the viewport without forcing users to tap into your listing first.",
              "If you are publishing a landscape game or video editor, upload at least three 16:9 landscape screenshots (minimum 1080 px on the short side) so Google Play promotes your listing with large-format preview cards.",
            ],
          },
          {
            heading: "Phone vs. 7-Inch and 10-Inch Tablet Optimization",
            paragraphs: [
              "Google Play actively surfaces tablet-specific quality badges and ranking boosts when an app provides dedicated 7-inch and 10-inch tablet screenshots showing a responsive multi-column or expanded layout. Simply stretching a phone screenshot onto a tablet canvas is discouraged and can hurt your large-screen listing score.",
              "If you build with Flutter or Jetpack Compose, capture your app running on an Android Tablet emulator or reuse your iPad 13-inch UI layout framed cleanly for 10-inch tablets.",
            ],
          },
          {
            heading: "File Size, Compression, and Color Profile Checks",
            paragraphs: [
              "Google Play Console enforces an 8 MB maximum file size per screenshot, though aiming for 400 KB to 1.5 MB per PNG keeps your store page snappy on slower cellular connections. Stick to standard sRGB color profiles so gradients do not shift or band on mid-range Android LCD panels.",
              "Before uploading to Play Console, inspect every slide at 100% zoom and at 300px thumbnail width. Confirm that status bar icons (battery, clock, Wi-Fi) look clean and that no test account emails, debug ribbons, or cropped navigation labels appear near the bottom gesture bar.",
            ],
          },
        ],
      },
      {
        heading: "Play Console Rules for Device Frames, Captions & Transparency",
        paragraphs: [
          "Google Play allows framed device mockups, 3D perspectives, and marketing captions as long as the artwork accurately depicts your live application and avoids metadata policy violations:",
        ],
        bullets: [
          "Use Android or generic device frames on Google Play—never upload iPhone bezels with a Dynamic Island to Play Console.",
          "Strip alpha channels completely before upload; export 24-bit RGB PNGs or flattened JPEGs.",
          "Avoid adding 'Free', 'Best App', '#1', or star-rating graphics inside screenshots—Play Console rejects promotional superlatives.",
          "Keep caption text short (3–6 words) with strong contrast so headlines remain readable inside compact mobile search carousels.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the best pixel resolution for Google Play phone screenshots?",
        answer:
          "1080 × 1920 px (9:16) or 1206 × 2622 / 1290 × 2796 px (for tall Pixel mockups) gives sharp text on modern Android displays while staying safely inside Play Console's 320–3840 px bounds.",
      },
      {
        question: "How many screenshots do I need for Google Play Console?",
        answer:
          "Google Play requires at least 2 phone screenshots (and up to 8). Uploading 5 to 8 well-sequenced screenshots gives users a complete tour of your core features.",
      },
      {
        question: "Are tablet screenshots mandatory on Google Play?",
        answer:
          "They are optional unless your app specifically targets Google Play's tablet catalog or large-screen promotion programs, though uploading 7-inch and 10-inch captures improves tablet discovery.",
      },
      {
        question: "Can I use PNG screenshots exported from AppAssets Studio directly in Play Console?",
        answer:
          "Yes. AppAssets Studio exports opaque 24-bit RGB PNGs inside organized GooglePlay/ folders alongside your 1024×500 Feature Graphic and 512×512 store icon.",
      },
    ],
  },
  {
    slug: "app-store-preview-video",
    path: "/guides/app-store-preview-video",
    title: "App Store Preview Video Specs: Dimensions, Lengths & Rejection Fixes",
    metaTitle: "App Store Preview Video Specs: Dimensions, Lengths & Rejection Fixes | AppAssets Studio Guides",
    metaDescription:
      "Official Apple App Store Preview video requirements: 15–30 second length, 30 fps H.264/ProRes encoding, poster frame rules, and common App Review rejections.",
    summary:
      "Apple App Store Preview video dimensions, duration limits (15–30 seconds), audio rules, poster frame selection, and how to avoid Guideline 2.3 rejections.",
    category: "App Store Connect",
    readTime: "6 min read",
    publishedAt: "2026-12-26",
    updatedAt: "2026-12-26",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Pair Your Preview Video With Crisp Framed Screenshots",
    ctaBody:
      "Even with an App Preview video, slides 2–10 remain static screenshots. Design matching, high-contrast App Store cards in AppAssets Studio in minutes.",
    relatedSlugs: ["app-store-screenshot-sizes", "screenshot-rejection-reasons"],
    officialRefs: [
      {
        label: "Apple App Store Connect — App Preview Specifications",
        url: "https://developer.apple.com/help/app-store-connect/reference/app-preview-specifications",
      },
    ],
    sections: [
      {
        heading: "How App Store Preview Videos Work in Search & Product Pages",
        paragraphs: [
          "An App Preview is a short, 15-to-30-second video clip uploaded to App Store Connect that auto-plays muted inside search results and on your App Store product page. When well executed, a preview video demonstrates real-time animations, gestures, and tactile responsiveness that static screenshots cannot convey on their own.",
          "However, Apple enforces stricter editorial and technical rules on App Previews than on static screenshots. A single frame showing a finger-tap animation overlay or an off-device lifestyle clip can trigger an App Review rejection.",
        ],
        bullets: [
          "Up to 3 App Preview videos per localization and display class (counting toward the 10-slot media limit).",
          "Duration: minimum 15 seconds, maximum 30 seconds.",
          "Frame rate: maximum 30 frames per second (fps).",
          "Video codec: H.264 or Apple ProRes 422 (HQ) inside an .mov, .mp4, or .m4v container.",
          "Audio: 44.1 kHz AAC stereo (optional, muted by default in App Store auto-play).",
        ],
      },
      {
        heading: "Official App Preview Resolutions & Container Formats",
        paragraphs: [
          "App Preview dimensions match the portrait or landscape orientation of the display class you upload to. Uploading a portrait video into a portrait slot keeps your search-result card aligned with the static screenshots beside it.",
        ],
        table: {
          caption: "Apple App Store Connect App Preview Video Specifications",
          headers: ["Display Class", "Portrait (px)", "Landscape (px)", "Duration & Max Size"],
          rows: [
            ["iPhone 6.9\" / 6.7\"", "886 × 1920", "1920 × 886", "15–30 sec · max 500 MB"],
            ["iPhone 6.5\"", "886 × 1920", "1920 × 886", "15–30 sec · max 500 MB"],
            ["iPhone 5.5\"", "1080 × 1920", "1920 × 1080", "15–30 sec · max 500 MB"],
            ["iPad 13\" / 12.9\"", "1200 × 1600", "1600 × 1200", "15–30 sec · max 500 MB"],
          ],
        },
        subsections: [
          {
            heading: "Choosing the Right Poster Frame",
            paragraphs: [
              "Before auto-play starts—and on devices with Low Power Mode or 'Auto-Play Video Previews' disabled—App Store Connect displays your selected poster frame. Pick a frame from the video that clearly shows your core UI with zero motion blur or mid-transition fade.",
            ],
          },
          {
            heading: "Capturing Clean Footage Directly From a Real Device or Simulator",
            paragraphs: [
              "For silky-smooth UI footage, record on a physical iPhone connected via USB-C using QuickTime Player's Movie Recording source or capture deterministic flows using `xcrun simctl io booted recordVideo` on macOS. Trim out any app-launch splash screen so the very first second already shows interactive UI.",
              "When editing your recording, keep transitions calm and deliberate—hold each screen for 2 to 3 seconds so viewers can read labels without pausing. If you add short callout captions at the top or bottom, keep them concise, descriptive, and strictly tied to the workflow visible on screen rather than promotional slogans.",
            ],
          },
          {
            heading: "Audio Mixing, Auto-Play Behavior, and File Encoding",
            paragraphs: [
              "Because App Store search auto-plays previews muted by default, your video must tell a complete story purely through visuals. If you include subtle background music or UI sound effects, encode audio as 44.1 kHz stereo AAC and normalize loudness so viewers who tap to unmute are not startled by clipping.",
              "Export final renders at constant 30 fps (never variable frame rate from screen-capture utilities) using H.264 High Profile and test playback on both light and dark App Store backgrounds before uploading to App Store Connect.",
            ],
          },
        ],
      },
      {
        heading: "Top Reasons Apple Rejects App Preview Videos",
        paragraphs: [
          "Apple's App Preview guidelines prohibit anything outside authentic in-app screen recordings plus minimal clarifying captions:",
        ],
        bullets: [
          "Live-action hands or lifestyle footage: Showing someone holding an iPhone or filming over the shoulder is rejected—stay inside the screen.",
          "Exceeding the 15–30 second window: Videos under 15.0 seconds or over 30.0 seconds fail automated processing in App Store Connect.",
          "Unreadable fast cuts: Switching screens every 0.8 seconds makes it impossible for users to follow what your app does without sound.",
          "Promotional pricing or time-limited badges: Avoid '50% Off Today' overlays inside video titles.",
        ],
      },
    ],
    faqs: [
      {
        question: "Do I need an App Preview video to get approved on the App Store?",
        answer:
          "No. App Preview videos are completely optional; clean static screenshots alone are accepted for all app categories.",
      },
      {
        question: "Why does App Store Connect say my MP4 dimensions are invalid for 6.9-inch iPhone?",
        answer:
          "Apple expects 886 × 1920 px (or 1920 × 886 landscape) at ≤30 fps for modern tall iPhones, not raw 1320 × 2868 screenshot resolution.",
      },
      {
        question: "Can I add background music or voiceover?",
        answer:
          "Yes, using 44.1 kHz AAC stereo audio, though remember that App Store search auto-plays videos muted—so visual captions matter more than voiceover.",
      },
      {
        question: "Should my first slot be a video or a static screenshot?",
        answer:
          "If you only have a slow-paced app or haven't recorded 60fps UI footage, a bold static hero screenshot often converts cleaner and loads faster than a compressed video.",
      },
    ],
  },
  {
    slug: "localize-app-screenshots",
    path: "/guides/localize-app-screenshots",
    title: "How to Localize App Store & Play Store Screenshots (Complete Workflow)",
    metaTitle: "How to Localize App Store & Play Store Screenshots (Workflow) | AppAssets Studio Guides",
    metaDescription:
      "Guide to localizing App Store and Google Play screenshots across languages, handling CJK fonts and RTL Arabic/Hebrew layouts, and exporting per-locale ZIPs.",
    summary:
      "How to translate screenshot headlines, handle CJK and RTL (Arabic/Hebrew) typography cleanly, and export localized App Store and Google Play folders without rebuilding layouts.",
    category: "Localization & ASO",
    readTime: "6 min read",
    publishedAt: "2026-12-26",
    updatedAt: "2026-12-26",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Localize & Export Multiple Store Languages in One Click",
    ctaBody:
      "Manage English, Spanish, Japanese, Chinese, Arabic, and European locales inside AppAssets Studio with automatic RTL support and bundled CJK typography.",
    relatedSlugs: ["aso-screenshot-tips", "flutter-app-screenshots-free"],
    sections: [
      {
        heading: "Why Localized Screenshots Unlock International App Installs",
        paragraphs: [
          "Translating your app binary and store description is only half of international ASO. When a user in Tokyo, Berlin, or Riyadh searches the App Store or Google Play, they see your screenshot headlines before reading a single sentence of your app description. If those captions are still in English, users often assume the app itself is not localized.",
          "The good news is you do not always have to re-capture raw simulator screens for twenty languages on day one. Starting with localized marketing headlines and subheads over clean, visual UI captures already gives international visitors immediate clarity.",
        ],
      },
      {
        heading: "Priority Languages & Typography Considerations",
        paragraphs: [
          "When planning your first localization wave, consider how different scripts affect line wrapping, font weight, and layout direction:",
        ],
        table: {
          caption: "Localization Typography & Layout Matrix",
          headers: ["Language Group", "Script / Direction", "Key Screenshot Considerations"],
          rows: [
            ["English, French, Spanish, Portuguese", "Latin · LTR", "German & Spanish strings expand longer than English—allow 20–30% extra line room"],
            ["German, Dutch, Polish", "Latin · LTR", "Long compound nouns may wrap to 3 lines unless font scale is balanced"],
            ["Japanese, Simplified Chinese, Korean", "CJK · LTR", "Requires dedicated CJK font fallback (such as Noto Sans SC/JP) to avoid missing glyphs"],
            ["Arabic, Hebrew", "RTL", "Text alignment flips right-to-left; keep device mockups balanced around RTL reading order"],
          ],
        },
        subsections: [
          {
            heading: "Handling CJK and RTL Scripts Without Broken Boxes",
            paragraphs: [
              "A common mistake in browser-based and CLI screenshot generators is rendering Japanese, Chinese, or Arabic headlines with a Latin-only font, producing blank tofu boxes (`□□□`) or mismatched fallback glyphs in the exported PNG.",
              "Always ensure your rendering pipeline loads CJK-capable fonts (such as Noto Sans SC) and explicitly sets RTL text direction for `ar` and `he` locales before slicing final store PNGs.",
            ],
          },
          {
            heading: "When Should You Capture Localized In-App Screens Too?",
            paragraphs: [
              "For your top two or three revenue markets (for example US English, Japanese, and Spanish), capturing the actual localized app UI adds an extra layer of trust—especially in finance, health, and education apps where labels inside charts or buttons matter.",
              "In Flutter or React Native, you can switch the simulator locale temporarily, seed culturally appropriate demo items (such as local currency symbols like €, ¥, or £), and capture clean PNGs for those flagship markets while keeping English UI captures paired with translated captions for secondary regions.",
            ],
          },
          {
            heading: "Checking Line Length, RTL Alignment, and Store Metadata Parity",
            paragraphs: [
              "Before exporting, inspect every enabled language in your Studio preview strip. Short 3–5 word English headlines often expand to 7–9 words in German, French, or Russian. Adjusting global font scale slightly or shortening phrasing keeps headlines to two crisp lines without colliding with the top bezel of your device mockup.",
              "Always verify that the store language code matches your screenshot copy—uploading untranslated English captions under a Japanese or Arabic localization slot is a common App Review metadata rejection trigger.",
            ],
          },
        ],
      },
      {
        heading: "Clean 4-Step Workflow to Export Multi-Locale Store Assets",
        bullets: [
          "1. Finalize your master English slide sequence, frame styles, and concise 3–5 word headlines first.",
          "2. Open the Locale Manager in AppAssets Studio and enable your target App Store & Play Store locales.",
          "3. Enter concise, natural translations per slide (or generate localized drafts and review with a native speaker) and verify line wrapping in the preview strip.",
          "4. Export one unified ZIP—AppAssets Studio organizes output into separate locale folders (`en-US/`, `es-ES/`, `ja/`, `ar/`) ready for App Store Connect and Google Play Console.",
        ],
        paragraphs: [
          "Keeping a single layout configuration across all locales means any future color or device-frame update propagates to every language simultaneously.",
        ],
      },
    ],
    faqs: [
      {
        question: "Do I have to capture new raw app screenshots for every language?",
        answer:
          "Not necessarily. Localizing your headline and subhead captions first is a fast, high-impact starting point; you can add localized UI captures later for your highest-performing markets.",
      },
      {
        question: "How does AppAssets Studio handle Arabic (ar) and Hebrew (he) screenshots?",
        answer:
          "AppAssets Studio detects RTL locales automatically and adjusts text alignment and layout flow so Arabic and Hebrew headlines render cleanly.",
      },
      {
        question: "Why do German and Spanish screenshot headlines often clip?",
        answer:
          "German and Spanish phrases are typically longer than English equivalents. Testing those locales in the Studio canvas and keeping headlines concise prevents overflow.",
      },
      {
        question: "Are localized screenshots organized separately on export?",
        answer:
          "Yes. Exported ZIPs create clean per-locale subdirectories inside each device folder so uploading to App Store Connect or Play Console stays organized.",
      },
    ],
  },
  {
    slug: "aso-screenshot-tips",
    path: "/guides/aso-screenshot-tips",
    title: "ASO Screenshot Tips: Captions, First 3 Slides & A/B Testing",
    metaTitle: "ASO Screenshot Tips: Captions, First 3 Slides & A/B Testing | AppAssets Studio Guides",
    metaDescription:
      "App Store Optimization (ASO) tips for mobile screenshots: structuring your first 3 slides, writing scannable benefit captions, and running store A/B tests.",
    summary:
      "Practical ASO principles for mobile app screenshots: how to structure slides 1–3, write scannable benefit headlines, use 2D/3D visual hierarchy, and run A/B experiments.",
    category: "App Store Optimization",
    readTime: "6 min read",
    publishedAt: "2026-12-26",
    updatedAt: "2026-12-26",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Test New Screenshot Layouts in AppAssets Studio",
    ctaBody:
      "Switch between Single Focus, Duo Overlap, Trio Story, and Panorama layouts in one click to create clean A/B test variants for App Store PPO and Play Store Experiments.",
    relatedSlugs: ["localize-app-screenshots", "google-play-feature-graphic"],
    sections: [
      {
        heading: "Why the First 3 Screenshots Decide Most Store Conversions",
        paragraphs: [
          "When someone searches for an app on the App Store or Google Play, they rarely open the full gallery right away. Most users decide whether an app solves their problem from the first few screenshots visible directly inside search results.",
          "Treating those opening three cards as a cohesive three-panel billboard—rather than a random dump of raw settings and login screens—is one of the highest-leverage improvements an indie developer or product team can make.",
        ],
      },
      {
        heading: "Structuring a High-Converting 5-Slide Story Arc",
        paragraphs: [
          "Every screenshot slot should earn its place by answering one clear question for a prospective user:",
        ],
        table: {
          caption: "Recommended 5-Slide App Store & Play Store Story Structure",
          headers: ["Slide", "Job in the Funnel", "Best Layout Style"],
          rows: [
            ["Slide 1", "Core promise & hero workflow ('Track Shared Expenses Fast')", "Single Focus Hero or 3D Perspective"],
            ["Slide 2", "Primary differentiator or automation benefit", "Duo Overlap or Tilted 3D"],
            ["Slide 3", "Visual payoff (charts, widgets, dark mode, insights)", "Panorama Multi-Span or Floating Callout"],
            ["Slide 4", "Organization, sync, privacy, or offline capability", "2D Clean Frame + Badge Pill"],
            ["Slide 5", "Workflow completeness or cross-device polish", "Trio Story or Bottom Sheet"],
          ],
        },
        subsections: [
          {
            heading: "Write Benefits, Not Feature Labels",
            paragraphs: [
              "Compare two headlines: 'Expense Dashboard' versus 'Split Bills in Seconds'. The first merely names a screen the user can already see; the second communicates the outcome the user actually wants. Keep headlines to 3–5 punchy words and use a smaller subhead line only when needed for clarity.",
            ],
          },
          {
            heading: "Visual Hierarchy, Contrast & Restraint",
            paragraphs: [
              "Avoid cramming five badges, two arrows, and a paragraph onto every slide. Strong contrast between your background and headline text, generous padding around the device frame, and consistent color rhythm across slides make your listing look trustworthy at thumbnail size.",
              "Check how your first three slides read side-by-side at mobile search scale (~140px card width). Using a panoramic background gradient or a Duo/Trio multi-phone composition creates visual momentum that encourages users to swipe right through the rest of your story.",
            ],
          },
          {
            heading: "Common ASO Screenshot Traps to Avoid",
            paragraphs: [
              "Do not waste slide #1 on a splash logo, welcome screen, or generic 'Sign Up with Google' modal—prospective users want proof of what your app looks like once they are inside. Similarly, avoid copying competitor color schemes blindly; pick high-contrast palettes that match your own app UI and brand icon so your search listing feels cohesive.",
              "Finally, refresh your screenshots whenever you ship a major UI redesign. Outdated navigation bars or deprecated iOS/Android chrome quickly erode user trust and can trigger metadata inaccuracy warnings during App Review.",
            ],
          },
        ],
      },
      {
        heading: "Running Store Listing A/B Tests (PPO & Google Play Experiments)",
        paragraphs: [
          "Both Apple and Google provide built-in tools to test screenshot hypotheses without third-party SDKs: Apple Product Page Optimization (PPO) on App Store Connect and Store Listing Experiments on Google Play Console.",
        ],
        bullets: [
          "Test one big variable at a time: for example, light vs. dark background theme, 2D vs. 3D perspective frames, or benefit-first vs. UI-zoomed slide #1.",
          "Let experiments run for at least 7–14 days so weekday and weekend search traffic balances out.",
          "Export clean variant sets by duplicating your project config or Brand Kit preset in AppAssets Studio.",
        ],
      },
    ],
    faqs: [
      {
        question: "Should my first screenshot show a login or onboarding screen?",
        answer:
          "Almost never. Lead with your app's core interactive screen—the dashboard, map, tracker, or editor users actually came to use.",
      },
      {
        question: "Do 3D device frames convert better than flat 2D frames?",
        answer:
          "3D perspective frames add visual energy on slides 1 and 2, while upright 2D frames keep dense tables or charts crisp and easy to read. Mixing 2D and 3D across a strip often gives the best balance.",
      },
      {
        question: "How big should screenshot caption text be?",
        answer:
          "Large enough to read comfortably when the screenshot card is shrunk to ~140px wide in mobile search results—usually 2 lines maximum.",
      },
      {
        question: "How can I quickly create A/B test screenshot sets?",
        answer:
          "Use AppAssets Studio's Theme Presets and Frame Switcher to export Variant A and Variant B ZIPs in seconds without redesigning your layout.",
      },
    ],
  },
  {
    slug: "ipad-screenshot-sizes",
    path: "/guides/ipad-screenshot-sizes",
    title: "iPad Screenshot Sizes for App Store Connect (13-Inch & 11-Inch)",
    metaTitle: "iPad Screenshot Sizes for App Store Connect (13-Inch & 11-Inch) | AppAssets Studio Guides",
    metaDescription:
      "2026 App Store Connect guide for iPad screenshot sizes: mandatory 13-inch (2064x2752), 12.9-inch, and 11-inch dimensions, universal rules, and orientations.",
    summary:
      "When iPad screenshots are required in App Store Connect, exact 13-inch (2064×2752) and 11-inch dimensions, and how to frame iPad captures cleanly.",
    category: "App Store Connect",
    readTime: "5 min read",
    publishedAt: "2026-12-26",
    updatedAt: "2026-12-26",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Frame & Export 13-Inch iPad Screenshots in Browser",
    ctaBody:
      "Switch to the iPad tab in AppAssets Studio to wrap your simulator captures in 2D or 3D iPad 13-inch bezels and export exact 2064×2752 RGB PNGs.",
    relatedSlugs: ["app-store-screenshot-sizes", "flutter-app-screenshots-free"],
    officialRefs: [
      {
        label: "Apple App Store Connect — iPad Screenshot Specifications",
        url: "https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications",
      },
    ],
    sections: [
      {
        heading: "When Does App Store Connect Require iPad Screenshots?",
        paragraphs: [
          "If your iOS binary lists iPad under Supported Destinations in Xcode (which is the default for most new Flutter, SwiftUI, and React Native templates), App Store Connect requires at least one iPad screenshot set before you can submit for review—even if most of your users are on iPhone.",
          "If your app is strictly designed for iPhone only, unchecking iPad in Xcode's Deployment Info removes the iPad screenshot requirement completely. Otherwise, uploading a clean 13-inch iPad set covers all iPad screen sizes automatically.",
        ],
      },
      {
        heading: "Official iPad Screenshot Dimensions (2026)",
        paragraphs: [
          "Apple accepts either the newer M4 iPad Pro 13-inch resolution (2064 × 2752) or the classic 12.9-inch 4:3 resolution (2048 × 2732) as the primary iPad display slot:",
        ],
        table: {
          caption: "Apple App Store Connect iPad Screenshot Resolutions",
          headers: ["iPad Display Class", "Portrait (px)", "Landscape (px)", "Requirement"],
          rows: [
            ["iPad 13\" (M4 Pro / Air)", "2064 × 2752", "2752 × 2064", "Primary Mandatory (if iPad supported)"],
            ["iPad 12.9\" (3rd–6th gen)", "2048 × 2732", "2732 × 2048", "Accepted Primary Equivalent"],
            ["iPad 11\" (Pro / Air)", "1668 × 2388 or 1488 × 2266", "2388 × 1668 or 2266 × 1488", "Optional (auto-scaled from 13\")"],
            ["iPad 10.5\" / 9.7\" (legacy)", "1668 × 2224 / 1536 × 2048", "2224 × 1668 / 2048 × 1536", "Optional (auto-scaled)"],
          ],
        },
        subsections: [
          {
            heading: "Portrait vs. Landscape for iPad Apps",
            paragraphs: [
              "Choose the orientation that reflects how people actually hold your app on an iPad. Split-view productivity tools, drawing canvases, and dashboards often shine in landscape (2752 × 2064), whereas reading apps, habit trackers, and mobile-first utilities stay crisp in portrait (2064 × 2752).",
            ],
          },
          {
            heading: "Avoiding Stretched iPhone Layouts on iPad",
            paragraphs: [
              "App Review occasionally flags iPad screenshots that look like unadapted phone layouts with giant empty margins. Using responsive padding, multi-column cards, or navigation rails in your iPad simulator capture makes your screenshots look genuinely native to iPadOS.",
              "When framing iPad captures, keep headlines concise at the top or bottom edge so the wider 4:3 tablet screen stays the hero. If you use AppAssets Studio's Sync to Android/iPad feature, double-check that you swap in genuine iPad simulator captures rather than leaving narrow phone UI inside a tablet bezel.",
            ],
          },
          {
            heading: "PNG Alpha Rules & Universal App Submission Checklist",
            paragraphs: [
              "Just like iPhone screenshots, iPad assets uploaded to App Store Connect must be 24-bit RGB PNGs (color type 2) or flattened JPEGs with zero alpha transparency. Uploading an RGBA PNG—even with a solid gradient background—triggers an immediate 'Images cannot contain alpha channels' error.",
              "Before clicking Submit for Review, confirm that your iPad 13-inch folder contains 3 to 8 crisp 2064 × 2752 (or 2752 × 2064 landscape) slides, clean status bar time (9:41), and localized copy matching every active iPhone storefront language.",
            ],
          },
        ],
      },
      {
        heading: "Framing & Exporting iPad Assets Without Manual Resizing",
        bullets: [
          "Capture directly from the 'iPad Pro 13-inch (M4)' Simulator in Xcode (`Cmd + S`) so UI proportions match the 4:3 frame natively.",
          "Import your captures into the iPad tab in AppAssets Studio (or use Sync to Android/iPad to copy your headline story across).",
          "Use 2D or 3D iPad frames and export—AppAssets Studio emits opaque 24-bit RGB PNGs at exactly 2064 × 2752 inside `AppStore/iPad-13/`.",
        ],
        paragraphs: [
          "Because iPad screenshots share your global theme, font family, and localization matrix, keeping iPhone and iPad assets visually aligned takes only a few extra clicks.",
        ],
      },
    ],
    faqs: [
      {
        question: "Do I need both 13-inch and 11-inch iPad screenshots?",
        answer:
          "No. Uploading the 13-inch (2064 × 2752) set automatically scales down for 11-inch and smaller iPads in App Store Connect.",
      },
      {
        question: "Can I reuse iPhone screenshots for the iPad slot?",
        answer:
          "No—App Store Connect rejects phone-aspect-ratio images in the iPad slot, and Apple expects genuine iPad UI captures framed appropriately.",
      },
      {
        question: "Why does AppAssets Studio export 2064×2752 instead of 2048×2732?",
        answer:
          "2064 × 2752 is Apple's current flagship 13-inch iPad Pro resolution and satisfies the primary 13-inch display requirement in App Store Connect.",
      },
      {
        question: "What if my app is iPhone-only?",
        answer:
          "Uncheck iPad under Supported Destinations in Xcode and deselect iPad in AppAssets Studio's export options before downloading your ZIP.",
      },
    ],
  },
];
