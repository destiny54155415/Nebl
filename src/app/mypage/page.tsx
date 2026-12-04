import Link from 'next/link';
import { redirect } from 'next/navigation';
import Shell from '@/components/Shell';
import ProfileForm from '@/components/ProfileForm';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const metadata = { title: '마이페이지 — 네블' };

export default async function MyPage() {
  const user = await getSessionUser();
  if (!user) redirect('/auth?next=/mypage');
  const reviews = await prisma.review.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, include: { product: { select: { id: true, name: true } } }, take: 30 });
  return (
    <Shell>
      <section className="ptop">
        <h1 className="kr-serif rv">마이페이지</h1>
        <Link
          href="/orders"
          className="btn-o btn-ink rv"><span>주문 내역 바로가기</span><span>↗</span></Link>
      </section>
      <div className="pbody">
        <div className="twocol">
          <div className="rv"><ProfileForm
            name={user.name ?? ''}
            phone={user.phone ?? ''}
            address={user.address ?? ''}
            email={user.email} /></div>
          <div className="rv">
            <div
              className="eyebrow"
              style={{ marginBottom: 14 }}>MY REVIEWS</div>
            {reviews.length === 0 && <p className="muted">아직 쓴 후기가 없어요. 배송이 끝난 상품에서 후기를 남길 수 있어요.</p>}
            {reviews.map((r) => (
              <div key={r.id} className="rv-row">
                <div className="who">
                  <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                  <Link
                    href={`/products/${r.product.id}`}
                    style={{ textDecoration: 'underline' }}>{r.product.name}</Link>
                  {r.isHidden && <span className="badge">숨김</span>}
                </div>
                <p>{r.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}
