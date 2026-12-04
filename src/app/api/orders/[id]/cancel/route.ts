import { NextResponse } from 'next/server';
import { getSessionUser, sameSite } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { releaseOrderStock } from '@/lib/shop';

/** A member cancels their own unpaid order; the stock goes back exactly once. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
  const { id } = await params;
  const r = await prisma.order.updateMany({ where: { id, userId: user.id, status: 'pending' }, data: { status: 'cancelled' } });
  if (r.count !== 1) return NextResponse.json({ error: '취소할 수 없는 주문이에요.' }, { status: 409 });
  await releaseOrderStock(id);
  return NextResponse.json({ ok: true });
}
