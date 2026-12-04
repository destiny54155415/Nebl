import { isAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { EXPORT_MAX_ROWS, toCsv } from '@/lib/sheet-csv';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const rows = await prisma.restockRequest.findMany({ orderBy: { createdAt: 'desc' }, take: EXPORT_MAX_ROWS + 1, include: { product: { select: { name: true, stock: true } } } });
  if (rows.length > EXPORT_MAX_ROWS) return Response.json({ error: `한 번에 ${EXPORT_MAX_ROWS}줄까지 내려받을 수 있어요. 기간을 줄여 주세요.` }, { status: 400 });
  const csv = toCsv(['상품', '이메일', '요청일시', '현재 재고'], rows.map((r) => [r.product.name, r.email, r.createdAt, r.product.stock]));
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent('재입고요청.csv')}`,
      'Cache-Control': 'no-store',
    },
  });
}
