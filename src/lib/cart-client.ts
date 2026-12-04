// browser-side «add to cart» shared by the detail page, the sticky bar and the list.
// Members go to the server cart; a visitor who is not logged in (401) is kept in this browser's own cart.
import { guestKey, readGuest, writeGuest } from '@/lib/guest-cart';

export type AddResult = { ok: boolean; mode: 'member' | 'guest'; message: string };

const RETRY = '잠시 후 다시 시도해 주세요.';

export async function addToCart(input: { productId: string; optionId: string | null; quantity: number }): Promise<AddResult> {
  try {
    const r = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (r.status !== 401) {
      const j = await r.json().catch(() => ({}));
      return r.ok ? { ok: true, mode: 'member', message: '장바구니에 담았어요.' } : { ok: false, mode: 'member', message: j.error ?? RETRY };
    }
    const cur = readGuest();
    const key = guestKey(input);
    const at = cur.findIndex((i) => guestKey(i) === key);
    const next = [...cur];
    if (at >= 0) next[at] = { ...next[at], quantity: Math.min(20, next[at].quantity + input.quantity) };
    else if (cur.length >= 30) return { ok: false, mode: 'guest', message: '장바구니가 가득 찼어요.' };
    else next.push({ productId: input.productId, optionId: input.optionId, quantity: input.quantity });
    const pr = await fetch('/api/cart/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: next }),
    });
    const j = await pr.json().catch(() => null);
    const line = (j?.lines as { id: string; ok: boolean; stock: number }[] | undefined)?.find((l) => l.id === key);
    if (!pr.ok || !line) return { ok: false, mode: 'guest', message: '판매 중인 상품이 아니에요.' };
    if (!line.ok) return { ok: false, mode: 'guest', message: line.stock <= 0 ? '품절된 상품이에요.' : `재고가 ${line.stock}개 남아 있어요.` };
    writeGuest(next);
    return { ok: true, mode: 'guest', message: '장바구니에 담았어요. 주문할 때 로그인하면 그대로 이어져요.' };
  } catch {
    return { ok: false, mode: 'guest', message: RETRY };
  }
}
