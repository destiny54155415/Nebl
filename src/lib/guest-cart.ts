// plain helpers — no imports, safe in 'use client' files. A guest's cart lives only in this browser.
export type GuestItem = { productId: string; optionId: string | null; quantity: number };

const KEY = 'nebl_guest_cart';
export const CART_EVENT = 'nebl-cart';

export const guestKey = (i: { productId: string; optionId: string | null }) => `${i.productId}:${i.optionId ?? ''}`;

export function readGuest(): GuestItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((i) => i && typeof i.productId === 'string' && Number.isInteger(i.quantity) && i.quantity > 0)
      .map((i) => ({ productId: i.productId as string, optionId: typeof i.optionId === 'string' && i.optionId ? (i.optionId as string) : null, quantity: Math.min(20, i.quantity as number) }))
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function writeGuest(items: GuestItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items.slice(0, 30)));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    /* private mode — the cart simply stays empty */
  }
}

export const clearGuest = () => writeGuest([]);
export const guestCount = () => readGuest().reduce((s, i) => s + i.quantity, 0);
