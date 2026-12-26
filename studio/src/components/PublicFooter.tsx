import { isModifiedEvent } from "@/lib/utils";
import type { NavigableScreen } from "./PublicRoutes";

const appLogo = "/favicon.svg";

interface PublicFooterProps {
  onNavigate: (view: NavigableScreen) => void;
  onStartDesigning: () => void;
}

export function PublicFooter({ onNavigate, onStartDesigning }: PublicFooterProps) {
  const link = (view: NavigableScreen, label: string, href: string) => (
    <li key={view}>
      <a
        href={href}
        onClick={(e) => {
          if (!isModifiedEvent(e)) {
            e.preventDefault();
            onNavigate(view);
          }
        }}
        className="hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
      >
        {label}
      </a>
    </li>
  );

  return (
    <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-[#09090B] py-12 px-4 sm:px-6 text-xs text-zinc-500 dark:text-zinc-400 w-full mt-auto">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2">
              <img src={appLogo} alt="AppAssets Logo" className="size-6 rounded-md object-cover shrink-0" />
              <span className="text-sm font-extrabold tracking-tight text-zinc-950 dark:text-white">
                App<span className="text-[#FF6B00]">Assets</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-sm">
              Browser-based App Store and Google Play screenshot automation, device framing, and
              store compliance verification.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="font-semibold text-zinc-900 dark:text-zinc-200">Product</div>
            <ul className="space-y-2">
              <li>
                <a
                  href="/studio"
                  onClick={(e) => {
                    if (!isModifiedEvent(e)) {
                      e.preventDefault();
                      onStartDesigning();
                    }
                  }}
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  Open Studio
                </a>
              </li>
              {link("landing", "Home", "/")}
              {link("guidelines", "Store Guidelines", "/guidelines")}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <div className="font-semibold text-zinc-900 dark:text-zinc-200">
              Resources &amp; Contact
            </div>
            <ul className="space-y-2">
              {link("guides", "Developer Guides", "/guides")}
              {link("about", "About Us", "/about")}
              {link("contact", "Contact Us", "/contact")}
              {link("privacy", "Privacy Policy", "/privacy")}
              {link("terms", "Terms & Conditions", "/terms")}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
          <p>© {new Date().getFullYear()} AppAssets Studio · Built by Hans Raj.</p>
          <p>Runs locally in your browser · No screenshot uploads.</p>
        </div>
      </div>
    </footer>
  );
}
