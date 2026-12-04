import { NextResponse } from 'next/server';
import { clientIp, sameSite } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { allow } from '@/lib/ratelimit';
import { strip } from '@/lib/shop';

export async function POST(req: Request) {
  try {
    if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    if (!(await allow(`restock:${clientIp(req)}`, 10, 3600_000))) {
      return NextResponse.json({ error: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.' }, { status: 429 });
    }
    const body = await req.json().catch(() => null);
    const productId = typeof body?.productId === 'string' ? body.productId.slice(0, 60) : '';
    const email = strip(body?.email, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ error: '이메일 주소를 확인해 주세요.' }, { status: 400 });
    const p = await prisma.product.findFirst({ where: { id: productId, isPublished: true }, select: { id: true, stock: true, options: { select: { stock: true } } } });
    if (!p) return NextResponse.json({ error: '상품을 찾을 수 없어요.' }, { status: 404 });
    const soldOut = p.stock <= 0 || (p.options.length > 0 && p.options.every((o) => o.stock <= 0));
    if (!soldOut) return NextResponse.json({ error: '지금 구매할 수 있는 상품이에요.' }, { status: 409 });
    await prisma.restockRequest.upsert({ where: { productId_email: { productId: p.id, email } }, update: {}, create: { productId: p.id, email } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('restock error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
