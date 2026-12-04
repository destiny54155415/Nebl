import { NextResponse } from 'next/server';
import { getSessionUser, sameSite } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const qty = Number(body?.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 20) return NextResponse.json({ error: '수량을 확인해 주세요.' }, { status: 400 });
  const r = await prisma.cartItem.updateMany({ where: { id, userId: user.id }, data: { quantity: qty } });
  if (r.count !== 1) return NextResponse.json({ error: '찾을 수 없어요.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
  const { id } = await params;
  await prisma.cartItem.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
