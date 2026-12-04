import { NextResponse } from 'next/server';
import { sameSite } from '@/lib/auth';
import { priceGuestItems } from '@/lib/cart';

export const dynamic = 'force-dynamic';

// Read-only price/stock check for a cart kept in the visitor's browser. Stores nothing.
export async function POST(req: Request) {
  try {
    if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    const body = await req.json().catch(() => null);
    const raw: unknown[] = Array.isArray(body?.items) ? body.items.slice(0, 30) : [];
    const items = raw.flatMap((r) => {
      const i = r as { productId?: unknown; optionId?: unknown; quantity?: unknown };
      if (typeof i?.productId !== 'string' || i.productId.length > 64) return [];
      const q = Number(i.quantity);
      if (!Number.isInteger(q) || q < 1 || q > 20) return [];
      const optionId = typeof i.optionId === 'string' && i.optionId && i.optionId.length <= 64 ? i.optionId : null;
      return [{ productId: i.productId, optionId, quantity: q }];
    });
    const lines = await priceGuestItems(items);
    return NextResponse.json({ lines, total: lines.reduce((s, l) => s + l.unit * l.quantity, 0) });
  } catch (e) {
    console.error('guest cart error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
