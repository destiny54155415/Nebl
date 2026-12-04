import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { cleanProduct } from '@/lib/admin-product';

export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const c = cleanProduct(body);
  if ('error' in c) return Response.json({ error: c.error }, { status: 400 });
  const p = await prisma.product.create({ data: { ...c.data, options: { create: c.options } } });
  return Response.json({ id: p.id });
}
