/** Where the anniversary game lives. */
export const ANNIVERSARY_ROUTE = "/10-yil";

/** 5 December 2026, 00:00 in Istanbul (UTC+3), which is 4 December 2026, 21:00 UTC. */
export const UNLOCK_AT = Date.UTC(2026, 11, 4, 21, 0, 0);

const PREVIEW_KEY = "tk-onizleme";

/**
 * In production the easter egg stays dormant until UNLOCK_AT. It works earlier in development,
 * and in any browser that has opened the site once with `?onizleme=1` (for testing).
 */
export function isUnlocked(now: number = Date.now()): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  if (now >= UNLOCK_AT) return true;
  try {
    return window.localStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/** `?onizleme=1` turns the preview on for this browser, `?onizleme=0` turns it off again. */
export function syncPreviewFlagFromUrl(): void {
  try {
    const value = new URLSearchParams(window.location.search).get("onizleme");
    if (value === "1") window.localStorage.setItem(PREVIEW_KEY, "1");
    else if (value === "0") window.localStorage.removeItem(PREVIEW_KEY);
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); the preview just stays off.
  }
}
