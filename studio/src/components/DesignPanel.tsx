import { Download, LayoutTemplate, Lightbulb, Sparkles, Upload } from "lucide-react";
import { memo, useCallback, useRef } from "react";
import type { BacklightConfig, PatternType } from "../../../src/background";
import { type BrandKit, downloadBrandKitFile, parseBrandKit, serializeBrandKit } from "../lib/brandKit";
import { CUSTOM_TEMPLATE } from "../lib/studioState";
import type { Design, SceneCopy } from "../manifest";
import type { BadgeData } from "./BadgePickerPopover";
import { BackgroundSection } from "./design-panel/BackgroundSection";
import { StoreBadgesSection, TypographySection } from "./design-panel/BadgesAndTypographySections";
import { layoutOptions } from "./design-panel/palettes";
import { Field, Select } from "./Sidebar";
import { SidebarSection } from "./SidebarSection";
import { TemplatePicker } from "./TemplatePicker";
import { THEME_PRESETS, ThemePresets } from "./ThemePresets";

export { CHECKERBOARD, layoutOptions, TRANSPARENT } from "./design-panel/palettes";

export interface DesignPanelProps {
  design: Design;
  /** The shown device brings its own bezel art (android), so the frame picker does not apply. */
  deviceFrame: boolean;
  background: string;
  frame: string;
  fontFamily: string;
  template: string;
  layout: string;
  screenOnly: boolean;
  headlineColor?: string;
  subheadColor?: string;
  fontSizeScale?: number;
  backgroundPattern?: PatternType;
  patternOpacity?: number;
  patternColor?: string;
  deviceBacklight?: boolean | BacklightConfig;
  panoramaMode?: boolean;
  sceneBadges?: Record<string, BadgeData>;
  sceneBackgrounds?: Record<string, string>;
  appName?: string;
  locale?: string;
  copy?: Record<string, SceneCopy>;
  selectedSceneId?: string | null;
  onCopy?: (sceneId: string, field: "headline" | "subhead", value: string) => void;
  onOpenShotCoach?: () => void;
  onApplyBrandKit?: (kit: BrandKit) => void;
  onToast?: (msg: string) => void;
  onBackground: (v: string) => void;
  onFrame: (v: string) => void;
  onFontFamily: (v: string) => void;
  onTemplate: (v: string) => void;
  onLayout: (v: string) => void;
  onScreenOnly: (v: boolean) => void;
  onHeadlineColor: (v: string) => void;
  onSubheadColor: (v: string) => void;
  onFontSizeScale: (v: number) => void;
  onBackgroundPattern?: (v: PatternType) => void;
  onPatternOpacity?: (v: number) => void;
  onPatternColor?: (v: string) => void;
  onDeviceBacklight?: (v: boolean | BacklightConfig) => void;
  onPanoramaMode?: (v: boolean) => void;
  onSceneBadge?: (sceneId: string, badge: BadgeData | undefined) => void;
  onSceneBackground?: (sceneId: string, bg: string | undefined) => void;
}

/**
 * The design controls orchestrator: composes memoized subtrees for layout templates,
 * theme presets, backgrounds & device frames, typography & colors, and store badges.
 */
export const DesignPanel = memo(function DesignPanel({
  design,
  deviceFrame,
  background,
  frame,
  fontFamily,
  template,
  layout,
  screenOnly,
  headlineColor,
  subheadColor,
  fontSizeScale = 1,
  backgroundPattern = "none",
  patternOpacity = 0.05,
  patternColor,
  deviceBacklight = false,
  panoramaMode = false,
  onBackground,
  onFrame,
  onFontFamily,
  onTemplate,
  onLayout,
  onScreenOnly,
  onHeadlineColor,
  onSubheadColor,
  onFontSizeScale,
  onBackgroundPattern,
  onPatternOpacity,
  onPatternColor,
  onDeviceBacklight,
  onPanoramaMode,
  sceneBadges,
  onSceneBadge,
  sceneBackgrounds,
  onSceneBackground,
  appName,
  locale,
  copy,
  selectedSceneId,
  onCopy,
  onOpenShotCoach,
  onApplyBrandKit,
  onToast,
}: DesignPanelProps) {
  const kitInputRef = useRef<HTMLInputElement>(null);

  const handleExportBrandKit = useCallback(() => {
    const kit = serializeBrandKit(
      {
        background,
        frame,
        fontFamily,
        headlineColor,
        subheadColor,
        fontSizeScale,
        template: template === CUSTOM_TEMPLATE ? undefined : template,
        layout,
        screenOnly,
        backgroundPattern,
        patternOpacity,
        patternColor,
        deviceBacklight,
        panoramaMode,
      },
      appName,
    );
    downloadBrandKitFile(kit, appName);
    onToast?.("Exported .appassets-kit.json Brand Kit");
  }, [
    appName,
    background,
    backgroundPattern,
    deviceBacklight,
    fontFamily,
    fontSizeScale,
    frame,
    headlineColor,
    layout,
    onToast,
    panoramaMode,
    patternColor,
    patternOpacity,
    screenOnly,
    subheadColor,
    template,
  ]);

  const handleImportBrandKit = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const kit = parseBrandKit(text);
        if (onApplyBrandKit) {
          onApplyBrandKit(kit);
        } else {
          onBackground(kit.theme.background);
          if (kit.theme.frame) onFrame(kit.theme.frame);
          onFontFamily(kit.theme.fontFamily);
          if (kit.theme.headlineColor !== undefined) onHeadlineColor(kit.theme.headlineColor);
          if (kit.theme.subheadColor !== undefined) onSubheadColor(kit.theme.subheadColor);
          if (kit.theme.fontSizeScale !== undefined) onFontSizeScale(kit.theme.fontSizeScale);
          if (kit.theme.layout) onLayout(kit.theme.layout);
          if (kit.theme.template !== undefined) onTemplate(kit.theme.template);
          if (kit.theme.screenOnly !== undefined) onScreenOnly(kit.theme.screenOnly);
          if (kit.theme.backgroundPattern && onBackgroundPattern) {
            onBackgroundPattern(kit.theme.backgroundPattern);
          }
          if (kit.theme.patternOpacity !== undefined && onPatternOpacity) {
            onPatternOpacity(kit.theme.patternOpacity);
          }
          if (kit.theme.patternColor !== undefined && onPatternColor) {
            onPatternColor(kit.theme.patternColor);
          }
          if (kit.theme.deviceBacklight !== undefined && onDeviceBacklight) {
            onDeviceBacklight(kit.theme.deviceBacklight);
          }
          if (kit.theme.panoramaMode !== undefined && onPanoramaMode) {
            onPanoramaMode(kit.theme.panoramaMode);
          }
        }
        onToast?.("Imported Brand Kit preset");
      } catch (err) {
        onToast?.(err instanceof Error ? err.message : "Failed to import Brand Kit");
      }
    },
    [
      onApplyBrandKit,
      onBackground,
      onBackgroundPattern,
      onDeviceBacklight,
      onFontFamily,
      onFontSizeScale,
      onFrame,
      onHeadlineColor,
      onLayout,
      onPanoramaMode,
      onPatternColor,
      onPatternOpacity,
      onScreenOnly,
      onSubheadColor,
      onTemplate,
      onToast,
    ],
  );
  const handleApplyPreset = useCallback(
    (preset: (typeof THEME_PRESETS)[number]) => {
      onBackground(preset.background);
      onFrame(preset.frame);
      onFontFamily(preset.fontFamily);
      onHeadlineColor(preset.headlineColor);
      onSubheadColor(preset.subheadColor);
      onFontSizeScale(preset.fontSizeScale);
      if (onBackgroundPattern) onBackgroundPattern(preset.backgroundPattern ?? "none");
      if (onPatternOpacity && preset.patternOpacity !== undefined) {
        onPatternOpacity(preset.patternOpacity);
      }
      if (onDeviceBacklight) onDeviceBacklight(preset.deviceBacklight ?? false);
    },
    [
      onBackground,
      onFrame,
      onFontFamily,
      onHeadlineColor,
      onSubheadColor,
      onFontSizeScale,
      onBackgroundPattern,
      onPatternOpacity,
      onDeviceBacklight,
    ],
  );

  return (
    <div className="flex flex-col gap-3">
      {onOpenShotCoach ? (
        <button
          type="button"
          onClick={onOpenShotCoach}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-[#FF6B00]/30 bg-[#FF6B00]/8 hover:bg-[#FF6B00]/15 px-3 py-2 text-[11px] font-semibold text-[#FF6B00] transition-colors cursor-pointer"
        >
          <Lightbulb className="size-3.5 shrink-0" />
          <span>Don&apos;t know what to screenshot? Do this</span>
        </button>
      ) : null}
      <SidebarSection
        id="layout-templates"
        icon={LayoutTemplate}
        title="Layout & Templates"
        summary={
          template
            ? template === CUSTOM_TEMPLATE
              ? "Custom"
              : (design.templates.find((t) => t.key === template)?.label ?? template)
            : "Basic"
        }
        defaultOpen={true}
      >
        <div className="flex flex-col gap-4">
          <Field label="Template Sequence" hint="Full strip preset">
            <TemplatePicker
              design={design}
              value={template}
              layout={layout}
              onChange={onTemplate}
            />
          </Field>

          {template === "" ? (
            <Field label="Base Layout" hint="Applied to all scenes">
              <Select value={layout} onChange={onLayout} options={layoutOptions(design.layouts)} />
            </Field>
          ) : null}
        </div>
      </SidebarSection>

      <SidebarSection
        id="theme-presets"
        icon={Sparkles}
        title="Theme Presets"
        summary={
          THEME_PRESETS.find(
            (p) =>
              p.background === background &&
              p.fontFamily === fontFamily &&
              (p.headlineColor.toUpperCase() === headlineColor?.toUpperCase() ||
                (!headlineColor && p.headlineColor === "#0E1B2A")),
          )?.name ?? `${THEME_PRESETS.length} Curated`
        }
        defaultOpen={true}
      >
        <ThemePresets
          currentBackground={background}
          currentFrame={frame}
          currentFontFamily={fontFamily}
          currentHeadlineColor={headlineColor}
          currentSubheadColor={subheadColor}
          onApplyPreset={handleApplyPreset}
        />
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-border/50 pt-2.5">
          <input
            ref={kitInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            data-testid="brand-kit-file-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportBrandKit(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            data-testid="brand-kit-export-btn"
            onClick={handleExportBrandKit}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/70 bg-background/70 px-2.5 py-1.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
            title="Export reusable .appassets-kit.json preset"
          >
            <Download className="size-3" />
            <span>Export Kit</span>
          </button>
          <button
            type="button"
            data-testid="brand-kit-import-btn"
            onClick={() => kitInputRef.current?.click()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/70 bg-background/70 px-2.5 py-1.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
            title="Import a saved .appassets-kit.json preset"
          >
            <Upload className="size-3" />
            <span>Import Kit</span>
          </button>
        </div>
      </SidebarSection>

      <BackgroundSection
        design={design}
        deviceFrame={deviceFrame}
        background={background}
        frame={frame}
        screenOnly={screenOnly}
        backgroundPattern={backgroundPattern}
        patternOpacity={patternOpacity}
        patternColor={patternColor}
        deviceBacklight={deviceBacklight}
        panoramaMode={panoramaMode}
        onBackground={onBackground}
        onFrame={onFrame}
        onScreenOnly={onScreenOnly}
        onBackgroundPattern={onBackgroundPattern}
        onPatternOpacity={onPatternOpacity}
        onPatternColor={onPatternColor}
        onDeviceBacklight={onDeviceBacklight}
        onPanoramaMode={onPanoramaMode}
      />

      <TypographySection
        design={design}
        fontFamily={fontFamily}
        fontSizeScale={fontSizeScale}
        headlineColor={headlineColor}
        subheadColor={subheadColor}
        locale={locale}
        copy={copy}
        selectedSceneId={selectedSceneId}
        onCopy={onCopy}
        onFontFamily={onFontFamily}
        onFontSizeScale={onFontSizeScale}
        onHeadlineColor={onHeadlineColor}
        onSubheadColor={onSubheadColor}
      />

      <StoreBadgesSection
        design={design}
        background={background}
        sceneBadges={sceneBadges}
        sceneBackgrounds={sceneBackgrounds}
        onSceneBadge={onSceneBadge}
        onSceneBackground={onSceneBackground}
      />
    </div>
  );
});
