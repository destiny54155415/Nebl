import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Mark restock requests as handled (deletes them): one request (?id=) or every request of a product (?productId=)
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const u = new URL(req.url);
  const id = u.searchParams.get('id');
  const productId = u.searchParams.get('productId');
  if (id) await prisma.restockRequest.deleteMany({ where: { id: id.slice(0, 60) } });
  else if (productId) await prisma.restockRequest.deleteMany({ where: { productId: productId.slice(0, 60) } });
  else return Response.json({ error: 'bad request' }, { status: 400 });
  return Response.json({ ok: true });
}
