import type { Album, Position } from "./types";

const KEY = "tk-10yil-v1";

export const START: Position = { page: 0, moment: 0, beat: 0 };

/** Reads the saved position, or null if there is none (or it no longer fits this album). */
export function loadPosition(album: Album): Position | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Position> | null;
    const ok = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
    if (!p || !ok(p.page) || !ok(p.moment) || !ok(p.beat)) return null;
    if (!album.pages[p.page]?.moments[p.moment]?.beats[p.beat]) return null;
    return { page: p.page, moment: p.moment, beat: p.beat };
  } catch {
    return null;
  }
}

export function savePosition(p: Position): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Storage can be unavailable (private mode); progress just isn't remembered.
  }
}

export function clearPosition(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** The next beat, moving on to the next moment and page as needed; null at the very end. */
export function nextPosition(album: Album, p: Position): Position | null {
  const page = album.pages[p.page];
  const moment = page.moments[p.moment];
  if (p.beat + 1 < moment.beats.length) return { ...p, beat: p.beat + 1 };
  return nextMoment(album, p);
}

/** The first beat of the next moment; null at the very end. */
export function nextMoment(album: Album, p: Position): Position | null {
  const page = album.pages[p.page];
  if (p.moment + 1 < page.moments.length) return { page: p.page, moment: p.moment + 1, beat: 0 };
  if (p.page + 1 < album.pages.length) return { page: p.page + 1, moment: 0, beat: 0 };
  return null;
}

const STICKERS_KEY = "tk-10yil-stickers-v1";

/** Sticker ids earned on this device (kept apart from the position, so replaying never double-counts). */
export function loadStickers(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(STICKERS_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveStickers(ids: string[]): void {
  try {
    window.localStorage.setItem(STICKERS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}
