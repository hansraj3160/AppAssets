import { EXTRA_GUIDE_ARTICLES } from "./guides-extra.ts";

export type GuideSlug =
  | "app-store-screenshot-sizes"
  | "google-play-feature-graphic"
  | "app-icon-sizes"
  | "screenshot-rejection-reasons"
  | "flutter-app-screenshots-free"
  | "play-store-screenshot-sizes"
  | "app-store-preview-video"
  | "localize-app-screenshots"
  | "aso-screenshot-tips"
  | "ipad-screenshot-sizes";

export interface GuideTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface GuideSubsection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: GuideTable;
  subsections?: GuideSubsection[];
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideOfficialRef {
  label: string;
  url: string;
}

export interface GuideArticleData {
  slug: GuideSlug;
  path: `/guides/${GuideSlug}`;
  title: string;
  metaTitle: string;
  metaDescription: string;
  summary: string;
  category: string;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  author: string;
  ctaTitle: string;
  ctaBody: string;
  relatedSlugs: [GuideSlug, GuideSlug];
  officialRefs?: GuideOfficialRef[];
  sections: GuideSection[];
  faqs: GuideFaq[];
}

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
  ogType: "website" | "article";
}

export const SITE_ORIGIN = "https://appassetstudio.com";

export const ROUTE_SEO_META: Record<string, RouteSeoMeta> = {
  "/": {
    path: "/",
    title: "AppAssets Studio — App Store & Google Play Screenshot Automation",
    description:
      "Free in-browser tool to create App Store & Google Play screenshots, framed 2D/3D mockups, 1024x500 feature graphics, and app icons with zero uploads.",
    ogType: "website",
  },
  "/studio": {
    path: "/studio",
    title: "Screenshot Studio — Create App Store & Play Store Screenshots Free",
    description:
      "Design App Store & Google Play screenshots in your browser. Frame iOS, iPad, and Android captures, customize headlines, audit 11 rules, and export ZIP.",
    ogType: "website",
  },
  "/about": {
    path: "/about",
    title: "About AppAssets Studio — Free App Screenshot Tool by Hans Raj",
    description:
      "Learn why Hans Raj built AppAssets Studio, how local browser rendering protects your unreleased app captures, and how developers ship store assets fast.",
    ogType: "website",
  },
  "/privacy": {
    path: "/privacy",
    title: "Privacy Policy — AppAssets Studio",
    description:
      "Read the AppAssets Studio privacy policy covering in-browser image processing, local session storage, Google Analytics, and AdSense cookie disclosures.",
    ogType: "website",
  },
  "/terms": {
    path: "/terms",
    title: "Terms & Conditions — AppAssets Studio",
    description:
      "Review the terms and conditions for using AppAssets Studio, including exported asset ownership, store compliance responsibility, and acceptable use.",
    ogType: "website",
  },
  "/contact": {
    path: "/contact",
    title: "Contact Us — AppAssets Studio",
    description:
      "Contact the AppAssets Studio team for bug reports, device frame requests, App Store or Google Play formatting help, and developer feedback or support.",
    ogType: "website",
  },
  "/guidelines": {
    path: "/guidelines",
    title: "App Store & Google Play Screenshot Guidelines — Sizes & Rules",
    description:
      "Quick reference for Apple App Store and Google Play Console screenshot dimensions, 24-bit PNG rules, feature graphic specs, and 11 pre-flight checks.",
    ogType: "article",
  },
  "/guides": {
    path: "/guides",
    title: "Developer Guides — App Store & Google Play Asset Specifications | AppAssets Studio Guides",
    description:
      "Developer guides on App Store & Play Store screenshot sizes, 1024x500 feature graphics, iOS/Android icons, localization, ASO tips, and Flutter setup.",
    ogType: "website",
  },
  "/404": {
    path: "/404",
    title: "Page Not Found — AppAssets Studio",
    description: "The requested page could not be found on AppAssets Studio.",
    ogType: "website",
  },
};

const BASE_GUIDE_ARTICLES: GuideArticleData[] = [
  {
    slug: "app-store-screenshot-sizes",
    path: "/guides/app-store-screenshot-sizes",
    title: "App Store Screenshot Sizes: Complete Guide (2026)",
    metaTitle: "App Store Screenshot Sizes: Complete Guide (2026) | AppAssets Studio Guides",
    metaDescription:
      "Complete 2026 reference for Apple App Store screenshot sizes including iPhone 6.9-inch (1320x2868), 6.5-inch, 6.3-inch, iPad 13-inch (2064x2752), mandatory slots, and PNG RGB rules.",
    summary:
      "Exact pixel dimensions for iPhone 6.9\", 6.5\", 6.3\", 6.1\", 5.5\", and iPad 13\" displays, plus mandatory vs optional upload slots and PNG alpha-channel rules.",
    category: "App Store Connect",
    readTime: "6 min read",
    publishedAt: "2026-11-18",
    updatedAt: "2026-12-20",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Export Exact App Store Sizes in One Click",
    ctaBody:
      "Drop your raw simulator captures into AppAssets Studio and export opaque RGB PNGs sized for iPhone 6.9\", 6.3\", and iPad 13\" in a structured ZIP.",
    relatedSlugs: ["screenshot-rejection-reasons", "flutter-app-screenshots-free"],
    officialRefs: [
      {
        label: "Apple App Store Connect — Screenshot Specifications",
        url: "https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications",
      },
    ],
    sections: [
      {
        heading: "Why Exact App Store Screenshot Dimensions Matter in 2026",
        paragraphs: [
          "Uploading screenshots to App Store Connect sounds straightforward until the upload modal rejects your PNGs with a cryptic pixel dimension or alpha channel error. Apple validates every screenshot against strict display class dimensions, aspect ratios, color spaces, and file counts before allowing a build to move into App Review.",
          "In 2026, Apple simplified multi-device management by automatically scaling larger display classes down to smaller iPhone and iPad screens when you leave optional slots empty. However, that automatic scaling only works cleanly if your primary upload uses the exact pixel dimensions Apple expects for the flagship display class and respects safe typography margins so headlines do not clip on smaller viewports.",
        ],
        bullets: [
          "Maximum 10 screenshots per localization and display class (up to 3 app previews plus 7 static screenshots, or 10 static screenshots).",
          "Accepted file formats: 24-bit RGB PNG (no alpha transparency) or high-quality JPEG without progressive encoding artifacts.",
          "Color profile: sRGB or Display P3. Avoid CMYK or 16-bit-per-channel PNG exports from design tools.",
          "Minimum 1 screenshot is required for every supported device family (iPhone, iPad if universal).",
        ],
      },
      {
        heading: "Complete iPhone & iPad Screenshot Size Table",
        paragraphs: [
          "The table below lists the official portrait and landscape pixel resolutions accepted by App Store Connect. If your app runs on iPhone only, uploading the 6.9-inch or 6.5-inch set satisfies all smaller iPhone screen sizes automatically unless you choose to provide custom art per display class.",
        ],
        table: {
          caption: "Apple App Store Connect Screenshot Dimensions (2026)",
          headers: ["Display Class", "Representative Devices", "Portrait (px)", "Landscape (px)", "Requirement"],
          rows: [
            ["iPhone 6.9\"", "iPhone 16 Pro Max, 17 Pro Max", "1320 x 2868", "2868 x 1320", "Primary (or 6.5\")"],
            ["iPhone 6.5\"", "iPhone 14 Plus, 15 Plus, 16 Plus", "1284 x 2778", "2778 x 1284", "Accepted Primary"],
            ["iPhone 6.3\"", "iPhone 16 Pro, 17 Pro", "1206 x 2622", "2622 x 1206", "Optional (auto-scaled from 6.9\")"],
            ["iPhone 6.1\"", "iPhone 16, 15, 14", "1179 x 2556", "2556 x 1179", "Optional (auto-scaled)"],
            ["iPhone 5.5\"", "iPhone 8 Plus (legacy)", "1242 x 2208", "2208 x 1242", "Optional (if supporting iOS 15/16)"],
            ["iPad 13\"", "iPad Pro 13\" M4, iPad Air 13\"", "2064 x 2752", "2752 x 2064", "Mandatory if iPad supported"],
            ["iPad 12.9\"", "iPad Pro 12.9\" (3rd–6th gen)", "2048 x 2732", "2732 x 2048", "Legacy 13\" equivalent"],
          ],
        },
        subsections: [
          {
            heading: "Mandatory vs. Optional Upload Slots",
            paragraphs: [
              "You do not need to export seven separate folders of screenshots for every release. For iPhone apps, App Store Connect requires one flagship set—either 6.9-inch (1320 x 2868 or 1290 x 2796 legacy) or 6.5-inch (1284 x 2778). All smaller iPhone slots inherit those assets automatically. For universal apps that support iPad, you must also upload at least one iPad 13-inch set (2064 x 2752 or 2048 x 2732).",
              "When should you upload custom 6.3-inch (1206 x 2622) or 6.1-inch screenshots instead of relying on Apple's auto-scaling? Consider dedicated exports when your layout uses fine 1px borders, tight multi-phone panoramas, or localized CJK typography that can look slightly soft when downsampled by App Store Connect.",
            ],
          },
          {
            heading: "Portrait vs. Landscape Orientation Rules",
            paragraphs: [
              "Portrait screenshots are standard for productivity, finance, health, and social apps because three portrait cards appear side-by-side in iOS search results, giving users an immediate visual story before tapping into your listing. Landscape screenshots work best for horizontal games, video editors, and CAD tools where rotating the UI would make controls unreadable.",
              "Avoid mixing portrait and landscape orientations inside the same display class unless your app genuinely switches orientation mid-flow; mixed orientations look jarring in the App Store product gallery.",
            ],
          },
        ],
      },
      {
        heading: "The No-Alpha-Channel PNG Rule Explained",
        paragraphs: [
          "One of the most frequent App Store Connect upload errors is 'Invalid Image: Images cannot contain alpha channels or transparencies.' Even when your canvas looks completely opaque—white, dark, or gradient—many screenshot tools and browser canvas encoders save PNG files in RGBA format (PNG color type 6) with a fully opaque 255 alpha byte per pixel.",
          "App Store Connect checks the PNG IHDR header rather than scanning pixel values, so any file with color type 6 or an alpha channel gets rejected immediately. Always export screenshots as 24-bit RGB PNG (color type 2) or flattened JPEG. AppAssets Studio automatically strips the alpha channel during PNG encoding so exported App Store folders pass validation on the first upload.",
        ],
      },
      {
        heading: "Practical Tips for Framing Raw Simulator Captures",
        paragraphs: [
          "Raw simulator screenshots alone rarely convert well because users scrolling search results cannot immediately tell what a screen does without context. Wrapping raw captures inside a clean 2D or 3D device frame with a short headline turns a static UI screen into a benefit-driven feature card.",
        ],
        bullets: [
          "Keep headlines to 3–6 words at the top or bottom third so they remain legible at thumbnail size in App Store search results.",
          "Clean up the simulator status bar before capturing: set the time to 9:41, show full Wi-Fi and cellular bars, and keep battery at 100%.",
          "Maintain consistent background gradients or panoramic continuity across slides 1 through 3, since those three cards appear together above the fold.",
          "Test high contrast between headline text and background gradients—especially when switching between light and dark device bezels.",
        ],
      },
    ],
    faqs: [
      {
        question: "Do I need both 6.9-inch and 6.5-inch iPhone screenshots?",
        answer:
          "No. App Store Connect treats 6.9-inch and 6.5-inch as interchangeable primary sets for modern iPhones. Providing a single 6.9-inch set (or 6.3-inch / 6.5-inch set depending on your target slot) is enough to cover smaller iPhone display classes automatically.",
      },
      {
        question: "Why does App Store Connect reject my Figma or Canva PNG export?",
        answer:
          "Design tools often export PNGs with an RGBA color type even when the background is solid. Re-exporting as 24-bit RGB without transparency, or using a tool like AppAssets Studio that emits RGB24 PNGs, resolves the error immediately.",
      },
      {
        question: "How many screenshots should I upload for best conversion?",
        answer:
          "Apple allows up to 10 screenshots, and uploading 5 to 8 well-structured slides is ideal. Focus the strongest value propositions on slides 1, 2, and 3 because those appear directly in App Store search results.",
      },
      {
        question: "Are iPad screenshots mandatory if I build with Flutter or React Native?",
        answer:
          "If your Xcode target enables iPad under Supported Destinations (Universal), yes—App Store Connect requires iPad 13-inch screenshots before submission. If your app is iPhone-only, disable iPad in Xcode to skip the iPad slot.",
      },
    ],
  },
  {
    slug: "google-play-feature-graphic",
    path: "/guides/google-play-feature-graphic",
    title: "Google Play Feature Graphic: Size, Rules & Design Tips (1024×500)",
    metaTitle: "Google Play Feature Graphic: Size, Rules & Design Tips (1024×500) | AppAssets Studio Guides",
    metaDescription:
      "Learn Google Play's exact 1024x500 feature graphic requirements, safe-zone cropping behavior, text and badge restrictions, and how to design a high-converting promo banner free.",
    summary:
      "Everything you need for Play Console's mandatory 1024x500 feature graphic: safe zones, overlay play-button clearance, policy rules, and layout tips.",
    category: "Google Play Console",
    readTime: "5 min read",
    publishedAt: "2026-11-22",
    updatedAt: "2026-12-20",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Build Your 1024×500 Feature Graphic in Seconds",
    ctaBody:
      "Use the Promo Banner mode in AppAssets Studio to combine your app icon, value proposition, 3D or 2D device mockups, and export an exact 1024×500 PNG.",
    relatedSlugs: ["app-icon-sizes", "screenshot-rejection-reasons"],
    officialRefs: [
      {
        label: "Google Play Console — Preview Assets & Feature Graphic",
        url: "https://support.google.com/googleplay/android-developer/answer/9866151",
      },
    ],
    sections: [
      {
        heading: "What Is the Google Play Feature Graphic and Where Does It Appear?",
        paragraphs: [
          "The Feature Graphic is a mandatory 1024 × 500 pixel promotional banner required for every app published on Google Play Console. Unlike App Store Connect—where screenshots carry the entire visual load—Google Play uses the Feature Graphic as the hero cover image at the top of your store listing whenever you attach a promo video, as well as in curated editorial collections, recommended app cards, and Play Store search promotions.",
          "Even if you do not have a YouTube promo video attached, Google Play Console will not let you roll out a production release without a valid 1024 × 500 graphic uploaded under Main Store Listing.",
        ],
      },
      {
        heading: "Exact Technical Specifications & Safe Zones",
        paragraphs: [
          "Google enforces strict format and aspect-ratio requirements on the Feature Graphic. Uploading a banner that is even one pixel off 1024 × 500 triggers an immediate validation error in Play Console.",
        ],
        table: {
          caption: "Google Play Feature Graphic Technical Requirements",
          headers: ["Property", "Required Value", "Notes"],
          rows: [
            ["Dimensions", "1024 × 500 px", "Exact pixel size required (2.048:1 landscape ratio)"],
            ["File Format", "JPEG or 24-bit PNG", "No alpha transparency allowed"],
            ["Max File Size", "15 MB (recommended < 1 MB)", "Keep lightweight for fast mobile loading"],
            ["Safe Zone Margin", "15% inset on all sides", "Avoid placing text or logos near edges"],
            ["Center Overlay", "Circular Play Button", "Keep center ~120px clear if using a promo video"],
          ],
        },
        subsections: [
          {
            heading: "Understanding Center-Crop and Play-Button Overlay",
            paragraphs: [
              "Depending on screen width and placement—such as Google Play Games, Android TV, tablet home cards, or mobile store headers—Google Play may crop up to 15% from the outer edges of your 1024 × 500 graphic. Keeping your app logo, headline, and phone mockups inside the central 720 × 350 safe area guarantees nothing important gets sliced off.",
              "If you link a YouTube promotional video to your listing, Play Store overlays a semi-transparent circular Play icon directly in the dead center of the Feature Graphic. Placing your primary headline or a person's face in the exact center creates visual clutter. A left-text, right-device split layout naturally leaves the center-left and edges clean.",
            ],
          },
        ],
      },
      {
        heading: "What Gets Rejected Under Google Play Metadata Policy",
        paragraphs: [
          "Google Play reviewers enforce strict metadata and visual integrity rules across store icons, screenshots, and feature graphics. Even when dimensions are 1024 × 500, your update can be rejected for policy violations inside the artwork:",
        ],
        bullets: [
          "Unverifiable ranking badges: Claims like '#1 App', 'Best Productivity Tool', 'Editor's Choice', or fake 5-star review badges.",
          "Pricing or promo spam: Words like 'Free', '50% Off', 'Download Now', or 'Limited Time Offer' baked into the banner.",
          "Google Play or Android trademark misuse: Including official Google Play badges or unapproved Android robot artwork.",
          "Misleading UI or blurry crops: Showing features your app does not actually have, or low-resolution upscaled screenshots.",
        ],
      },
      {
        heading: "High-Converting Layout Tips for 1024×500 Banners",
        paragraphs: [
          "Because 1024 × 500 is relatively compact on a phone screen, simplicity beats dense multi-column layouts every time. The strongest banners communicate what the app does in under two seconds:",
        ],
        bullets: [
          "Use the split composition: Place your app icon, app name, and 1 short benefit headline on the left 45%, and 1–3 angled device mockups on the right 55%.",
          "Match your brand palette: Use the same background gradient and accent color as your primary screenshots so your store listing feels cohesive.",
          "Limit copy to 2–3 short bullet points or one crisp subheadline—tiny paragraph text becomes unreadable on mobile.",
          "Use 3D perspective frames or subtle drop shadows to give the phones depth without crowding the safe margins.",
        ],
        subsections: [
          {
            heading: "Color Contrast, Typography, and Localized Feature Graphics",
            paragraphs: [
              "Always test your Feature Graphic at 320px width—roughly the size it renders inside Google Play search and curated recommendation strips on mobile phones. Thin display weights below 600 or low-contrast pastel text on light gradients become illegible when scaled down.",
              "If your app targets multiple countries, Google Play Console lets you upload localized Feature Graphics per language. Updating just the headline and subheadline for your top five markets (for example English, Spanish, German, Japanese, and Arabic) can significantly improve install conversion without changing the underlying device mockups.",
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Is the 1024×500 Feature Graphic required if I have no promo video?",
        answer:
          "Yes. Google Play Console marks the Feature Graphic as a mandatory graphic asset for every app listing, regardless of whether you attach a YouTube video.",
      },
      {
        question: "Can my Feature Graphic have a transparent PNG background?",
        answer:
          "No. Google Play requires either a JPEG or a 24-bit PNG with no alpha channel. Always flatten onto a solid or gradient background before uploading.",
      },
      {
        question: "Should I put my app name on the Feature Graphic?",
        answer:
          "Yes, pairing your app icon and app name with a short 3–5 word tagline works well, especially when your graphic appears in featured collections where users may not see the listing header.",
      },
      {
        question: "How can I create a 1024×500 graphic without Photoshop or Figma?",
        answer:
          "Open the Promo Banner tab in AppAssets Studio, pick your imported screenshots, choose 2D, 3D, or Full Card mockup style, edit your headline and 3 benefit bullets, and download the exact 1024×500 opaque PNG.",
      },
    ],
  },
  {
    slug: "app-icon-sizes",
    path: "/guides/app-icon-sizes",
    title: "App Icon Sizes for iOS and Android: Complete Checklist",
    metaTitle: "App Icon Sizes for iOS and Android: Complete Checklist | AppAssets Studio Guides",
    metaDescription:
      "Complete iOS and Android app icon size checklist covering the 1024x1024 App Store icon, Xcode single-size icons, 512x512 Play Store icon, and Android Adaptive Icons (108dp safe zone).",
    summary:
      "Every icon size and formatting rule for Xcode and Android Studio: 1024×1024 App Store master, 512×512 Play Store icon, and 108dp Adaptive Icon safe zones.",
    category: "App Icons",
    readTime: "6 min read",
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-20",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Generate iOS & Android Icon Sets in Browser",
    ctaBody:
      "Design or upload your icon artwork in AppAssets Studio's App Icon Generator and export 1024×1024 iOS, 512×512 Play Store, and Adaptive Icon layers in one ZIP.",
    relatedSlugs: ["google-play-feature-graphic", "flutter-app-screenshots-free"],
    officialRefs: [
      {
        label: "Apple Human Interface Guidelines — App Icons",
        url: "https://developer.apple.com/design/human-interface-guidelines/app-icons",
      },
      {
        label: "Android Developers — Adaptive Icons",
        url: "https://developer.android.com/develop/ui/views/launch/icon_design_adaptive",
      },
    ],
    sections: [
      {
        heading: "iOS vs. Android App Icon Rules at a Glance",
        paragraphs: [
          "App icons are the first touchpoint users see in search results, home screens, and system settings. While both Apple and Google require a square master icon, their masking and transparency rules are nearly opposite in critical ways—catching many cross-platform developers off guard during store submission.",
        ],
        table: {
          caption: "Master Store & Launcher Icon Specifications",
          headers: ["Target", "Size (px)", "Alpha / Transparency", "Corner Radius"],
          rows: [
            ["Apple App Store / Xcode Master", "1024 × 1024", "Strictly forbidden (opaque RGB)", "Square artwork (iOS applies squircle mask)"],
            ["Google Play Store Listing", "512 × 512", "Opaque recommended (no artificial corners)", "Square artwork (Play applies rounded mask)"],
            ["Android Adaptive Foreground", "432 × 432 (108dp @ xxxhdpi)", "Transparent background required", "Keep logo inside center 66dp (264×264 px)"],
            ["Android Adaptive Background", "432 × 432 (108dp @ xxxhdpi)", "Opaque color or gradient", "Full bleed 432×432 px"],
            ["Legacy Android mipmap-xxxhdpi", "192 × 192", "PNG", "Fallback for Android < 8.0"],
          ],
        },
      },
      {
        heading: "iOS App Icon Checklist (Xcode 15+ & Single-Size Assets)",
        paragraphs: [
          "In modern Xcode projects, you no longer need to manually export 18 separate iPhone, iPad, Spotlight, and Notification icon files. Selecting 'Single Size' inside AppIcon.appiconset lets Xcode generate every downscaled size automatically from a single 1024 × 1024 PNG.",
          "If your project uses an older asset catalog or Flutter's legacy launcher icon template, keep these common iOS icon rules in mind:",
        ],
        bullets: [
          "Never pre-round the corners of your 1024 × 1024 iOS icon. Leaving transparent rounded corners causes black artifacts because iOS masks the icon itself with a continuous superellipse (squircle).",
          "Strip all alpha channels from the 1024 × 1024 PNG. App Store Connect rejects iOS icons containing transparency.",
          "If supporting iOS 18+ Dark and Tinted home screen modes, provide optional Dark and Tinted variants in Xcode so your icon blends cleanly with user themes.",
        ],
      },
      {
        heading: "Android Adaptive Icons & the 108dp Safe Zone",
        paragraphs: [
          "Since Android 8.0 (API 26), Android launchers display icons inside different shapes depending on the device manufacturer—circles on Pixel, squircles on Samsung One UI, and rounded squares on OnePlus or Xiaomi. To support dynamic masking and subtle parallax animations, Android splits the launcher icon into two layers:",
        ],
        subsections: [
          {
            heading: "Foreground Layer vs. Background Layer",
            paragraphs: [
              "Each Adaptive Icon layer is 108 × 108 dp (432 × 432 px at xxxhdpi). The outer 18 dp on every edge is reserved for masking and motion offsets, leaving a central 72 × 72 dp viewport and a guaranteed 66 × 66 dp safe zone (roughly 61% of the canvas width) that will never be clipped by any launcher mask.",
              "Your foreground layer should contain only the transparent symbol or glyph centered inside that 66 dp circle, while the background layer provides an opaque solid color, gradient, or subtle texture filling the entire 108 dp square.",
            ],
          },
          {
            heading: "Google Play 512 × 512 Store Icon",
            paragraphs: [
              "Google Play Console asks for a separate 512 × 512 px high-resolution PNG (up to 1 MB) for the store listing itself. Just like iOS, upload a full-bleed square image—Google Play automatically applies the standard rounded-square mask and drop shadow across the Play Store UI. Do not bake white borders or pre-rounded corners into the 512 × 512 PNG.",
            ],
          },
        ],
      },
      {
        heading: "5 Common Icon Mistakes That Delay App Review",
        bullets: [
          "Putting small text or taglines inside the icon—it becomes illegible at 48dp on Android home screens.",
          "Using an oversized foreground logo on Android Adaptive Icons so edges get chopped off by circular masks.",
          "Exporting the 1024 × 1024 iOS icon with rounded transparent corners instead of full-bleed square artwork.",
          "Mismatching the 512 × 512 Play Store icon and the in-APK launcher icon—major visual discrepancies can confuse reviewers.",
          "Including 'Beta', 'New', or store ranking ribbons directly in the icon artwork.",
        ],
        paragraphs: [
          "Running your master artwork through a dedicated generator ensures both the iOS opaque 1024 × 1024 icon and the Android adaptive foreground/background layers stay pixel-aligned.",
          "Before archiving your release build, always preview the icon on both a physical light-mode and dark-mode home screen at 1x viewing distance. Simple geometric silhouettes with high foreground-to-background contrast consistently outperform detailed illustrations when shrunk to notification and spotlight sizes.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I use the exact same PNG for App Store (1024×1024) and Play Store (512×512)?",
        answer:
          "Yes—you can downscale your square, full-bleed 1024×1024 opaque master PNG to 512×512 for Google Play Console. Just make sure your Android APK also uses properly padded Adaptive Icon layers inside res/mipmap-anydpi-v26.",
      },
      {
        question: "Why does my Android app icon look zoomed-in or cropped on Pixel phones?",
        answer:
          "That happens when the foreground artwork extends outside the 66dp (61%) safe zone of the 108dp Adaptive Icon canvas. Scaling the logo down inside the foreground layer fixes the crop immediately.",
      },
      {
        question: "Should my iOS app icon have a drop shadow or border?",
        answer:
          "No. Both iOS and Google Play apply subtle system shadows or borders automatically around the masked icon shape.",
      },
      {
        question: "What dpi folders does Android still need?",
        answer:
          "Provide mdpi (48px), hdpi (72px), xhdpi (96px), xxhdpi (144px), and xxxhdpi (192px) fallback icons alongside your 432×432 (xxxhdpi) adaptive foreground and background layers.",
      },
    ],
  },
  {
    slug: "screenshot-rejection-reasons",
    path: "/guides/screenshot-rejection-reasons",
    title: "10 Reasons App Store & Google Play Reject Your Screenshots",
    metaTitle: "10 Reasons App Store & Google Play Reject Your Screenshots | AppAssets Studio Guides",
    metaDescription:
      "Avoid costly App Review and Google Play metadata delays. Learn the 10 most common screenshot rejection reasons—from alpha channels to pricing claims—and how to fix each one.",
    summary:
      "A breakdown of the 10 most frequent App Store Review 2.3.3 and Google Play metadata rejections, why they happen, and exact fixes before you submit.",
    category: "Store Compliance",
    readTime: "7 min read",
    publishedAt: "2026-12-03",
    updatedAt: "2026-12-21",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Run 11 Pre-Flight Store Checks Before You Export",
    ctaBody:
      "AppAssets Studio's built-in Store Audit checks dimensions, alpha channels, contrast, missing copy, and asset completeness before you upload to Apple or Google.",
    relatedSlugs: ["app-store-screenshot-sizes", "google-play-feature-graphic"],
    officialRefs: [
      {
        label: "Apple App Review Guidelines (Section 2.3 Accurate Metadata)",
        url: "https://developer.apple.com/app-store/review/guidelines/#accurate-metadata",
      },
      {
        label: "Google Play Store Listing & Promotion Policy",
        url: "https://support.google.com/googleplay/android-developer/answer/9898842",
      },
    ],
    sections: [
      {
        heading: "Why Screenshot Rejections Happen More Often Than You Think",
        paragraphs: [
          "Nothing slows down a release week like waiting 24 hours for App Review only to receive a Guideline 2.3.3 (Accurate Metadata) rejection or a Google Play Store Listing policy warning because of a screenshot mistake. Both Apple and Google use a mix of automated upload validators and human reviewers to ensure store graphics accurately represent the live binary.",
          "Below are the 10 most common reasons screenshots get blocked at upload or rejected during review—along with practical fixes for every single one.",
        ],
        table: {
          caption: "Quick Diagnostic: Rejection Cause & Where It Fails",
          headers: ["Issue", "Platform", "Stage Caught", "Quick Fix"],
          rows: [
            ["Wrong dimensions", "Both", "Automated upload", "Match exact store slot (e.g. 1320×2868 or 1206×2622)"],
            ["Alpha channel in PNG", "Apple (mainly)", "Automated upload", "Export 24-bit RGB PNG or JPEG"],
            ["Placeholder / Lorem Ipsum UI", "Both", "Human review", "Use realistic sample data in captures"],
            ["Competitor trademarks", "Both", "Human review", "Remove rival logos and brand names"],
            ["Misleading claims / fake awards", "Both", "Human review", "Use factual product descriptions"],
            ["Illegible tiny text", "Both", "Human review", "Increase font scale and contrast"],
            ["Outdated device frames", "Apple", "Human review", "Use current-generation frames (avoid Android frames on iOS)"],
            ["Pricing in screenshots", "Apple", "Human review", "Remove hardcoded prices if multi-region"],
            ["Localization mismatch", "Both", "Human review", "Match screenshot copy to store locale"],
            ["Broken status bar / debug banner", "Both", "Human review", "Hide Flutter DEBUG banner & clean status bar"],
          ],
        },
      },
      {
        heading: "The 10 Rejection Reasons Explained (and How to Fix Each)",
        paragraphs: [
          "Use this checklist before generating your final store ZIP package:",
        ],
        subsections: [
          {
            heading: "1. Wrong Pixel Dimensions or Aspect Ratio",
            paragraphs: [
              "Why it happens: Cropping screenshots manually or exporting at browser viewport resolution instead of exact App Store or Play Console dimensions.",
              "How to fix: Export directly to Apple's exact display slots (such as 1320 × 2868 or 1206 × 2622 for iPhone and 2064 × 2752 for iPad 13\") and maintain a 9:16 or 16:9 ratio for Google Play.",
            ],
          },
          {
            heading: "2. Alpha Channel / Transparency in PNG Files",
            paragraphs: [
              "Why it happens: Design tools and HTML canvases default to RGBA PNGs. Even a solid white background includes an alpha byte unless stripped.",
              "How to fix: Flatten images to 24-bit RGB PNG (color type 2) or JPEG before uploading to App Store Connect.",
            ],
          },
          {
            heading: "3. Placeholder UI, 'Lorem Ipsum', or Empty States",
            paragraphs: [
              "Why it happens: Taking simulator captures before seeding realistic demo data, leaving test labels like 'Test User 123', 'Lorem ipsum', or empty lists.",
              "How to fix: Seed clean, believable demo data (real-looking expenses, tasks, or workouts) before capturing raw screenshots.",
            ],
          },
          {
            heading: "4. Competitor Branding or Unlicensed Trademarks",
            paragraphs: [
              "Why it happens: Mentioning another app by name ('Better than X'), showing third-party copyrighted artwork, or displaying Apple/Google logos improperly.",
              "How to fix: Focus headlines strictly on your own app's benefits and replace any third-party brand logos in sample data with generic icons.",
            ],
          },
          {
            heading: "5. Misleading Claims & Fake Review Badges",
            paragraphs: [
              "Why it happens: Adding '#1 App in the World', '5.0 Stars', or unverified 'Award Winner' badges directly onto screenshot graphics.",
              "How to fix: Stick to verifiable product capabilities. Both Apple and Google actively reject unsubstantiated ranking claims and user-review quotes inside screenshots.",
            ],
          },
          {
            heading: "6. Text Too Small or Low-Contrast Headlines",
            paragraphs: [
              "Why it happens: Thin light-gray fonts placed over bright pastel backgrounds or long multi-sentence descriptions that shrink to unreadable pixels on mobile.",
              "How to fix: Use bold sans-serif headlines of 3–6 words with high WCAG contrast against the background.",
            ],
          },
          {
            heading: "7. Outdated or Wrong-Platform Device Frames",
            paragraphs: [
              "Why it happens: Accidentally uploading iPhone-framed screenshots to Google Play Console, or Android-framed screenshots to Apple App Store Connect.",
              "How to fix: Always pair iOS listings with iPhone/iPad frames and Google Play listings with Pixel/Android frames. AppAssets Studio separates and syncs platforms cleanly so wrong-device frames never leak across stores.",
            ],
          },
          {
            heading: "8. Hardcoded Pricing or Subscription Promos",
            paragraphs: [
              "Why it happens: Showing '$4.99/mo' or '50% OFF' in a paywall screenshot when your app sells across 175 storefronts in different currencies or when discounts change.",
              "How to fix: Blur, generalize, or capture screens that highlight Pro benefits without hardcoding regional currency prices unless localized per territory.",
            ],
          },
          {
            heading: "9. Localization Language Mismatch",
            paragraphs: [
              "Why it happens: Uploading English-only screenshots under Spanish, Japanese, or Arabic localizations, or showing untranslated debug keys.",
              "How to fix: Localize at least your headline and subhead copy for each enabled store language, and verify RTL alignment for Arabic and Hebrew.",
            ],
          },
          {
            heading: "10. Status Bar Clutter & Debug Banners",
            paragraphs: [
              "Why it happens: Capturing a debug build with Flutter's red 'DEBUG' ribbon in the top-right corner, low battery warnings, or random carrier/notification icons.",
              "How to fix: Run the app in profile/release mode (or set `debugShowCheckedModeBanner: false`), and override the simulator status bar to 9:41 with full signal.",
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Can Apple reject my app for showing an iPhone frame on an Android screenshot?",
        answer:
          "Yes—both stores expect platform-appropriate hardware framing. Uploading an iPhone bezel to Google Play or an Android bezel to App Store Connect frequently triggers a metadata rejection.",
      },
      {
        question: "Are 3D tilted device frames allowed on the App Store?",
        answer:
          "Yes. Apple allows 2D, 3D, and panoramic device mockups as long as the UI shown inside the screen accurately matches the live app and does not obscure important context.",
      },
      {
        question: "How do I avoid the Flutter DEBUG banner in screenshots?",
        answer:
          "Capture your app using `flutter run --profile` or set `debugShowCheckedModeBanner: false` on your `MaterialApp`.",
      },
      {
        question: "Does AppAssets Studio check for these issues automatically?",
        answer:
          "Yes. The Store Audit panel validates pixel dimensions, alpha-channel stripping, copy completeness, contrast, and missing device slots before you export.",
      },
    ],
  },
  {
    slug: "flutter-app-screenshots-free",
    path: "/guides/flutter-app-screenshots-free",
    title: "How to Create Flutter App Screenshots for App Store & Play Store (Free)",
    metaTitle: "How to Create Flutter App Screenshots for App Store & Play Store (Free) | AppAssets Studio Guides",
    metaDescription:
      "Step-by-step free workflow for Flutter developers: capture clean iOS Simulator and Android Emulator screens, frame them in 2D or 3D, localize copy, and export a dual-store ZIP in minutes.",
    summary:
      "A practical end-to-end guide for Flutter developers to turn raw Simulator and Emulator captures into store-ready iOS, iPad, and Android assets for free.",
    category: "Developer Workflow",
    readTime: "6 min read",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-22",
    author: "Hans Raj, Flutter Developer",
    ctaTitle: "Open AppAssets Studio & Frame Your Flutter Captures",
    ctaBody:
      "Import your simulator PNGs, pick a theme and 2D/3D frame style, and download ready-to-upload App Store and Google Play folders completely free.",
    relatedSlugs: ["app-store-screenshot-sizes", "app-icon-sizes"],
    sections: [
      {
        heading: "Why Flutter Developers Need a Fast Dual-Store Screenshot Pipeline",
        paragraphs: [
          "One of Flutter's biggest advantages is shipping iOS, iPadOS, and Android apps from a single codebase. Yet when launch day arrives, preparing screenshots still feels like a bottleneck: you need 6.9-inch or 6.3-inch iPhone assets, 13-inch iPad assets, Android phone assets, a 1024 × 500 Google Play Feature Graphic, and matching app icons—often across multiple languages.",
          "Instead of spending hours maintaining fragile Figma artboards every time you tweak a screen, you can go from raw simulator captures to a store-ready ZIP in under ten minutes right in your browser.",
        ],
      },
      {
        heading: "Step 1: Capture Clean Raw Screenshots from Simulators & Emulators",
        paragraphs: [
          "Before framing anything, capture crisp, uncluttered raw screens directly from your Flutter app running in profile mode (which removes the red DEBUG banner while keeping hot restart unnecessary):",
        ],
        table: {
          caption: "Recommended Simulator & Emulator Targets for Flutter",
          headers: ["Platform", "Recommended Target", "Capture Command / Shortcut"],
          rows: [
            ["iPhone", "iPhone 16 Pro / 17 Pro Max Simulator", "Cmd + S in Simulator, or `xcrun simctl io booted screenshot`"],
            ["iPad", "iPad Pro 13-inch (M4) Simulator", "Cmd + S in Simulator"],
            ["Android", "Pixel 9 Pro / 10 Pro Emulator", "Emulator Camera button, or `adb exec-out screencap -p > screen.png`"],
          ],
        },
        bullets: [
          "Set `debugShowCheckedModeBanner: false` or run `flutter run --profile` so the debug ribbon never appears.",
          "On iOS Simulator, clean the status bar first with `xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularBars 4`.",
          "Use realistic, readable demo data—seed 4–6 clean items rather than empty states or test strings.",
        ],
      },
      {
        heading: "Step 2: Import Captures into AppAssets Studio",
        paragraphs: [
          "Open AppAssets Studio at `/studio` and click Import (or drag and drop your PNGs directly onto the canvas). Everything is processed locally—your unreleased app screenshots stay private without leaving your workflow.",
          "If you captured iOS screens first and want to reuse the same visual story on Android or iPad before taking platform-specific captures, use the Sync to Android/iPad control to clone your slide order and copy across device tabs.",
        ],
      },
      {
        heading: "Step 3: Choose a Layout, Theme & 2D/3D Mockup Style",
        paragraphs: [
          "Great App Store screenshots follow a clear rhythm. Aim for 5 to 6 slides where the first three work together as a visual hook:",
        ],
        bullets: [
          "Slide 1 (Hero): Use a bold headline (3–5 words) and either a centered 2D frame or a 3D perspective Titanium frame to establish authority.",
          "Slides 2–3 (Core Benefits): Try a Duo Overlap or Panorama layout so two screens visually bridge across cards in App Store search results.",
          "Slide 4–5 (Depth & Social Proof): Add a subtle scene badge (e.g., 'Offline Ready' or 'End-to-End Sync') or floating callout card highlighting a key UI control.",
          "Accessibility & Contrast: Use the built-in contrast presets (Auto, Light, Dark) so headlines remain crisp on every background gradient.",
        ],
      },
      {
        heading: "Step 4: Generate Your 1024×500 Feature Graphic & App Icons",
        paragraphs: [
          "Before exporting, switch to the Promo Banner tab in the header to generate Google Play's mandatory 1024 × 500 Feature Graphic using the exact same screenshots, palette, and font you already configured. Next, open the Logo / App Icon modal to export your opaque 1024 × 1024 iOS icon, 512 × 512 Play Store icon, and Android Adaptive Icon layers.",
        ],
      },
      {
        heading: "Step 5: Run Store Audit & Export One Structured ZIP",
        paragraphs: [
          "Click Store Audit in the top bar to verify all 11 pre-flight checks—dimensions, alpha-channel removal, headline length, and locale coverage. Then click Export, select the platforms and locales you want to include, and download a single organized ZIP ready for App Store Connect and Google Play Console.",
          "Inside the exported archive, screenshots are neatly grouped into store-ready folders for iPhone, iPad, and Android alongside your Promo Banner and App Icon assets, plus a plain-text Store Upload Guide summarizing exact upload slots. Whenever you ship a major UI redesign, you can re-import updated captures and keep your saved layout, typography, and brand palette intact.",
        ],
      },
    ],
    faqs: [
      {
        question: "Do I need Xcode on macOS to frame Android screenshots?",
        answer:
          "No. You can import PNG or JPEG screenshots captured on Windows, Linux, or macOS directly into the web Studio in your browser.",
      },
      {
        question: "Does AppAssets Studio also work as a CLI in Flutter CI?",
        answer:
          "Yes. Alongside the free browser Studio, AppAssets ships an open-source CLI (`appassets capture`, `appassets frame`, `appassets export`) driven by `appassets.config.ts`.",
      },
      {
        question: "Can I mix 2D and 3D device frames in the same screenshot set?",
        answer:
          "Yes. You can set a global frame style or override any individual slide between 2D, Right 3D, and Left 3D perspectives, plus adjust scale and rotation per slide.",
      },
      {
        question: "Is there any watermark on free exports?",
        answer:
          "No. Standard App Store, iPad, and Google Play screenshot exports generated in AppAssets Studio are clean and ready for store submission.",
      },
    ],
  },
];

export const GUIDE_ARTICLES: GuideArticleData[] = [
  ...BASE_GUIDE_ARTICLES,
  ...EXTRA_GUIDE_ARTICLES,
];

export const GUIDE_MAP: Record<GuideSlug, GuideArticleData> = Object.fromEntries(
  GUIDE_ARTICLES.map((article) => [article.slug, article]),
) as Record<GuideSlug, GuideArticleData>;

export function getGuideBySlug(slug: string): GuideArticleData | undefined {
  return (GUIDE_MAP as Record<string, GuideArticleData | undefined>)[slug];
}

export function getRouteSeoMeta(pathnameRaw: string): RouteSeoMeta {
  const pathname = pathnameRaw.replace(/\/+$/, "") || "/";
  if (pathname.startsWith("/guides/")) {
    const slug = pathname.slice("/guides/".length);
    const article = getGuideBySlug(slug);
    if (article) {
      return {
        path: article.path,
        title: article.metaTitle,
        description: article.metaDescription,
        ogType: "article",
      };
    }
    return ROUTE_SEO_META["/404"]!;
  }
  return ROUTE_SEO_META[pathname] ?? ROUTE_SEO_META["/404"]!;
}
