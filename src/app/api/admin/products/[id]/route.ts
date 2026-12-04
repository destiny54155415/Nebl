import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { cleanProduct } from '@/lib/admin-product';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const c = cleanProduct(body);
  if ('error' in c) return Response.json({ error: c.error }, { status: 400 });
  const exists = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return Response.json({ error: 'not-found' }, { status: 404 });
  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data: c.data });
    await tx.productOption.deleteMany({ where: { productId: id } });
    if (c.options.length) await tx.productOption.createMany({ data: c.options.map((o) => ({ ...o, productId: id })) });
    // the cart must not point at options that no longer exist
    await tx.cartItem.deleteMany({ where: { productId: id, optionId: { not: null } } });
  });
  return Response.json({ ok: true });
}

/** Quick toggles right in the list: publish / sold out (stock 0) / featured / price / stock. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const { id } = await params;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const data: { isPublished?: boolean; isFeatured?: boolean; stock?: number; price?: number } = {};
  if (typeof b?.isPublished === 'boolean') data.isPublished = b.isPublished;
  if (typeof b?.isFeatured === 'boolean') data.isFeatured = b.isFeatured;
  if (b && 'stock' in b) {
    const n = Number(b.stock);
    if (!Number.isInteger(n) || n < 0 || n > 100000) return Response.json({ error: '재고를 확인해 주세요.' }, { status: 400 });
    data.stock = n;
  }
  if (b && 'price' in b) {
    const n = Number(b.price);
    if (!Number.isInteger(n) || n < 100 || n > 10_000_000) return Response.json({ error: '가격을 확인해 주세요.' }, { status: 400 });
    data.price = n;
  }
  if (!Object.keys(data).length) return Response.json({ error: 'nothing' }, { status: 400 });
  const r = await prisma.product.updateMany({ where: { id }, data });
  return r.count === 1 ? Response.json({ ok: true }) : Response.json({ error: 'not-found' }, { status: 404 });
}
