import { ArrowDownLeft, ArrowDownRight, ArrowUpLeft, ArrowUpRight, RotateCw } from "lucide-react";
import type React from "react";
import { memo, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type BacklightConfig, type PatternType, withOpacity } from "../../../../src/background";
import { frameGeometryForVariant } from "../../../../src/frame";
import {
  BADGE,
  type Composition,
  compose,
  isTemplateKey,
  type LAYOUTS,
  type LayoutKey,
  resolveScenes,
  SCREEN_SHADOW,
  TYPE,
} from "../../../../src/layouts";
import { type Quad2D, quadToCssMatrix3d } from "../../../../src/perspective";
import {
  type Decoration,
  type Design,
  type DesignScene,
  type DeviceCaptures,
  type DeviceEntry,
  type FrameGeometry,
  isRtlLocale,
  type SceneCallout,
  type SceneCopy,
  type SceneTransform,
  type Theme,
} from "../../manifest";
import { CHECKERBOARD, TRANSPARENT } from "../design-panel/palettes";
import {
  type BadgeConfig,
  cq,
  MAX_SCREENSHOTS,
  rankOf,
  resolveColors,
  type ScreenshotEntry,
} from "./helpers";

function Canvas({
  background,
  fontFamily,
  children,
}: {
  background: string;
  fontFamily: string;
  children: ReactNode;
}) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ containerType: "size", background, fontFamily }}
    >
      {children}
    </div>
  );
}

/**
 * Props that make a copy element editable in place. The text is committed
 * on blur or Enter (Shift+Enter keeps a line break, as the export honours
 * newlines); Escape restores the current value and leaves the field.
 */
function editableProps(commit: (text: string) => void, current: string, label: string) {
  return {
    contentEditable: "plaintext-only" as const,
    suppressContentEditableWarning: true,
    role: "textbox",
    "aria-label": label,
    "data-placeholder": label,
    spellCheck: false,
    className: "editable-copy",
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      const text = (e.currentTarget.textContent ?? "").replace(/\n+$/, "");
      if (text !== current) commit(text);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        e.currentTarget.blur();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.currentTarget.textContent = current;
        e.currentTarget.blur();
      }
    },
  };
}

/** Badge pills, floating callout annotations, and image layers placed by tile fractions. */
const Decorations = memo(function Decorations({
  decorations,
  tile,
  locale,
  color,
  onMoveCallout,
}: {
  decorations: Decoration[];
  tile: { width: number; height: number };
  locale: string;
  color: string;
  onMoveCallout?: (index: number, x: number, y: number) => void;
}) {
  const { w, h } = cq(tile);
  const inset = Math.min(tile.width, tile.height) * BADGE.inset;
  return (
    <>
      {decorations.map((d, i) => {
        if (d.kind === "badge") {
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: static list from the config
              key={i}
              style={{
                position: "absolute",
                ...(d.position.endsWith("left") ? { left: w(inset) } : { right: w(inset) }),
                ...(d.position.startsWith("top") ? { top: h(inset) } : { bottom: h(inset) }),
                padding: `${w(tile.width * BADGE.padY)} ${w(tile.width * BADGE.padX)}`,
                borderRadius: "999cqw",
                background: d.background ?? "rgba(255, 255, 255, 0.85)",
                color: d.color ?? color,
                fontSize: `${BADGE.fontSize * 100}cqw`,
                lineHeight: 1.2,
                fontWeight: BADGE.weight,
                whiteSpace: "nowrap",
                direction: isRtlLocale(locale) ? "rtl" : "ltr",
                boxShadow: "0 4px 14px rgba(0, 0, 0, 0.22)",
                border: "1px solid rgba(255, 255, 255, 0.16)",
              }}
            >
              {d.text[locale] ?? ""}
            </div>
          );
        }
        if (d.kind === "callout") {
          const text = d.text[locale] ?? d.text["en-US"] ?? Object.values(d.text)[0] ?? "";
          const label = d.icon ? `${d.icon} ${text}` : text;
          const ptr = d.pointerDirection ?? "bottom";
          const fill = d.background ?? "rgba(15, 23, 42, 0.92)";
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: callout index per slide
              key={i}
              data-testid={`floating-callout-${i}`}
              data-transform-handle={onMoveCallout ? "true" : undefined}
              onPointerDown={
                onMoveCallout
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const parent = e.currentTarget.parentElement;
                      if (!parent) return;
                      const rect = parent.getBoundingClientRect();
                      const startX = e.clientX;
                      const startY = e.clientY;
                      const baseX = d.x;
                      const baseY = d.y;
                      const onMove = (ev: PointerEvent) => {
                        const dx = (ev.clientX - startX) / Math.max(1, rect.width);
                        const dy = (ev.clientY - startY) / Math.max(1, rect.height);
                        onMoveCallout(
                          i,
                          Math.round(Math.max(0.05, Math.min(0.95, baseX + dx)) * 1000) / 1000,
                          Math.round(Math.max(0.05, Math.min(0.95, baseY + dy)) * 1000) / 1000,
                        );
                      };
                      const onUp = () => {
                        window.removeEventListener("pointermove", onMove);
                        window.removeEventListener("pointerup", onUp);
                      };
                      window.addEventListener("pointermove", onMove);
                      window.addEventListener("pointerup", onUp);
                    }
                  : undefined
              }
              style={{
                position: "absolute",
                left: `${d.x * 100}%`,
                top: `${d.y * 100}%`,
                transform: "translate(-50%, -50%)",
                padding: `${w(tile.width * 0.018)} ${w(tile.width * 0.034)}`,
                borderRadius: "1.6cqw",
                background: fill,
                color: d.color ?? "#FFFFFF",
                fontSize: "3.2cqw",
                lineHeight: 1.25,
                fontWeight: 700,
                whiteSpace: "nowrap",
                maxWidth: "86%",
                direction: isRtlLocale(locale) ? "rtl" : "ltr",
                boxShadow: "0 6px 20px rgba(0, 0, 0, 0.28)",
                border: "1px solid rgba(255, 255, 255, 0.18)",
                zIndex: 30,
                cursor: onMoveCallout ? "grab" : undefined,
                userSelect: "none",
              }}
            >
              <span>{label}</span>
              {ptr !== "none" ? (
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    width: 0,
                    height: 0,
                    ...(ptr === "bottom"
                      ? {
                          left: "50%",
                          top: "100%",
                          transform: "translateX(-50%)",
                          borderLeft: "1.4cqw solid transparent",
                          borderRight: "1.4cqw solid transparent",
                          borderTop: `1.5cqw solid ${fill}`,
                        }
                      : ptr === "top"
                        ? {
                            left: "50%",
                            bottom: "100%",
                            transform: "translateX(-50%)",
                            borderLeft: "1.4cqw solid transparent",
                            borderRight: "1.4cqw solid transparent",
                            borderBottom: `1.5cqw solid ${fill}`,
                          }
                        : ptr === "left"
                          ? {
                              right: "100%",
                              top: "50%",
                              transform: "translateY(-50%)",
                              borderTop: "1.4cqw solid transparent",
                              borderBottom: "1.4cqw solid transparent",
                              borderRight: `1.5cqw solid ${fill}`,
                            }
                          : {
                              left: "100%",
                              top: "50%",
                              transform: "translateY(-50%)",
                              borderTop: "1.4cqw solid transparent",
                              borderBottom: "1.4cqw solid transparent",
                              borderLeft: `1.5cqw solid ${fill}`,
                            }),
                  }}
                />
              ) : null}
            </div>
          );
        }
        return (
          <img
            // biome-ignore lint/suspicious/noArrayIndexKey: static list from the config
            key={i}
            src={`/${d.src}`}
            alt=""
            draggable={false}
            style={{
              position: "absolute",
              left: w(tile.width * d.x),
              top: h(tile.height * d.y),
              width: w(tile.width * d.width),
              height: "auto",
              transform: d.rotate ? `rotate(${d.rotate}deg)` : undefined,
            }}
          />
        );
      })}
    </>
  );
});

const DeviceView = memo(function DeviceView({
  device,
  tile,
  frameUrl,
  captureUrl,
  missing,
  backlight,
  assetVersion,
  stackIndex = 1,
  interactive,
  currentScale = 1,
  currentRotate = 0,
  currentOffsetX = 0,
  currentOffsetY = 0,
  onTransform,
  onSnapChange,
}: {
  device: Composition["devices"][number];
  tile: { width: number; height: number };
  frameUrl: string | null;
  captureUrl: string | undefined;
  missing: string | undefined;
  backlight?: boolean | BacklightConfig;
  assetVersion?: number;
  stackIndex?: number;
  interactive?: boolean;
  currentScale?: number;
  currentRotate?: number;
  currentOffsetX?: number;
  currentOffsetY?: number;
  onTransform?: (next: SceneTransform) => void;
  onSnapChange?: (snap: { x: boolean; y: boolean } | null) => void;
}) {
  const { w, h } = cq(tile);
  const { frame, screen, screenQuad, screenRef } = device;
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  const frameRef = useRef<HTMLDivElement>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number } | null>(null);
  const [dragHud, setDragHud] = useState<string | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const is3d = Boolean(screenQuad && screenRef);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, []);

  const beginCornerDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!onTransform || !frameRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
    const rect = frameRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startDist = Math.max(8, Math.hypot(e.clientX - cx, e.clientY - cy));
    const baseScale = currentScale;
    const baseRotate = currentRotate;
    setDragHud(`${Math.round(baseScale * 100)}%`);

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - cx, ev.clientY - cy);
      const nextScale =
        Math.round(Math.max(0.4, Math.min(2.0, baseScale * (dist / startDist))) * 100) / 100;
      setDragHud(`${Math.round(nextScale * 100)}%`);
      onTransform({ scale: nextScale, rotate: Math.round(baseRotate) });
    };
    const onUp = () => {
      setDragHud(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      dragCleanupRef.current = null;
    };
    dragCleanupRef.current?.();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    dragCleanupRef.current = onUp;
  };

  const beginRotateDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!onTransform || !frameRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
    const rect = frameRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    const baseScale = currentScale;
    const baseRotate = currentRotate;
    const formatDeg = (d: number) => `${d > 0 ? `+${d}` : d}°`;
    setDragHud(formatDeg(Math.round(baseRotate)));

    const onMove = (ev: PointerEvent) => {
      const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx) * (180 / Math.PI);
      let delta = angle - startAngle;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      let nextRotate = baseRotate + delta;
      if (ev.shiftKey) {
        nextRotate = Math.round(nextRotate / 15) * 15;
      }
      nextRotate = Math.round(Math.max(-180, Math.min(180, nextRotate)));
      setDragHud(formatDeg(nextRotate));
      onTransform({ scale: baseScale, rotate: nextRotate });
    };
    const onUp = () => {
      setDragHud(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      dragCleanupRef.current = null;
    };
    dragCleanupRef.current?.();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    dragCleanupRef.current = onUp;
  };

  const beginMoveDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!interactive || !onTransform || !frameRef.current) return;
    if ((e.target as HTMLElement)?.closest('[data-transform-handle="true"]')) return;
    const stageEl = frameRef.current.parentElement;
    if (!stageEl) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = stageEl.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const baseOX = currentOffsetX;
    const baseOY = currentOffsetY;
    const baseScale = currentScale;
    const baseRotate = currentRotate;
    const SNAP_THRESHOLD = 0.015;
    setDragHud(`${Math.round(baseOX * 100)}%, ${Math.round(baseOY * 100)}%`);

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / Math.max(1, rect.width);
      const dy = (ev.clientY - startY) / Math.max(1, rect.height);
      let nextOX = Math.max(-0.5, Math.min(0.5, baseOX + dx));
      let nextOY = Math.max(-0.5, Math.min(0.5, baseOY + dy));
      const snapX = Math.abs(nextOX) < SNAP_THRESHOLD && !ev.altKey;
      const snapY = Math.abs(nextOY) < SNAP_THRESHOLD && !ev.altKey;
      if (snapX) nextOX = 0;
      if (snapY) nextOY = 0;
      nextOX = Math.round(nextOX * 1000) / 1000;
      nextOY = Math.round(nextOY * 1000) / 1000;
      onSnapChange?.(snapX || snapY ? { x: snapX, y: snapY } : null);
      setDragHud(`${Math.round(nextOX * 100)}%, ${Math.round(nextOY * 100)}%`);
      onTransform({
        scale: baseScale,
        rotate: Math.round(baseRotate),
        offsetX: nextOX,
        offsetY: nextOY,
      });
    };
    const onUp = () => {
      setDragHud(null);
      onSnapChange?.(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      dragCleanupRef.current = null;
    };
    dragCleanupRef.current?.();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    dragCleanupRef.current = onUp;
  };

  const handleHandleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!onTransform) return;
    if (
      e.key !== "ArrowUp" &&
      e.key !== "ArrowDown" &&
      e.key !== "ArrowLeft" &&
      e.key !== "ArrowRight"
    ) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const scaleStep = e.shiftKey ? 0.1 : 0.05;
    const rotStep = e.shiftKey ? 15 : 5;
    if (e.key === "ArrowUp") {
      onTransform({
        scale: Math.round(Math.min(2.0, currentScale + scaleStep) * 100) / 100,
        rotate: Math.round(currentRotate),
      });
    } else if (e.key === "ArrowDown") {
      onTransform({
        scale: Math.round(Math.max(0.4, currentScale - scaleStep) * 100) / 100,
        rotate: Math.round(currentRotate),
      });
    } else if (e.key === "ArrowLeft") {
      onTransform({
        scale: currentScale,
        rotate: Math.max(-180, Math.round(currentRotate) - rotStep),
      });
    } else if (e.key === "ArrowRight") {
      onTransform({
        scale: currentScale,
        rotate: Math.min(180, Math.round(currentRotate) + rotStep),
      });
    }
  };

  useLayoutEffect(() => {
    if (!is3d) return;
    const el = frameRef.current;
    if (!el) return;
    const measure = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (cw > 0 && ch > 0) {
        setBoxSize((prev) => (prev && prev.w === cw && prev.h === ch ? prev : { w: cw, h: ch }));
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [is3d]);

  const haloColor = (typeof backlight === "object" && backlight.color) || "rgba(56, 189, 248, 0.4)";
  const haloIntensity =
    typeof backlight === "object" && backlight.intensity !== undefined ? backlight.intensity : 0.45;
  const blurRatio =
    typeof backlight === "object" && backlight.blurRatio !== undefined
      ? backlight.blurRatio
      : 0.085;

  const dropShadowFilter = `drop-shadow(0 ${w(tile.width * 0.016)} ${w(tile.width * 0.022)} rgba(0, 0, 0, 0.35)) drop-shadow(0 ${w(tile.width * 0.04)} ${w(tile.width * 0.085)} rgba(0, 0, 0, 0.22))`;

  // Build CSS matrix3d projection when a 3D perspective screenQuad is present
  let quadTransform: { width: number; height: number; radius: number; transform: string } | null =
    null;
  if (screenQuad && screenRef) {
    const bw = boxSize?.w || frame.width;
    const bh = boxSize?.h || frame.height;
    const localQuad: Quad2D = [
      [((screenQuad[0][0] - frame.left) / frame.width) * bw, ((screenQuad[0][1] - frame.top) / frame.height) * bh],
      [((screenQuad[1][0] - frame.left) / frame.width) * bw, ((screenQuad[1][1] - frame.top) / frame.height) * bh],
      [((screenQuad[2][0] - frame.left) / frame.width) * bw, ((screenQuad[2][1] - frame.top) / frame.height) * bh],
      [((screenQuad[3][0] - frame.left) / frame.width) * bw, ((screenQuad[3][1] - frame.top) / frame.height) * bh],
    ];
    // Render screenshot in a fixed native aspect plane (557px wide) then warp cleanly with matrix3d
    const srcW = 557;
    const srcH = 557 * (screenRef.height / screenRef.width);
    const srcRadius = 557 * (screenRef.radius / screenRef.width);
    quadTransform = {
      width: srcW,
      height: srcH,
      radius: srcRadius,
      transform: quadToCssMatrix3d(srcW, srcH, localQuad),
    };
  }

  return (
    <div
      ref={frameRef}
      data-testid={interactive ? "draggable-device-frame" : undefined}
      onPointerDown={interactive && onTransform ? beginMoveDrag : undefined}
      style={{
        position: "absolute",
        left: w(frame.left),
        top: h(frame.top),
        width: w(frame.width),
        height: h(frame.height),
        zIndex: stackIndex,
        isolation: "isolate",
        cursor: interactive && onTransform ? "move" : undefined,
        transform: device.rotate ? `rotate(${device.rotate}deg)` : undefined,
      }}
    >
      {backlight ? (
        <div
          style={{
            position: "absolute",
            left: "-15%",
            top: "-10%",
            width: "130%",
            height: "120%",
            borderRadius: "50%",
            background: `radial-gradient(ellipse at center, ${withOpacity(haloColor, haloIntensity)} 0%, ${withOpacity(haloColor, haloIntensity * 0.35)} 45%, transparent 70%)`,
            filter: `blur(${w(tile.width * blurRatio)})`,
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
      ) : null}

      {/* Separate outer shadow caster behind the opaque screen so transparent screen holes
          and Dynamic Islands do not cast dark blur onto the screenshot itself. */}
      {frameUrl && quadTransform ? (
        <img
          src={`/${frameUrl}`}
          alt=""
          aria-hidden
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            filter: dropShadowFilter,
            pointerEvents: "none",
            zIndex: 1,
          }}
        />
      ) : null}

      <div
        style={
          quadTransform
            ? {
                position: "absolute",
                left: 0,
                top: 0,
                width: `${quadTransform.width}px`,
                height: `${quadTransform.height}px`,
                borderRadius: `${quadTransform.radius}px`,
                transformOrigin: "0 0",
                transform: quadTransform.transform,
                overflow: "hidden",
                background: "#000",
                zIndex: 2,
                boxShadow: frameUrl
                  ? undefined
                  : `0 ${quadTransform.width * SCREEN_SHADOW.offsetY * 2}px ${quadTransform.width * SCREEN_SHADOW.blur * 2}px ${SCREEN_SHADOW.color}`,
              }
            : {
                position: "absolute",
                left: pct(screen.left - frame.left, frame.width),
                top: pct(screen.top - frame.top, frame.height),
                width: pct(screen.width, frame.width),
                height: pct(screen.height, frame.height),
                borderRadius: w(screen.radius),
                overflow: "hidden",
                background: "#000",
                zIndex: 2,
                boxShadow: frameUrl
                  ? undefined
                  : `0 ${w(tile.width * SCREEN_SHADOW.offsetY)} ${w(tile.width * SCREEN_SHADOW.blur)} ${SCREEN_SHADOW.color}`,
              }
        }
      >
        {captureUrl ? (
          <img
            src={`/${captureUrl}${assetVersion ? `?v=${assetVersion}` : ""}`}
            alt=""
            draggable={false}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        ) : (
          <div
            className="grid h-full w-full place-items-center border-4 border-dashed border-neutral-500 bg-neutral-800 text-center text-neutral-300"
            style={{ fontSize: "3cqw", padding: "4cqw" }}
          >
            no capture for {missing}
          </div>
        )}
      </div>

      {frameUrl ? (
        <img
          src={`/${frameUrl}`}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            zIndex: 3,
            filter: quadTransform ? undefined : dropShadowFilter,
          }}
        />
      ) : null}

      {interactive && onTransform ? (
        <div
          data-testid="device-transform-handles"
          className="group/handles pointer-events-none absolute inset-0 z-20 rounded-xl border border-dashed border-sky-400/80 transition-opacity"
        >
          {/* Rotate handle at top center */}
          <div
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 flex flex-col items-center ${
              frame.top < tile.height * 0.08 ? "top-2" : "-top-9"
            }`}
          >
            <button
              type="button"
              data-testid="rotate-handle"
              data-transform-handle="true"
              aria-label="Drag or use left/right arrow keys to rotate device"
              title="Drag to rotate (Shift snaps 15°, Left/Right arrows nudge)"
              onPointerDown={beginRotateDrag}
              onKeyDown={handleHandleKeyDown}
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto touch-none flex size-6 cursor-grab items-center justify-center rounded-full border border-sky-500 bg-white text-slate-900 shadow-md transition-transform hover:scale-110 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <RotateCw className="size-3.5" />
            </button>
            {frame.top >= tile.height * 0.08 ? (
              <div className="h-3 w-px bg-sky-400/85" />
            ) : null}
          </div>

          {/* 4 corner resize arrow handles */}
          {(
            [
              {
                id: "tl",
                pos: `${frame.top < tile.height * 0.04 ? "top-1" : "-top-2.5"} ${frame.left < tile.width * 0.04 ? "left-1" : "-left-2.5"}`,
                cursor: "cursor-nwse-resize",
                label: "Resize device from top-left corner",
                Icon: ArrowUpLeft,
              },
              {
                id: "tr",
                pos: `${frame.top < tile.height * 0.04 ? "top-1" : "-top-2.5"} ${frame.left + frame.width > tile.width * 0.96 ? "right-1" : "-right-2.5"}`,
                cursor: "cursor-nesw-resize",
                label: "Resize device from top-right corner",
                Icon: ArrowUpRight,
              },
              {
                id: "bl",
                pos: `${frame.top + frame.height > tile.height * 0.96 ? "bottom-1" : "-bottom-2.5"} ${frame.left < tile.width * 0.04 ? "left-1" : "-left-2.5"}`,
                cursor: "cursor-nesw-resize",
                label: "Resize device from bottom-left corner",
                Icon: ArrowDownLeft,
              },
              {
                id: "br",
                pos: `${frame.top + frame.height > tile.height * 0.96 ? "bottom-1" : "-bottom-2.5"} ${frame.left + frame.width > tile.width * 0.96 ? "right-1" : "-right-2.5"}`,
                cursor: "cursor-nwse-resize",
                label: "Resize device from bottom-right corner",
                Icon: ArrowDownRight,
              },
            ] as const
          ).map(({ id, pos, cursor, label, Icon }) => (
            <button
              key={id}
              type="button"
              data-testid={`corner-handle-${id}`}
              data-transform-handle="true"
              aria-label={label}
              title="Drag corner to resize (Up/Down arrows nudge size)"
              onPointerDown={beginCornerDrag}
              onKeyDown={handleHandleKeyDown}
              onClick={(e) => e.stopPropagation()}
              className={`pointer-events-auto touch-none absolute ${pos} flex size-5 ${cursor} items-center justify-center rounded-md border border-sky-500 bg-white text-slate-900 shadow-md transition-transform hover:scale-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
            >
              <Icon className="size-3 stroke-[2.5]" />
            </button>
          ))}

          {dragHud ? (
            <div
              data-testid="device-transform-hud"
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-950/85 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white shadow-lg"
            >
              {dragHud}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});

export const ScreenshotScene = memo(function ScreenshotScene({
  spec,
  slice,
  globalSlice,
  totalSlices,
  tile,
  theme,
  screenOnly,
  background,
  frameUrl,
  geom,
  fontFamily,
  headline,
  subhead,
  headlineColor,
  subheadColor,
  fontSizeScale = 1,
  deviceScale,
  deviceRotate,
  deviceOffsetX,
  deviceOffsetY,
  captureUrl,
  secondCaptureUrl,
  secondSceneId,
  decorations,
  locale,
  onEdit,
  onTransform,
  onMoveCallout,
  assetVersion,
}: {
  spec: (typeof LAYOUTS)[keyof typeof LAYOUTS];
  slice: number;
  globalSlice?: number;
  totalSlices?: number;
  tile: { width: number; height: number };
  theme: Theme;
  screenOnly: boolean;
  background: string;
  frameUrl: string;
  geom: FrameGeometry | undefined;
  fontFamily: string;
  headline: string;
  subhead: string | undefined;
  headlineColor: string;
  subheadColor: string;
  fontSizeScale?: number;
  deviceScale?: number;
  deviceRotate?: number;
  deviceOffsetX?: number;
  deviceOffsetY?: number;
  captureUrl: string;
  secondCaptureUrl: string | undefined;
  secondSceneId: string | undefined;
  decorations: Decoration[];
  locale: string;
  onEdit?: (field: "headline" | "subhead", text: string) => void;
  onTransform?: (next: SceneTransform) => void;
  onMoveCallout?: (calloutIndex: number, x: number, y: number) => void;
  assetVersion?: number;
}) {
  const [snapGuide, setSnapGuide] = useState<{ x: boolean; y: boolean } | null>(null);
  const c = compose(spec, tile, theme, {
    screenOnly,
    geom,
    deviceScale,
    deviceRotate,
    deviceOffsetX,
    deviceOffsetY,
  });
  const { w, h } = cq(tile);
  const isRtl = isRtlLocale(locale);
  const typeScale = (c.designWidth / tile.width) * (fontSizeScale ?? 1);
  const editable = onEdit ? editableProps : () => ({});
  const copy = c.copy;
  const isLeft = copy?.align === "left";
  const align = isRtl && isLeft ? "right" : copy?.align;
  const leftPos =
    isRtl && isLeft && copy
      ? w(tile.width - copy.box.left - copy.box.width)
      : copy
        ? w(copy.box.left)
        : 0;
  const flexAlign = isRtl && isLeft ? "flex-end" : isLeft ? "flex-start" : "center";

  const isContinuousPanorama = Boolean(theme.panoramaMode && totalSlices && totalSlices > 1);
  const bgLeft =
    isContinuousPanorama && globalSlice !== undefined
      ? `${-globalSlice * 100}%`
      : `${-slice * 100}%`;
  const bgWidth =
    isContinuousPanorama && totalSlices ? `${totalSlices * 100}%` : `${spec.span * 100}%`;
  const bgFill =
    background === TRANSPARENT
      ? CHECKERBOARD
      : background.startsWith("data:image/") || background.startsWith("http")
        ? `url("${background}") center/cover no-repeat`
        : background;

  return (
    <Canvas background="transparent" fontFamily={fontFamily}>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: bgLeft,
          width: bgWidth,
          height: "100%",
          background: bgFill,
        }}
      >
        {theme.backgroundPattern && theme.backgroundPattern !== "none" ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              opacity: theme.patternOpacity ?? 0.05,
              backgroundImage:
                theme.backgroundPattern === "blueprint"
                  ? `linear-gradient(to right, ${theme.patternColor || "rgba(255,255,255,0.7)"} 1px, transparent 1px), linear-gradient(to bottom, ${theme.patternColor || "rgba(255,255,255,0.7)"} 1px, transparent 1px)`
                  : theme.backgroundPattern === "isometric-dot"
                    ? `radial-gradient(circle, ${theme.patternColor || "rgba(255,255,255,0.8)"} 1.5px, transparent 1.5px), radial-gradient(circle, ${theme.patternColor || "rgba(255,255,255,0.8)"} 1.5px, transparent 1.5px)`
                    : `radial-gradient(circle, ${theme.patternColor || "rgba(255,255,255,0.8)"} 1.5px, transparent 1.5px)`,
              backgroundSize: "3.5cqw 3.5cqw",
              backgroundPosition:
                theme.backgroundPattern === "isometric-dot" ? "0 0, 1.75cqw 1.75cqw" : "0 0",
            }}
          />
        ) : null}
      </div>

      <div
        style={{
          position: "absolute",
          top: 0,
          left: `${-slice * 100}%`,
          width: `${spec.span * 100}%`,
          height: "100%",
        }}
      >
        {copy ? (
          <div
            dir={isRtl ? "rtl" : "ltr"}
            style={{
              position: "absolute",
              left: leftPos,
              width: w(copy.box.width),
              ...(copy.position === "top"
                ? { top: 0, paddingTop: h(copy.y), justifyContent: "flex-start" }
                : {
                    bottom: 0,
                    paddingBottom: h(tile.height - copy.y),
                    justifyContent: "flex-end",
                  }),
              height: h(copy.box.height),
              display: "flex",
              flexDirection: "column",
              alignItems: flexAlign,
              gap: h(tile.height * TYPE.gap),
              textAlign: align,
            }}
          >
            <h1
              dir={isRtl ? "rtl" : "ltr"}
              style={{
                margin: 0,
                color: headlineColor,
                fontSize: `${TYPE.headlineSize * typeScale * 100}cqw`,
                lineHeight: TYPE.headlineLineHeight,
                fontWeight: TYPE.headlineWeight,
                letterSpacing: `${TYPE.headlineTracking * typeScale * 100}cqw`,
              }}
              {...editable((text) => onEdit?.("headline", text), headline, "Headline")}
            >
              {headline}
            </h1>
            {subhead || onEdit ? (
              <p
                dir={isRtl ? "rtl" : "ltr"}
                style={{
                  margin: 0,
                  color: subheadColor,
                  fontSize: `${TYPE.subheadSize * typeScale * 100}cqw`,
                  lineHeight: TYPE.subheadLineHeight,
                  fontWeight: TYPE.subheadWeight,
                  minWidth: "30cqw",
                }}
                {...editable((text) => onEdit?.("subhead", text), subhead ?? "", "Subhead")}
              >
                {subhead}
              </p>
            ) : null}
          </div>
        ) : null}

        <Decorations
          decorations={decorations.filter((d) => d.kind !== "badge" && d.kind !== "callout")}
          tile={tile}
          locale={locale}
          color={headlineColor}
        />

        {(() => {
          const seen = new Map<string, number>();
          let layer = 0;
          return c.devices.map((device) => {
            const occ = (seen.get(device.capture) ?? 0) + 1;
            seen.set(device.capture, occ);
            layer += 1;
            const url = device.capture === "secondary" ? secondCaptureUrl : captureUrl;
            return (
              <DeviceView
                key={`${device.capture}-${occ}`}
                device={device}
                tile={tile}
                frameUrl={screenOnly ? null : frameUrl}
                captureUrl={url}
                missing={url ? undefined : (secondSceneId ?? "secondScene")}
                backlight={theme.deviceBacklight}
                assetVersion={assetVersion}
                stackIndex={layer}
                interactive={Boolean(onTransform)}
                currentScale={deviceScale ?? 1}
                currentRotate={deviceRotate ?? 0}
                currentOffsetX={deviceOffsetX ?? 0}
                currentOffsetY={deviceOffsetY ?? 0}
                onTransform={onTransform}
                onSnapChange={setSnapGuide}
              />
            );
          });
        })()}
      </div>

      {snapGuide?.x ? (
        <div
          data-testid="snap-guide-x"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-px -translate-x-1/2 bg-sky-400/80 shadow-[0_0_6px_rgba(56,189,248,0.8)]"
        />
      ) : null}
      {snapGuide?.y ? (
        <div
          data-testid="snap-guide-y"
          className="pointer-events-none absolute inset-x-0 top-1/2 z-30 h-px -translate-y-1/2 bg-sky-400/80 shadow-[0_0_6px_rgba(56,189,248,0.8)]"
        />
      ) : null}

      <Decorations
        decorations={decorations.filter(
          (d) => d.kind === "badge" && (d.slice === undefined ? slice === 0 : d.slice === slice),
        )}
        tile={tile}
        locale={locale}
        color={headlineColor}
      />

      <Decorations
        decorations={decorations.filter(
          (d) => d.kind === "callout" && (d.slice === undefined ? slice === 0 : d.slice === slice),
        )}
        tile={tile}
        locale={locale}
        color={headlineColor}
        onMoveCallout={onMoveCallout}
      />
    </Canvas>
  );
});

export const PreviewScene = memo(function PreviewScene({
  segments,
}: {
  segments: Array<{ url: string; durationSeconds: number }>;
}) {
  const [index, setIndex] = useState(0);
  const segment = segments[index % segments.length]!;
  return (
    <video
      key={index}
      src={`/${segment.url}`}
      autoPlay
      muted
      playsInline
      preload="auto"
      onEnded={() => setIndex((i) => i + 1)}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
});

export function buildScreenshotEntries({
  design,
  captures,
  spec,
  locale,
  background,
  frameUrl,
  fontFamily,
  headlineColor,
  subheadColor,
  fontSizeScale = 1,
  deviceScale,
  deviceRotate,
  copy = {},
  order = [],
  template,
  layout,
  screenOnly,
  sceneLayouts = {},
  sceneFrames = {},
  sceneTransforms = {},
  sceneBackgrounds = {},
  sceneBadges = {},
  sceneCallouts = {},
  onCopy,
  onSceneTransform,
  onMoveCallout,
  backgroundPattern,
  patternOpacity,
  patternColor,
  deviceBacklight,
  panoramaMode,
  assetVersion,
}: {
  design: Design;
  captures: DeviceCaptures;
  spec: DeviceEntry;
  locale: string;
  background: string;
  frameUrl: string;
  fontFamily: string;
  headlineColor?: string;
  subheadColor?: string;
  fontSizeScale?: number;
  deviceScale?: number;
  deviceRotate?: number;
  copy?: Record<string, SceneCopy>;
  order?: string[];
  template: string | string[];
  layout: string;
  screenOnly: boolean;
  sceneLayouts?: Record<string, string>;
  sceneFrames?: Record<string, string>;
  sceneTransforms?: Record<string, SceneTransform>;
  sceneBackgrounds?: Record<string, string>;
  sceneBadges?: Record<string, BadgeConfig>;
  sceneCallouts?: Record<string, SceneCallout[]>;
  onCopy?: (sceneId: string, field: "headline" | "subhead", text: string) => void;
  onSceneTransform?: (sceneId: string, transform: SceneTransform | undefined) => void;
  onMoveCallout?: (calloutKey: string, index: number, x: number, y: number) => void;
  backgroundPattern?: PatternType;
  patternOpacity?: number;
  patternColor?: string;
  deviceBacklight?: boolean | BacklightConfig;
  panoramaMode?: boolean;
  assetVersion?: number;
}): ScreenshotEntry[] {
  const theme: Theme = {
    ...design.theme,
    backgroundPattern: backgroundPattern ?? design.theme.backgroundPattern,
    patternOpacity: patternOpacity ?? design.theme.patternOpacity,
    patternColor: patternColor ?? design.theme.patternColor,
    deviceBacklight: deviceBacklight ?? design.theme.deviceBacklight,
    panoramaMode: panoramaMode ?? design.theme.panoramaMode,
  };
  const scenes =
    order.length > 0
      ? [...design.scenes].sort((a, b) => {
          const ra = rankOf(order, a.id);
          const rb = rankOf(order, b.id);
          return ra === rb ? design.scenes.indexOf(a) - design.scenes.indexOf(b) : ra - rb;
        })
      : design.scenes;
  const resolved = resolveScenes(scenes, {
    template: Array.isArray(template)
      ? (template as LayoutKey[])
      : isTemplateKey(template)
        ? template
        : undefined,
    layout,
    sceneLayouts,
  });
  const layoutOf = (scene: DesignScene) => resolved.find((r) => r.scene.id === scene.id)!;

  const allShots = scenes.flatMap((scene) => {
    const capture = captures.screenshots.find((s) => s.sceneId === scene.id);
    return capture ? [{ scene, capture }] : [];
  });
  let used = 0;
  const shots = allShots.filter(({ scene }) => {
    used += layoutOf(scene).layout.span;
    return used <= MAX_SCREENSHOTS;
  });

  const defaultVariantSlug = frameUrl.replace(/^\/?frames\//, "").replace(/\.(png|webp)$/, "");
  const isPlatformVariant = (slug: string | undefined) => {
    if (!slug) return false;
    if (spec.platform === "android") return slug.startsWith("pixel-10-pro");
    if (spec.platform === "ipad") return slug.startsWith("ipad-13");
    return !slug.startsWith("pixel-10-pro") && !slug.startsWith("ipad-13");
  };

  const entries: ScreenshotEntry[] = [];
  let globalSliceIndex = 0;
  const totalSlices = shots.reduce((acc, { scene }) => acc + layoutOf(scene).layout.span, 0);
  for (const { scene, capture } of shots) {
    const candidateFrame = sceneFrames[scene.id] ?? scene.frame;
    const customSceneFrame = isPlatformVariant(candidateFrame) ? candidateFrame : undefined;
    const sceneVariantSlug = customSceneFrame || defaultVariantSlug;
    const deviceFrameUrl = customSceneFrame
      ? customSceneFrame === "pixel-10-pro"
        ? "frames/pixel-10-pro.webp"
        : `frames/${customSceneFrame}.png`
      : (spec.frame?.url ?? frameUrl);
    const geom = customSceneFrame
      ? (design.frameGeometries?.[customSceneFrame] ?? frameGeometryForVariant(customSceneFrame))
      : (spec.frame?.geom ??
        design.frameGeometries?.[sceneVariantSlug] ??
        frameGeometryForVariant(sceneVariantSlug));

    const { layout: layoutSpec, secondScene } = layoutOf(scene);
    const second = secondScene
      ? captures.screenshots.find((s) => s.sceneId === secondScene)
      : undefined;
    const sceneBg = sceneBackgrounds[scene.id] || scene.background || background;
    const tr = sceneTransforms[scene.id] ?? scene.transform;
    const resolvedDeviceScale = tr?.scale ?? deviceScale ?? theme.deviceScale;
    const resolvedDeviceRotate = tr?.rotate ?? deviceRotate ?? theme.deviceRotate;
    const resolvedDeviceOffsetX = tr?.offsetX;
    const resolvedDeviceOffsetY = tr?.offsetY;
    const colors = resolveColors({
      bg: sceneBg,
      headlineColor,
      subheadColor,
      themeHeadlineColor: theme.headlineColor,
      themeSubheadColor: theme.subheadColor,
    });
    for (let slice = 0; slice < layoutSpec.span; slice++) {
      const currentGlobalSlice = globalSliceIndex++;
      const sliceKey = `${scene.id}#${slice + 1}`;
      const userBadge =
        sceneBadges[sliceKey] ??
        (slice === (sceneBadges[scene.id]?.slice ?? 0) ? sceneBadges[scene.id] : undefined);
      const customBadgeDec: Decoration[] = userBadge
        ? [
            {
              kind: "badge",
              text: { [locale]: userBadge.text },
              position: userBadge.position,
              background: userBadge.background,
              color: userBadge.color,
              slice,
            },
          ]
        : [];
      const userCallouts =
        sceneCallouts[sliceKey] ??
        (slice === 0 ? sceneCallouts[scene.id] : undefined) ??
        [];
      const customCalloutDecs: Decoration[] = userCallouts.map((c) => ({
        kind: "callout",
        text: { [locale]: c.text },
        icon: c.icon,
        x: c.x,
        y: c.y,
        pointerDirection: c.pointerDirection,
        background: c.background,
        color: c.color,
        slice,
      }));
      const decorations = [
        ...design.decorations,
        ...(scene.decorations ?? []),
        ...customBadgeDec,
        ...customCalloutDecs,
      ];
      const calloutStorageKey = slice > 0 ? sliceKey : scene.id;
      entries.push({
        key: layoutSpec.span > 1 ? sliceKey : scene.id,
        sceneId: scene.id,
        slice,
        width: spec.screenshot.width,
        height: spec.screenshot.height,
        layoutKey: layoutSpec.key,
        sceneBg,
        sceneFrameUrl: deviceFrameUrl,
        render: (editable = false) => (
          <ScreenshotScene
            spec={layoutSpec}
            slice={slice}
            globalSlice={currentGlobalSlice}
            totalSlices={totalSlices}
            tile={spec.screenshot}
            theme={theme}
            screenOnly={screenOnly}
            background={sceneBg}
            frameUrl={deviceFrameUrl}
            geom={geom}
            fontFamily={fontFamily}
            headline={copy[scene.id]?.headline?.[locale] ?? scene.headline[locale] ?? ""}
            subhead={copy[scene.id]?.subhead?.[locale] ?? scene.subhead?.[locale]}
            headlineColor={colors.headlineColor}
            subheadColor={colors.subheadColor}
            fontSizeScale={fontSizeScale}
            deviceScale={resolvedDeviceScale}
            deviceRotate={resolvedDeviceRotate}
            deviceOffsetX={resolvedDeviceOffsetX}
            deviceOffsetY={resolvedDeviceOffsetY}
            captureUrl={capture.url}
            secondCaptureUrl={second?.url}
            secondSceneId={secondScene}
            decorations={decorations}
            locale={locale}
            onEdit={editable && onCopy ? (field, text) => onCopy(scene.id, field, text) : undefined}
            onTransform={
              editable && onSceneTransform
                ? (next) => onSceneTransform(scene.id, next)
                : undefined
            }
            onMoveCallout={
              editable && onMoveCallout
                ? (idx, nx, ny) => onMoveCallout(calloutStorageKey, idx, nx, ny)
                : undefined
            }
            assetVersion={assetVersion}
          />
        ),
      });
    }
  }
  return entries;
}
