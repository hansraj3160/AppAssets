import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Maximize2,
  Minus,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { useState } from "react";
import type { SceneTransform } from "../manifest";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

const SIZE_PRESETS = [0.75, 0.9, 1, 1.15, 1.3];
const ROTATE_PRESETS = [-20, -10, 0, 10, 20];

function clampScale(v: number): number {
  return Math.round(Math.max(0.4, Math.min(2.0, v)) * 100) / 100;
}

function clampRotate(v: number): number {
  return Math.round(Math.max(-180, Math.min(180, v)));
}

function clampOffset(v: number): number {
  return Math.round(Math.max(-0.5, Math.min(0.5, v)) * 1000) / 1000;
}

/**
 * Per-slide and apply-all popover for adjusting device mockup scale,
 * rotation angle, and X/Y position in Studio previews and exported renders.
 */
export function SceneTransformPopover({
  value,
  defaultScale = 1,
  defaultRotate = 0,
  onChange,
  onApplyAll,
  variant = "tile",
}: {
  value?: SceneTransform;
  defaultScale?: number;
  defaultRotate?: number;
  onChange: (next: SceneTransform | undefined) => void;
  onApplyAll?: (next: SceneTransform) => void;
  variant?: "tile" | "lightbox";
}) {
  const [open, setOpen] = useState(false);

  const activeScale = value?.scale ?? defaultScale;
  const activeRotate = value?.rotate ?? defaultRotate;
  const activeOffsetX = value?.offsetX ?? 0;
  const activeOffsetY = value?.offsetY ?? 0;
  const pct = Math.round(activeScale * 100);
  const deg = Math.round(activeRotate);
  const oxPct = Math.round(activeOffsetX * 100);
  const oyPct = Math.round(activeOffsetY * 100);
  const hasOffset = Math.abs(activeOffsetX) > 0.002 || Math.abs(activeOffsetY) > 0.002;
  const isCustom =
    (value?.scale !== undefined && Math.abs(value.scale - defaultScale) > 0.005) ||
    (value?.rotate !== undefined && Math.round(value.rotate) !== Math.round(defaultRotate)) ||
    Math.abs(activeScale - 1) > 0.005 ||
    deg !== 0 ||
    hasOffset;

  function update(
    nextScale: number,
    nextRotate: number,
    nextOffsetX = activeOffsetX,
    nextOffsetY = activeOffsetY,
  ) {
    const clampedScale = clampScale(nextScale);
    const clampedRotate = clampRotate(nextRotate);
    const clampedOX = clampOffset(nextOffsetX);
    const clampedOY = clampOffset(nextOffsetY);
    const sameAsDefault =
      Math.abs(clampedScale - defaultScale) < 0.005 &&
      clampedRotate === Math.round(defaultRotate) &&
      Math.abs(clampedOX) < 0.002 &&
      Math.abs(clampedOY) < 0.002;
    if (sameAsDefault && Math.abs(defaultScale - 1) < 0.005 && Math.round(defaultRotate) === 0) {
      onChange(undefined);
      return;
    }
    onChange({
      scale: clampedScale,
      rotate: clampedRotate,
      ...(Math.abs(clampedOX) > 0.002 ? { offsetX: clampedOX } : {}),
      ...(Math.abs(clampedOY) > 0.002 ? { offsetY: clampedOY } : {}),
    });
  }

  function handleReset() {
    onChange(undefined);
  }

  const label = isCustom
    ? [pct !== 100 ? `${pct}%` : "", deg !== 0 ? `${deg > 0 ? `+${deg}` : deg}°` : ""]
        .filter(Boolean)
        .join(variant === "tile" ? "·" : " · ") || "Size"
    : "Size";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === "lightbox" ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="scene-transform-trigger"
            className={`h-8 gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
              isCustom
                ? "border-primary/60 bg-primary/25 text-white hover:bg-primary/35"
                : "border-white/15 bg-black/50 text-white hover:bg-black/70 hover:text-white"
            }`}
            title="Resize & rotate device mockup"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>{label}</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="scene-transform-trigger"
            className={`h-5.5 shrink-0 gap-0.5 rounded border px-1 text-[9.5px] font-medium shadow-2xs transition-colors ${
              isCustom
                ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                : "border-border/80 bg-background/90 text-muted-foreground hover:text-foreground"
            }`}
            title={`Resize & rotate device mockup (${pct}%, ${deg > 0 ? `+${deg}` : deg}°)`}
          >
            <Maximize2 className="h-2.5 w-2.5 shrink-0" />
            <span className="max-w-[54px] truncate">{label}</span>
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        className="w-72 space-y-3 p-3"
        align="start"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-foreground">
            Device Size &amp; Rotation
          </span>
          {isCustom && (
            <button
              type="button"
              onClick={handleReset}
              data-testid="scene-transform-reset"
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        {/* Scale control */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 font-medium text-muted-foreground">
              <Maximize2 className="h-3 w-3" />
              Size
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Decrease device size"
                data-testid="scene-scale-dec"
                onClick={() => update(activeScale - 0.05, activeRotate)}
                className="flex h-5 w-5 items-center justify-center rounded border border-border/60 hover:bg-accent"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span
                data-testid="scene-scale-value"
                className="w-10 text-center font-mono text-[11px] font-semibold text-foreground"
              >
                {pct}%
              </span>
              <button
                type="button"
                aria-label="Increase device size"
                data-testid="scene-scale-inc"
                onClick={() => update(activeScale + 0.05, activeRotate)}
                className="flex h-5 w-5 items-center justify-center rounded border border-border/60 hover:bg-accent"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
          <input
            type="range"
            aria-label="Device size percentage"
            data-testid="scene-scale-slider"
            min={50}
            max={150}
            step={5}
            value={Math.max(50, Math.min(150, pct))}
            onChange={(e) => update(Number(e.target.value) / 100, activeRotate)}
            className="h-1.5 w-full cursor-pointer accent-primary"
          />
          <div className="grid grid-cols-5 gap-1">
            {SIZE_PRESETS.map((preset) => {
              const p = Math.round(preset * 100);
              const selected = Math.abs(pct - p) <= 1;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => update(preset, activeRotate)}
                  className={`rounded border py-0.5 text-[10px] font-medium transition-colors ${
                    selected
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/50 text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {p}%
                </button>
              );
            })}
          </div>
        </div>

        {/* Rotation control */}
        <div className="space-y-1.5 border-t border-border/50 pt-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 font-medium text-muted-foreground">
              <RotateCw className="h-3 w-3" />
              Rotate
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Rotate counter-clockwise"
                data-testid="scene-rotate-dec"
                onClick={() => update(activeScale, activeRotate - 5)}
                className="flex h-5 w-5 items-center justify-center rounded border border-border/60 hover:bg-accent"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span
                data-testid="scene-rotate-value"
                className="w-10 text-center font-mono text-[11px] font-semibold text-foreground"
              >
                {deg > 0 ? `+${deg}` : deg}°
              </span>
              <button
                type="button"
                aria-label="Rotate clockwise"
                data-testid="scene-rotate-inc"
                onClick={() => update(activeScale, activeRotate + 5)}
                className="flex h-5 w-5 items-center justify-center rounded border border-border/60 hover:bg-accent"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
          <input
            type="range"
            aria-label="Device rotation degrees"
            data-testid="scene-rotate-slider"
            min={-45}
            max={45}
            step={1}
            value={Math.max(-45, Math.min(45, deg))}
            onChange={(e) => update(activeScale, Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-primary"
          />
          <div className="grid grid-cols-5 gap-1">
            {ROTATE_PRESETS.map((preset) => {
              const selected = deg === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => update(activeScale, preset)}
                  className={`rounded border py-0.5 text-[10px] font-medium transition-colors ${
                    selected
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/50 text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {preset > 0 ? `+${preset}` : preset}°
                </button>
              );
            })}
          </div>
        </div>

        {/* Position X/Y Nudge control */}
        <div className="space-y-1.5 border-t border-border/50 pt-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 font-medium text-muted-foreground">
              <Move className="h-3 w-3" />
              Position
            </span>
            <div className="flex items-center gap-1.5">
              <span
                data-testid="scene-offset-value"
                className="font-mono text-[10px] font-semibold text-foreground"
              >
                {oxPct > 0 ? `+${oxPct}` : oxPct}%, {oyPct > 0 ? `+${oyPct}` : oyPct}%
              </span>
              {hasOffset && (
                <button
                  type="button"
                  data-testid="scene-offset-reset"
                  onClick={() => update(activeScale, activeRotate, 0, 0)}
                  className="rounded px-1.5 py-0.5 text-[10px] font-medium text-primary hover:bg-primary/10"
                >
                  Center
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center justify-center gap-1">
            <button
              type="button"
              aria-label="Nudge device left"
              data-testid="scene-offset-left"
              onClick={() => update(activeScale, activeRotate, activeOffsetX - 0.03, activeOffsetY)}
              className="flex h-6 w-8 items-center justify-center rounded border border-border/60 hover:bg-accent"
            >
              <ArrowLeft className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label="Nudge device up"
              data-testid="scene-offset-up"
              onClick={() => update(activeScale, activeRotate, activeOffsetX, activeOffsetY - 0.03)}
              className="flex h-6 w-8 items-center justify-center rounded border border-border/60 hover:bg-accent"
            >
              <ArrowUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label="Nudge device down"
              data-testid="scene-offset-down"
              onClick={() => update(activeScale, activeRotate, activeOffsetX, activeOffsetY + 0.03)}
              className="flex h-6 w-8 items-center justify-center rounded border border-border/60 hover:bg-accent"
            >
              <ArrowDown className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label="Nudge device right"
              data-testid="scene-offset-right"
              onClick={() => update(activeScale, activeRotate, activeOffsetX + 0.03, activeOffsetY)}
              className="flex h-6 w-8 items-center justify-center rounded border border-border/60 hover:bg-accent"
            >
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {onApplyAll && (
          <div className="border-t border-border/50 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-testid="scene-transform-apply-all"
              className="h-7 w-full text-[11px]"
              onClick={() => {
                onApplyAll({
                  scale: clampScale(activeScale),
                  rotate: clampRotate(activeRotate),
                });
                setOpen(false);
              }}
            >
              Apply to all slides
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
