// plain helpers — no imports, safe in 'use client' files. Wishlist and recently viewed live only in this browser.
const WISH_KEY = 'nebl_wish';
const RECENT_KEY = 'nebl_recent';
export const WISH_EVENT = 'nebl-wish';

function read(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string').slice(0, 50) : [];
  } catch {
    return [];
  }
}
function write(key: string, ids: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids.slice(0, 50)));
    window.dispatchEvent(new Event(WISH_EVENT));
  } catch {
    /* private mode — nothing is kept */
  }
}

export const readWish = () => read(WISH_KEY);
export function toggleWish(id: string): boolean {
  const cur = read(WISH_KEY);
  const on = !cur.includes(id);
  write(WISH_KEY, on ? [id, ...cur] : cur.filter((x) => x !== id));
  return on;
}

export const readRecent = () => read(RECENT_KEY);
export function pushRecent(id: string) {
  const cur = read(RECENT_KEY).filter((x) => x !== id);
  write(RECENT_KEY, [id, ...cur].slice(0, 12));
}
