import { CheckCircle2Icon, LightbulbIcon, RefreshCwIcon, SparklesIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type AppCategoryKey = "general" | "dating" | "finance" | "fitness" | "productivity";

interface ShotSuggestion {
  slide: string;
  role: string;
  primary: string;
  fallback: string;
  headlineIdea: string;
}

const CATEGORY_RECIPES: Record<
  AppCategoryKey,
  { label: string; shots: ShotSuggestion[] }
> = {
  general: {
    label: "General / SaaS",
    shots: [
      {
        slide: "Screenshot 1",
        role: "The Result (Inside Your App)",
        primary:
          "Show the main outcome happening inside your app — a completed dashboard, generated result, or live workspace with real sample data.",
        fallback:
          "Don't have a populated dashboard yet? Seed 3–4 realistic sample items and capture your primary home screen.",
        headlineIdea: "Get Real Results in Seconds",
      },
      {
        slide: "Screenshot 2",
        role: "How It Works",
        primary:
          "Capture the 1-tap or 3-step action users take to get that result (an active form, editor, or scanner screen).",
        fallback:
          "If your flow is multi-step, show the cleanest input screen with realistic text already filled in.",
        headlineIdea: "Simple, Guided Workflow",
      },
      {
        slide: "Screenshot 3+",
        role: "Core Features",
        primary:
          "Pick 2–3 real app screens that show distinct value: insights, sharing, widgets, dark mode, or offline sync.",
        fallback:
          "Show a clean detail view or settings/export screen — avoid empty states or login screens.",
        headlineIdea: "Built for Everyday Speed",
      },
    ],
  },
  dating: {
    label: "Dating & Social",
    shots: [
      {
        slide: "Screenshot 1",
        role: "The Connection (Inside Your App)",
        primary:
          "Go to your app, take a screenshot of someone making a real connection (a match celebration, active chat, or profile spark), and drop it here.",
        fallback:
          "Don't have a match screen ready? Capture an active discovery card or conversation thread with real photos.",
        headlineIdea: "Make Meaningful Connections",
      },
      {
        slide: "Screenshot 2",
        role: "How Matching Works",
        primary:
          "Capture the profile card, prompt, or filter screen showing how people discover compatible matches.",
        fallback:
          "Show a profile bio with interests and prompts filled in — never an empty onboarding form.",
        headlineIdea: "Match Beyond Photos",
      },
      {
        slide: "Screenshot 3+",
        role: "Conversation & Safety",
        primary:
          "Show a real chat thread, voice prompt, or verification badge inside your app.",
        fallback:
          "Highlight your community prompts or date-planning view with realistic sample messages.",
        headlineIdea: "Start Better Conversations",
      },
    ],
  },
  finance: {
    label: "Finance & Budget",
    shots: [
      {
        slide: "Screenshot 1",
        role: "Financial Clarity (The Outcome)",
        primary:
          "Capture your live balance overview, net-worth chart, or split-bill summary showing clear numbers at a glance.",
        fallback:
          "No multi-month history yet? Show a clean weekly spending breakdown with 4–5 realistic transactions.",
        headlineIdea: "See Every Dollar Clearly",
      },
      {
        slide: "Screenshot 2",
        role: "How Tracking Works",
        primary:
          "Show the fast expense-entry, receipt scan, or split-group screen in action.",
        fallback:
          "Capture a category budget bar or recurring subscription list with real-looking merchants.",
        headlineIdea: "Log Expenses in One Tap",
      },
      {
        slide: "Screenshot 3+",
        role: "Goals & Insights",
        primary:
          "Show savings goals, monthly trends, or multi-currency summaries inside the app.",
        fallback:
          "Show exportable reports or dark-mode charts — skip generic sign-up screens.",
        headlineIdea: "Hit Your Savings Goals",
      },
    ],
  },
  fitness: {
    label: "Health & Fitness",
    shots: [
      {
        slide: "Screenshot 1",
        role: "Workout / Goal Completed",
        primary:
          "Capture a completed workout summary, daily ring/streak goal, or personal-best celebration inside your app.",
        fallback:
          "Don't have a completed summary screen? Capture your active workout player with live timer and reps.",
        headlineIdea: "Hit Every Workout Goal",
      },
      {
        slide: "Screenshot 2",
        role: "How Sessions Work",
        primary:
          "Show the guided exercise view, meal log, or habit check-in screen.",
        fallback:
          "Capture your weekly training plan or macro tracker populated with realistic meals.",
        headlineIdea: "Guided Plans That Adapt",
      },
      {
        slide: "Screenshot 3+",
        role: "Progress & Streaks",
        primary:
          "Show calendar streaks, progress charts, or Apple Health / Wear OS sync details.",
        fallback:
          "Show custom routine builder or rest timer screen.",
        headlineIdea: "Track Progress Over Time",
      },
    ],
  },
  productivity: {
    label: "Productivity & AI",
    shots: [
      {
        slide: "Screenshot 1",
        role: "Finished Output (The Result)",
        primary:
          "Show the finished result inside your app — a cleanly organized task board, AI summary, or completed note.",
        fallback:
          "Capture your Today/Inbox view populated with 4–5 realistic tasks and tags.",
        headlineIdea: "Turn Chaos Into Focus",
      },
      {
        slide: "Screenshot 2",
        role: "How Capture / AI Works",
        primary:
          "Show quick-add, voice-to-task, or prompt-to-output happening inside the editor.",
        fallback:
          "Show smart filters, calendar timeline, or keyboard shortcuts in action.",
        headlineIdea: "Capture Ideas Instantly",
      },
      {
        slide: "Screenshot 3+",
        role: "Organize & Sync",
        primary:
          "Show project folders, reminders, widgets, or offline-ready sync.",
        fallback:
          "Show dark mode or iPad/Android multi-pane layout.",
        headlineIdea: "Stay Synced Everywhere",
      },
    ],
  },
};

export function ShotCoachModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [category, setCategory] = useState<AppCategoryKey>("general");
  const [showFallback, setShowFallback] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  const recipe = CATEGORY_RECIPES[category];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shot-coach-title"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-border bg-background p-5 sm:p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF6B00]">
              <LightbulbIcon className="size-3.5" />
              <span>Screenshot Content Coach</span>
            </div>
            <h2 id="shot-coach-title" className="text-lg sm:text-xl font-bold text-foreground">
              Don&apos;t know what to screenshot? Do this
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Great design only converts when you show the right screens. Always capture real screens from your app — never generic marketing graphics.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close screenshot coach"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Category selector */}
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(CATEGORY_RECIPES) as AppCategoryKey[]).map((key) => {
            const active = category === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#FF6B00] text-white border-[#FF6B00]"
                    : "bg-muted/50 text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {CATEGORY_RECIPES[key].label}
              </button>
            );
          })}
        </div>

        {/* Guided Shot List */}
        <div className="space-y-3">
          {recipe.shots.map((shot) => {
            const altActive = Boolean(showFallback[shot.slide]);
            return (
              <div
                key={shot.slide}
                className="rounded-xl border border-border/80 bg-muted/25 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#FF6B00]/15 text-[#FF6B00] text-[11px] font-bold">
                      {shot.slide}
                    </span>
                    <span className="text-sm font-bold text-foreground">{shot.role}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setShowFallback((prev) => ({ ...prev, [shot.slide]: !prev[shot.slide] }))
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-[#FF6B00] cursor-pointer"
                  >
                    <RefreshCwIcon className="size-3" />
                    <span>{altActive ? "Show primary idea" : "Don't have that screen?"}</span>
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                  {altActive ? shot.fallback : shot.primary}
                </p>

                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-0.5">
                  <SparklesIcon className="size-3 text-[#FF6B00]" />
                  <span>
                    Suggested headline: <strong className="text-foreground">&ldquo;{shot.headlineIdea}&rdquo;</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/70">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCircle2Icon className="size-4 text-emerald-500 shrink-0" />
            <span>Drop your captured PNG/JPEG files anywhere on the canvas to frame them.</span>
          </div>
          <Button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl bg-[#FF6B00] hover:bg-[#FF8A00] text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            Got it, let&apos;s upload
          </Button>
        </div>
      </div>
    </div>
  );
}
