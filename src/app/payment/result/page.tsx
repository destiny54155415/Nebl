import Link from 'next/link';
import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import { syncPaid, won } from '@/lib/shop';
import { moodProductPhoto } from '@/lib/mood-photos';

export const dynamic = 'force-dynamic';
export const metadata = { title: '결제 결과 — 네블' };

export default async function PaymentResult({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const sp = await searchParams;
  const no = typeof sp.order === 'string' ? sp.order.slice(0, 64) : '';
  // never trust the status in the address — read our own record
  const pay = no ? await prisma.paymentOrder.findUnique({ where: { mxIssueNo: no } }) : null;
  if (pay?.status === 'PAID' && pay.ref) await syncPaid(pay.ref);
  // After a paid order: suggest one refill the buyer did not just order (a different scent first)
  let nextRefill: { id: string; name: string; price: number; imageUrl: string; kind: string; tagline: string } | null = null;
  if (pay?.status === 'PAID' && pay.ref) {
    const bought = await prisma.orderItem.findMany({ where: { orderId: pay.ref }, select: { productId: true, product: { select: { scentFamily: true } } } });
    const ids = bought.map((b) => b.productId);
    const fams = bought.map((b) => b.product.scentFamily).filter(Boolean);
    const pool = await prisma.product.findMany({
      where: { isPublished: true, kind: 'refill', stock: { gt: 0 }, id: { notIn: ids } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, price: true, imageUrl: true, kind: true, tagline: true, scentFamily: true },
    });
    const pick = pool.find((r) => !fams.includes(r.scentFamily)) ?? pool[0];
    if (pick) nextRefill = { id: pick.id, name: pick.name, price: pick.price, imageUrl: pick.imageUrl, kind: pick.kind, tagline: pick.tagline };
  }
  const label =
    pay?.status === 'PAID' ? '결제가 완료됐어요' : pay?.status === 'APPROVING' ? '결제 확인 중입니다' : pay?.status === 'PENDING' ? '결제가 아직 끝나지 않았어요' : '결제를 확인하지 못했어요';
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">{label}</h1></section>
      <div className="pbody rv">
        {pay?.test && (
          <p
            className="testnote"
            role="note">개발계(테스트) 결제입니다. 실제로 청구되지 않았습니다.</p>
        )}
        {pay && <p style={{ fontSize: 15 }}>{pay.orderName} · {won(pay.amount)}</p>}
        {pay?.status === 'APPROVING' && <p className="muted">결제 확인 중입니다. 잠시 후 주문 내역에서 다시 확인해 주세요.</p>}
        {!pay && <p className="muted">결제 정보를 찾을 수 없어요.</p>}
        {nextRefill && (
          <Link
            href={`/products/${nextRefill.id}`}
            className="nextrefill">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={nextRefill.imageUrl || moodProductPhoto(nextRefill.kind, nextRefill.name)}
              alt=""
              loading="lazy" />
            <span>
              <span
                className="cap"
                style={{ color: 'var(--olive)' }}>다음엔 이 향은 어때요?</span>
              <b>{nextRefill.name}</b>
              <span style={{ fontSize: 12 }}>{nextRefill.tagline} · {won(nextRefill.price)} ↗</span>
            </span>
          </Link>
        )}
        <div
          style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
          <Link
            href="/orders"
            className="btn-s"><span>주문 내역 보기</span><span>→</span></Link>
          <Link
            href="/products"
            className="btn-o btn-ink"><span>쇼핑 계속하기</span><span>↗</span></Link>
        </div>
      </div>
    </Shell>
  );
}
