import { isAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { EXPORT_MAX_ROWS, toCsv } from '@/lib/sheet-csv';
import { STATUS_LABEL } from '@/lib/shop';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const rows = await prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: EXPORT_MAX_ROWS + 1, include: { items: true } });
  if (rows.length > EXPORT_MAX_ROWS) return Response.json({ error: `한 번에 ${EXPORT_MAX_ROWS}줄까지 내려받을 수 있어요. 기간을 줄여 주세요.` }, { status: 400 });
  const csv = toCsv(
    ['주문번호', '주문일시', '상태', '금액', '상품', '받는 분', '연락처', '주소', '배송 메모', '선물 메시지', '운송장'],
    rows.map((o) => [o.no, o.createdAt, STATUS_LABEL[o.status] ?? o.status, o.total, o.items.map((i) => `${i.name}${i.optionLabel ? ` (${i.optionLabel})` : ''} x${i.quantity}`).join(' / '), o.shipName, o.shipPhone, o.shipAddress, o.shipMemo, o.giftMessage, o.trackingNo]),
  );
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent('주문목록.csv')}`,
      'Cache-Control': 'no-store',
    },
  });
}
