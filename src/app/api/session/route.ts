import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/** Who is signed in and how many pieces are in the cart — read by the header. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null, cartCount: 0 });
  const agg = await prisma.cartItem.aggregate({ where: { userId: user.id }, _sum: { quantity: true } });
  return NextResponse.json({ user: { name: user.name, email: user.email }, cartCount: agg._sum.quantity ?? 0 });
}
