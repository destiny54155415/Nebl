import { NextResponse } from 'next/server';
import { getSessionUser, sameSite } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loadCart } from '@/lib/cart';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
  const lines = await loadCart(user.id);
  return NextResponse.json({ lines, total: lines.reduce((s, l) => s + l.unit * l.quantity, 0) });
}

export async function POST(req: Request) {
  try {
    if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
    const body = await req.json().catch(() => null);
    const productId = typeof body?.productId === 'string' ? body.productId : '';
    const optionId = typeof body?.optionId === 'string' && body.optionId ? body.optionId : null;
    const qty = Number(body?.quantity ?? 1);
    if (!productId || !Number.isInteger(qty) || qty < 1 || qty > 20) return NextResponse.json({ error: '수량을 확인해 주세요.' }, { status: 400 });
    const product = await prisma.product.findFirst({ where: { id: productId, isPublished: true }, include: { options: true } });
    if (!product) return NextResponse.json({ error: '판매 중인 상품이 아니에요.' }, { status: 404 });
    if (product.options.length > 0 && !optionId) return NextResponse.json({ error: '옵션을 선택해 주세요.' }, { status: 400 });
    const opt = optionId ? product.options.find((o) => o.id === optionId) : undefined;
    if (optionId && !opt) return NextResponse.json({ error: '옵션을 확인해 주세요.' }, { status: 400 });
    const stock = opt ? Math.min(opt.stock, product.stock) : product.stock;
    const existing = await prisma.cartItem.findFirst({ where: { userId: user.id, productId, optionId } });
    const next = Math.min(20, (existing?.quantity ?? 0) + qty);
    if (stock < next) return NextResponse.json({ error: stock <= 0 ? '품절된 상품이에요.' : `재고가 ${stock}개 남아 있어요.` }, { status: 409 });
    if (existing) await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: next } });
    else {
      const count = await prisma.cartItem.count({ where: { userId: user.id } });
      if (count >= 30) return NextResponse.json({ error: '장바구니가 가득 찼어요.' }, { status: 400 });
      await prisma.cartItem.create({ data: { userId: user.id, productId, optionId, quantity: qty } });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('cart add error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
