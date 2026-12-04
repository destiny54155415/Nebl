import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { releaseOrderStock, STATUSES, strip } from '@/lib/shop';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const { id } = await params;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const data: { status?: string; trackingNo?: string; paidAt?: Date } = {};
  if (typeof b?.status === 'string') {
    if (!(STATUSES as readonly string[]).includes(b.status)) return Response.json({ error: 'bad status' }, { status: 400 });
    data.status = b.status;
    if (b.status === 'paid') data.paidAt = new Date();
  }
  if (typeof b?.trackingNo === 'string') data.trackingNo = strip(b.trackingNo, 60);
  if (!Object.keys(data).length) return Response.json({ error: 'nothing' }, { status: 400 });
  const exists = await prisma.order.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!exists) return Response.json({ error: 'not-found' }, { status: 404 });
  await prisma.order.update({ where: { id }, data });
  if (data.status === 'cancelled') await releaseOrderStock(id);
  return Response.json({ ok: true });
}
