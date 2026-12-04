import Link from 'next/link';
import { redirect } from 'next/navigation';
import Shell from '@/components/Shell';
import CancelOrderButton from '@/components/CancelOrderButton';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { paymentIsTest } from '@/lib/payment';
import { expireStalePending, STATUS_LABEL, syncPaid, won } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export const metadata = { title: '주문 내역 — 네블' };

export default async function OrdersPage() {
  const user = await getSessionUser();
  if (!user) redirect('/auth?next=/orders');
  await expireStalePending();
  const pend = await prisma.order.findMany({ where: { userId: user.id, status: 'pending' }, select: { id: true } });
  for (const o of pend) await syncPaid(o.id);
  const orders = await prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, include: { items: true }, take: 50 });
  const test = paymentIsTest();
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">주문 내역</h1></section>
      <div className="pbody">
        {orders.length === 0 && (
          <div className="rv">
            <p style={{ fontSize: 16 }}>아직 주문이 없어요.</p>
            <Link href="/products" className="btn-s"><span>상품 보러 가기</span><span>↗</span></Link>
          </div>
        )}
        {orders.map((o) => {
          const paidLike = o.status === 'paid' || o.status === 'shipping' || o.status === 'delivered';
          return (
            <article key={o.id} className="ocard rv">
              <div className="oh">
                <div>
                  <div className="cap">{o.no} · {o.createdAt.toLocaleDateString('ko-KR')}</div>
                  <h3
                    style={{ margin: '6px 0 0', fontSize: 17, fontWeight: 500 }}>{o.title}</h3>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="badge">{STATUS_LABEL[o.status] ?? o.status}{test && paidLike ? ' (테스트 결제)' : ''}</span>
                  <div
                    className="price"
                    style={{ marginTop: 6 }}>{won(o.total)}</div>
                </div>
              </div>
              <details
                className="fq"
                style={{ border: 0, marginTop: 8 }}>
                <summary
                  style={{ padding: '10px 0', fontSize: 12 }}>주문 상세 · 배송 현황</summary>
                <div
                  style={{ fontSize: 13, lineHeight: 1.9 }}>
                  {o.items.map((i) => (
                    <div
                      key={i.id}
                      style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                      <Link
                        href={`/products/${i.productId}`}
                        style={{ textDecoration: 'underline' }}>{i.name}{i.optionLabel ? ` · ${i.optionLabel}` : ''} × {i.quantity}</Link>
                      <span>{won(i.unitPrice * i.quantity)}</span>
                    </div>
                  ))}
                  <p style={{ margin: '12px 0 0' }}>받는 분 {o.shipName} · {o.shipPhone}<br />{o.shipAddress}{o.shipMemo ? ` (${o.shipMemo})` : ''}{o.giftMessage && <><br /><span className="giftline">선물 메시지: {o.giftMessage}</span></>}</p>
                  <p style={{ margin: '8px 0 0' }}>
                    배송: {o.status === 'shipping' || o.status === 'delivered' ? (o.trackingNo ? `운송장 ${o.trackingNo}` : '운송장 준비 중') : o.status === 'paid' ? '상품 준비 중' : '—'}
                  </p>
                  {o.status === 'delivered' && <p style={{ margin: '8px 0 0' }}>받은 상품은 상품 페이지에서 후기를 남길 수 있어요.</p>}
                </div>
              </details>
              {o.status === 'pending' && (
                <div
                  style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
                  <Link
                    href={`/pay/${o.id}`}
                    className="btn-s"><span>결제하기</span><span>→</span></Link>
                  <CancelOrderButton orderId={o.id} />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </Shell>
  );
}
