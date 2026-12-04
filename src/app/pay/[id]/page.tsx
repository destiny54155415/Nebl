import { notFound, redirect } from 'next/navigation';
import Shell from '@/components/Shell';
import TestCheckout from '@/components/TestCheckout';
import CancelOrderButton from '@/components/CancelOrderButton';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { paymentIsTest } from '@/lib/payment';
import { syncPaid, won } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export const metadata = { title: '결제 — 네블' };

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/auth?next=/pay/${id}`);
  await syncPaid(id);
  const order = await prisma.order.findFirst({ where: { id, userId: user.id }, include: { items: true } });
  if (!order) notFound();
  if (order.status !== 'pending') redirect('/orders');
  const test = paymentIsTest();
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">결제하기</h1></section>
      <div className="pbody rv">
        <div className="twocol">
          <div className="formgrid">
            <div className="eyebrow">주문번호 {order.no}</div>
            <p
              style={{ margin: 0, fontSize: 13 }}>
              받는 분 {order.shipName} · {order.shipPhone}<br />{order.shipAddress}{order.shipMemo ? ` (${order.shipMemo})` : ''}
              {order.giftMessage && <><br />선물 메시지: {order.giftMessage}</>}
            </p>
            <TestCheckout
              prepareUrl="/api/payment/prepare"
              body={{ orderId: order.id }}
              test={test}
              label={test ? '테스트 결제하기' : '결제하기'} />
            <p
              className="muted"
              style={{ fontSize: 12, margin: 0 }}>결제가 끝나면 주문 내역에서 상태가 바뀌어요. 2시간 안에 결제하지 않으면 주문이 자동으로 취소돼요.</p>
            <div><CancelOrderButton
              orderId={order.id}
              redirectTo="/orders" /></div>
          </div>
          <aside className="sumbox">
            <div
              className="eyebrow"
              style={{ marginBottom: 12 }}>ORDER</div>
            {order.items.map((i) => (
              <div key={i.id} className="r"><span>{i.name}{i.optionLabel ? ` · ${i.optionLabel}` : ''} × {i.quantity}</span><span>{won(i.unitPrice * i.quantity)}</span></div>
            ))}
            <div
              className="r"
              style={{ borderTop: '1px solid var(--hair)', marginTop: 10, paddingTop: 16, alignItems: 'baseline' }}>
              <span>합계</span><span className="t">{won(order.total)}</span>
            </div>
          </aside>
        </div>
      </div>
    </Shell>
  );
}
