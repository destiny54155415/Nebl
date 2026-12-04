import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { strip } from '@/lib/shop';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const { id } = await params;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const data: { isHidden?: boolean; reply?: string } = {};
  if (typeof b?.isHidden === 'boolean') data.isHidden = b.isHidden;
  if (typeof b?.reply === 'string') data.reply = strip(b.reply, 500);
  if (!Object.keys(data).length) return Response.json({ error: 'nothing' }, { status: 400 });
  const r = await prisma.review.updateMany({ where: { id }, data });
  return r.count === 1 ? Response.json({ ok: true }) : Response.json({ error: 'not-found' }, { status: 404 });
}
