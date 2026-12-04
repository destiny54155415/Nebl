import { NextResponse } from 'next/server';
import { getSessionUser, sameSite } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { strip } from '@/lib/shop';

export const dynamic = 'force-dynamic';

/** An order of this member that was delivered, contains the product, and has no review for it yet. */
async function reviewableOrderId(userId: string, productId: string): Promise<string | null> {
  const items = await prisma.orderItem.findMany({
    where: { productId, order: { userId, status: 'delivered' } },
    select: { orderId: true },
    orderBy: { id: 'asc' },
  });
  for (const it of items) {
    const done = await prisma.review.findFirst({ where: { userId, productId, orderId: it.orderId } });
    if (!done) return it.orderId;
  }
  return null;
}

export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get('productId') ?? '';
  if (!productId) return NextResponse.json({ error: 'productId' }, { status: 400 });
  const reviews = await prisma.review.findMany({
    where: { productId, isHidden: false },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { id: true, authorName: true, rating: true, content: true, reply: true, createdAt: true },
  });
  const user = await getSessionUser();
  const canReview = user ? !!(await reviewableOrderId(user.id, productId)) : false;
  return NextResponse.json({ reviews, canReview });
}

export async function POST(req: Request) {
  try {
    if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
    const body = await req.json().catch(() => null);
    const productId = typeof body?.productId === 'string' ? body.productId : '';
    const rating = Number(body?.rating);
    const content = strip(body?.content, 800);
    if (!productId || !Number.isInteger(rating) || rating < 1 || rating > 5 || content.length < 5) {
      return NextResponse.json({ error: '별점과 5자 이상의 후기를 입력해 주세요.' }, { status: 400 });
    }
    const orderId = await reviewableOrderId(user.id, productId);
    if (!orderId) return NextResponse.json({ error: '배송이 완료된 구매 상품에만 후기를 쓸 수 있어요.' }, { status: 403 });
    const nm = user.name?.trim() || '고객';
    const authorName = nm.length > 1 ? nm[0] + '*' + nm.slice(2) : nm;
    try {
      await prisma.review.create({ data: { productId, userId: user.id, orderId, authorName, rating, content } });
    } catch {
      return NextResponse.json({ error: '이미 후기를 남긴 주문이에요.' }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('review error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
