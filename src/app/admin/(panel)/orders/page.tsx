import { requireAdminPage } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { paymentIsTest } from '@/lib/payment';
import { expireStalePending } from '@/lib/shop';
import OrdersAdmin, { type AdminOrder } from '@/components/admin/OrdersAdmin';

export const dynamic = 'force-dynamic';

export default async function AdminOrders() {
  await requireAdminPage();
  await expireStalePending();
  const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 200, include: { items: true, user: { select: { email: true } } } });
  const approving = await prisma.paymentOrder.findMany({ where: { status: 'APPROVING', ref: { not: null } }, select: { ref: true } });
  const check = new Set(approving.map((a) => a.ref));
  const list: AdminOrder[] = orders.map((o) => ({
    id: o.id, no: o.no, createdAt: o.createdAt.toISOString(), status: o.status, total: o.total, title: o.title, trackingNo: o.trackingNo,
    shipName: o.shipName, shipPhone: o.shipPhone, shipAddress: o.shipAddress, shipMemo: o.shipMemo, giftMessage: o.giftMessage, userEmail: o.user.email,
    items: o.items.map((i) => ({ id: i.id, name: i.name, optionLabel: i.optionLabel, quantity: i.quantity })), needsCheck: check.has(o.id),
  }));
  return (
    <div className="space-y-5">
      <div
        className="flex flex-wrap items-center justify-between gap-3">
        <h1
          className="text-xl font-semibold">주문 관리</h1>
        <a
          href="/api/admin/orders/export"
          className="border bg-white px-4 py-2 text-sm">CSV 내려받기</a>
      </div>
      <p
        className="text-sm text-gray-600">상태를 고르면 바로 저장돼요. «배송 시작»은 운송장 번호를 함께 저장하고 고객 주문 내역에 보여요. 취소하면 재고가 자동으로 되돌아가요.</p>
      <OrdersAdmin
        orders={list}
        test={paymentIsTest()} />
    </div>
  );
}
