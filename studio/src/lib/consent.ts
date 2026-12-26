export type CookieConsentChoice = "accepted" | "declined";

const CONSENT_STORAGE_KEY = "appassets_cookie_consent_v1";

export function getCookieConsent(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === "accepted" || val === "declined") return val;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return null;
}

export function setCookieConsent(choice: CookieConsentChoice): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    window.dispatchEvent(new CustomEvent("appassets:cookie-consent", { detail: choice }));
  } catch {
    // Ignore storage access errors
  }
}

export function hasCookieConsent(): boolean {
  return getCookieConsent() === "accepted";
}
