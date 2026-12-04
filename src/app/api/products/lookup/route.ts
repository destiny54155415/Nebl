import { NextResponse } from 'next/server';
import { sameSite } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Public: name, price and photo of published products by id (for the wishlist and «recently viewed»)
export async function POST(req: Request) {
  if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const ids: string[] = Array.isArray(body?.ids) ? body.ids.filter((x: unknown): x is string => typeof x === 'string' && x.length < 60).slice(0, 12) : [];
  if (ids.length === 0) return NextResponse.json({ items: [] });
  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, isPublished: true },
    select: { id: true, name: true, kind: true, price: true, imageUrl: true, stock: true },
  });
  return NextResponse.json({ items: rows });
}
