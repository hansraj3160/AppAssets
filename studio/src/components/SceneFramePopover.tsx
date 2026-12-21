import { Check, RotateCcw, Smartphone } from "lucide-react";
import { useState } from "react";
import { FRAME_META } from "./design-panel/palettes";
import { FrameOption } from "./design-panel/Swatches";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

export interface SceneFramePopoverProps {
  /** Per-scene override variant slug, or undefined when inheriting the global frame. */
  value: string | undefined;
  /** Currently active global frame variant slug. */
  globalFrame: string;
  /** Bundled variants from StoreManifest design.frameVariants. */
  frameVariants: string[];
  onChange: (frame: string | undefined) => void;
  /** Disabled when using fixed-bezel device (Android/iPad) or screenOnly mode. */
  disabled?: boolean;
  /** Visual variant for Lightbox dark toolbar vs tile header. */
  variant?: "tile" | "lightbox";
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
}

export function SceneFramePopover({
  value,
  globalFrame,
  frameVariants,
  onChange,
  disabled = false,
  variant = "tile",
  side = "bottom",
  align = "end",
}: SceneFramePopoverProps) {
  const [open, setOpen] = useState(false);

  if (disabled || frameVariants.length === 0) return null;

  const activeSlug = value || globalFrame;
  const meta = FRAME_META[activeSlug];
  const isCustom = Boolean(value && value !== globalFrame);
  const styleTag = meta?.group === "3d" ? "3D" : "2D";
  const globalLabel = FRAME_META[globalFrame]?.label ?? (globalFrame || "Default");

  const twoD = frameVariants.filter((v) => (FRAME_META[v]?.group ?? "2d") === "2d");
  const threeD = frameVariants.filter((v) => FRAME_META[v]?.group === "3d");

  const select = (next: string | undefined) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === "lightbox" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => e.stopPropagation()}
            className={`cursor-pointer gap-1.5 rounded-lg border-white/20 text-xs text-white backdrop-blur-md hover:bg-white/20 hover:text-white ${
              isCustom ? "border-sky-400/60 bg-sky-500/20" : "bg-white/10"
            }`}
            title={
              isCustom
                ? `Slide frame: ${meta?.label ?? activeSlug} (${styleTag})`
                : `Using global frame (${globalLabel})`
            }
          >
            <Smartphone className="size-3.5" />
            <span>{meta?.label ?? "Frame"}</span>
            <span className="rounded bg-white/15 px-1 py-0.2 text-[9px] font-semibold uppercase">
              {styleTag}
            </span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => e.stopPropagation()}
            className={`h-5.5 px-1 gap-0.5 rounded text-[9.5px] font-medium border shadow-2xs cursor-pointer transition-all shrink-0 ${
              isCustom
                ? "border-sky-500/50 bg-sky-50/70 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300"
                : "border-border/80 bg-background/90 text-muted-foreground hover:text-foreground"
            }`}
            title={
              isCustom
                ? `Custom slide frame: ${meta?.label ?? activeSlug} (${styleTag})`
                : `Frame (${globalLabel}) — mix 2D/3D per slide`
            }
          >
            <Smartphone className="size-2.5 shrink-0" />
            <span>{isCustom ? styleTag : meta?.group === "3d" ? "3D" : "2D"}</span>
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        className="w-56 p-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-1.5 pt-0.5 text-[11px] font-medium text-muted-foreground">
            <span>Slide Frame (2D / 3D)</span>
            {value ? (
              <button
                type="button"
                onClick={() => select(undefined)}
                className="flex items-center gap-1 text-[10px] text-primary hover:underline cursor-pointer"
                title="Reset to global frame"
              >
                <RotateCcw className="size-2.5" />
                Reset
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => select(undefined)}
            className={`flex h-8 items-center gap-2 rounded-md px-2 text-left text-xs transition-colors cursor-pointer ${
              !value ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/60"
            }`}
          >
            <span className="flex-1 truncate">Global ({globalLabel})</span>
            {!value ? <Check className="size-3.5 text-primary" /> : null}
          </button>

          {twoD.length > 0 ? (
            <div className="border-t border-border/40 pt-1">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                2D Frames
              </div>
              <div className="flex flex-col gap-0.5">
                {twoD.map((v) => (
                  <FrameOption
                    key={v}
                    label={FRAME_META[v]?.label ?? v}
                    tint={FRAME_META[v]?.tint}
                    selected={value === v}
                    onClick={() => select(v)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {threeD.length > 0 ? (
            <div className="border-t border-border/40 pt-1">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                3D Mockups
              </div>
              <div className="flex flex-col gap-0.5">
                {threeD.map((v) => (
                  <FrameOption
                    key={v}
                    label={FRAME_META[v]?.label ?? v}
                    tint={FRAME_META[v]?.tint}
                    badge={FRAME_META[v]?.badge}
                    selected={value === v}
                    onClick={() => select(v)}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
