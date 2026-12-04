import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// The season set to suggest in the cart, and whether this visitor is a first-time buyer
export async function GET() {
  const set = await prisma.product.findFirst({
    where: { isPublished: true, kind: 'set', stock: { gt: 0 } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, name: true, price: true, imageUrl: true, kind: true, options: { select: { id: true } } },
  });
  if (!set) return NextResponse.json({ set: null });
  const user = await getSessionUser();
  const firstPurchase = user ? (await prisma.order.count({ where: { userId: user.id, status: { in: ['paid', 'shipping', 'delivered'] } } })) === 0 : true;
  return NextResponse.json({ set: { id: set.id, name: set.name, price: set.price, imageUrl: set.imageUrl, kind: set.kind, hasOptions: set.options.length > 0 }, firstPurchase });
}
