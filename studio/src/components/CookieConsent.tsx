import { CookieIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { getCookieConsent, setCookieConsent } from "@/lib/consent";
import { isModifiedEvent } from "@/lib/utils";
import { Button } from "./ui/button";

interface CookieConsentProps {
  onOpenPrivacy: () => void;
}

export function CookieConsent({ onOpenPrivacy }: CookieConsentProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getCookieConsent() === null);
  }, []);

  if (!visible) return null;

  const handleChoice = (choice: "accepted" | "declined") => {
    setCookieConsent(choice);
    setVisible(false);
  };

  return (
    <aside
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md p-4 shadow-lg text-zinc-900 dark:text-zinc-100"
    >
      <div className="flex items-start gap-3">
        <div className="size-8 rounded-lg bg-[#FF6B00]/10 text-[#FF6B00] flex items-center justify-center shrink-0 mt-0.5">
          <CookieIcon className="size-4" />
        </div>
        <div className="space-y-2.5 flex-1">
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            We use cookies for basic analytics and Google AdSense ads on public pages. Your screenshots always stay local in your browser.{" "}
            <a
              href="/privacy"
              onClick={(e) => {
                if (!isModifiedEvent(e)) {
                  e.preventDefault();
                  onOpenPrivacy();
                }
              }}
              className="text-[#FF6B00] font-semibold hover:underline"
            >
              Privacy Policy
            </a>
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => handleChoice("accepted")}
              className="h-8 px-3.5 text-xs font-semibold bg-[#FF6B00] hover:bg-[#FF8A00] text-white rounded-lg cursor-pointer"
            >
              Accept
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleChoice("declined")}
              className="h-8 px-3.5 text-xs font-semibold rounded-lg border-zinc-200 dark:border-zinc-800 cursor-pointer"
            >
              Decline
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
