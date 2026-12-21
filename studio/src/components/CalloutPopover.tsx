import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  MessageSquarePlus,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type { CalloutPointerDirection, SceneCallout } from "../manifest";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

const CALLOUT_ICONS = ["", "✨", "⚡", "🔒", "📊", "🚀", "💡"];
const CALLOUT_THEMES = [
  { label: "Dark Slate", background: "rgba(15, 23, 42, 0.92)", color: "#FFFFFF" },
  { label: "Orange Accent", background: "#FF6B00", color: "#FFFFFF" },
  { label: "Emerald", background: "#059669", color: "#FFFFFF" },
  { label: "Indigo", background: "#4F46E5", color: "#FFFFFF" },
  { label: "Clean White", background: "rgba(255, 255, 255, 0.96)", color: "#0F172A" },
];

const POINTER_DIRS: Array<{ key: CalloutPointerDirection; label: string }> = [
  { key: "bottom", label: "Bottom" },
  { key: "top", label: "Top" },
  { key: "left", label: "Left" },
  { key: "right", label: "Right" },
  { key: "none", label: "None" },
];

/**
 * Popover for adding, editing, positioning, and removing floating UI callout
 * annotations on a screenshot slide.
 */
export function CalloutPopover({
  callouts,
  onChange,
  variant = "lightbox",
}: {
  callouts: SceneCallout[];
  onChange: (next: SceneCallout[]) => void;
  variant?: "tile" | "lightbox";
}) {
  const [open, setOpen] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [draftIcon, setDraftIcon] = useState("✨");
  const [draftPointer, setDraftPointer] = useState<CalloutPointerDirection>("bottom");
  const [draftThemeIdx, setDraftThemeIdx] = useState(0);

  function addCallout() {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    const theme = CALLOUT_THEMES[draftThemeIdx] ?? CALLOUT_THEMES[0]!;
    const offset = callouts.length * 0.08;
    const next: SceneCallout = {
      id: `callout-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      icon: draftIcon || undefined,
      x: 0.5,
      y: Math.min(0.85, 0.42 + offset),
      pointerDirection: draftPointer,
      background: theme.background,
      color: theme.color,
    };
    onChange([...callouts, next]);
    setDraftText("");
  }

  function updateCallout(id: string, patch: Partial<SceneCallout>) {
    onChange(callouts.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function removeCallout(id: string) {
    onChange(callouts.filter((c) => c.id !== id));
  }

  const count = callouts.length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === "lightbox" ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="callout-popover-trigger"
            className={`h-8 gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
              count > 0
                ? "border-sky-400/60 bg-sky-500/25 text-white hover:bg-sky-500/35"
                : "border-white/15 bg-black/50 text-white hover:bg-black/70 hover:text-white"
            }`}
            title="Add or edit floating callouts"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>{count > 0 ? `Callouts (${count})` : "Callout"}</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="callout-popover-trigger"
            className="h-5.5 px-1 gap-0.5 rounded text-[9.5px] font-medium border shadow-2xs"
          >
            <MessageSquarePlus className="size-2.5" />
            <span>{count > 0 ? count : "Tip"}</span>
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        className="w-80 space-y-3 p-3.5"
        align="center"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">Floating Callouts</span>
          <span className="text-[10px] text-muted-foreground">Drag directly on preview</span>
        </div>

        {/* Add new callout */}
        <div className="space-y-2 rounded-lg border border-border/70 bg-muted/30 p-2.5">
          <div className="flex gap-1.5">
            <Input
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCallout();
                }
              }}
              placeholder="e.g. Instant Sync, Face ID Lock"
              maxLength={40}
              className="h-7.5 flex-1 text-xs"
              data-testid="callout-input"
            />
            <Button
              type="button"
              size="sm"
              className="h-7.5 px-2.5 text-xs"
              onClick={addCallout}
              disabled={!draftText.trim()}
              data-testid="callout-add-btn"
            >
              <Plus className="size-3.5" />
            </Button>
          </div>

          {/* Icon + Theme row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5">
              {CALLOUT_ICONS.map((ic) => (
                <button
                  key={ic || "none"}
                  type="button"
                  onClick={() => setDraftIcon(ic)}
                  className={`flex h-5.5 min-w-5.5 items-center justify-center rounded px-1 text-[11px] transition-colors ${
                    draftIcon === ic
                      ? "bg-primary/15 ring-1 ring-primary text-foreground"
                      : "hover:bg-accent text-muted-foreground"
                  }`}
                  title={ic ? `Icon ${ic}` : "No icon"}
                >
                  {ic || "—"}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {CALLOUT_THEMES.map((t, idx) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => setDraftThemeIdx(idx)}
                  aria-label={t.label}
                  title={t.label}
                  className={`size-4 rounded-full border transition-transform ${
                    draftThemeIdx === idx ? "scale-115 ring-2 ring-primary ring-offset-1" : ""
                  }`}
                  style={{ background: t.background }}
                />
              ))}
            </div>
          </div>

          {/* Pointer direction */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-muted-foreground mr-1">Arrow:</span>
            {POINTER_DIRS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setDraftPointer(p.key)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-medium border transition-colors ${
                  draftPointer === p.key
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/50 text-muted-foreground hover:bg-accent"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Existing callouts */}
        {callouts.length > 0 ? (
          <div className="max-h-48 space-y-2 overflow-y-auto pr-0.5">
            {callouts.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-1.5 rounded-lg border border-border/60 bg-background p-2 text-xs"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate font-medium">
                    {c.icon ? `${c.icon} ` : ""}
                    {c.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCallout(c.id)}
                    aria-label={`Remove callout ${c.text}`}
                    className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>
                    Pos: {Math.round(c.x * 100)}%, {Math.round(c.y * 100)}%
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => updateCallout(c.id, { x: Math.max(0.05, c.x - 0.03) })}
                      aria-label="Nudge callout left"
                      className="rounded border border-border/60 p-0.5 hover:bg-accent"
                    >
                      <ArrowLeft className="size-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCallout(c.id, { y: Math.max(0.05, c.y - 0.03) })}
                      aria-label="Nudge callout up"
                      className="rounded border border-border/60 p-0.5 hover:bg-accent"
                    >
                      <ArrowUp className="size-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCallout(c.id, { y: Math.min(0.95, c.y + 0.03) })}
                      aria-label="Nudge callout down"
                      className="rounded border border-border/60 p-0.5 hover:bg-accent"
                    >
                      <ArrowDown className="size-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCallout(c.id, { x: Math.min(0.95, c.x + 0.03) })}
                      aria-label="Nudge callout right"
                      className="rounded border border-border/60 p-0.5 hover:bg-accent"
                    >
                      <ArrowRight className="size-2.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-[11px] text-muted-foreground py-1">
            No callouts yet — add one above to highlight a feature.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
