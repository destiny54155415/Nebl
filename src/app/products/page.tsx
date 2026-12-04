import Link from 'next/link';
import Shell from '@/components/Shell';
import ProductList, { type ListProduct } from '@/components/ProductList';
import RecentViewed from '@/components/RecentViewed';
import { aiReady } from '@/lib/ai';
import { prisma } from '@/lib/prisma';
import { ensureStarterData } from '@/lib/starter-data';

export const dynamic = 'force-dynamic';

export const metadata = { title: '상품 — 네블' };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; search?: string }> }) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 40) : '';
  await ensureStarterData();
  const ready = await aiReady();
  const rows = await prisma.product.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }], include: { options: { select: { id: true } } } });
  const agg = await prisma.review.groupBy({ by: ['productId'], where: { isHidden: false }, _avg: { rating: true }, _count: { _all: true } });
  const stat = new Map(agg.map((a) => [a.productId, { rating: a._avg.rating ?? 0, count: a._count._all }]));
  const products: ListProduct[] = rows.map((p) => ({
    id: p.id, name: p.name, tagline: p.tagline, description: p.description, scentFamily: p.scentFamily, kind: p.kind, volume: p.volume,
    price: p.price, stock: p.stock, imageUrl: p.imageUrl, isSample: p.isSample, sortOrder: p.sortOrder, createdAt: p.createdAt.toISOString(),
    hasOptions: p.options.length > 0,
    rating: stat.get(p.id)?.rating ?? 0, reviewCount: stat.get(p.id)?.count ?? 0,
  }));
  return (
    <Shell>
      <section className="ptop">
        <h1 className="kr-serif rv">모든 향,<br /><em>한자리에</em></h1>
        <p className="aside rv">본체와 리필 오일, 세트까지. 향 계열과 종류로 좁혀 보고, 마음에 드는 하나를 골라 보세요.</p>
        {ready && (
          <p className="aside rv" style={{ marginTop: 12 }}>
            어떤 향이 맞을지 모르겠다면{' '}
            <Link href="/ai-recommend" className="tlink">AI 향 추천</Link>
            에서 장면·계열·세기만 알려 주세요.
          </p>
        )}
      </section>
      <div className="pbody">
        <ProductList products={products} initialQ={q} focusSearch={sp.search === '1'} />
        {ready && (
          <div className="sumbox rv" style={{ maxWidth: 640, marginTop: 56 }}>
            <div className="eyebrow">AI PICK</div>
            <p style={{ margin: '12px 0 18px', fontSize: 15 }}>출퇴근·드라이브·휴식에 맞춰 네블 향을 골라 드려요.</p>
            <Link href="/ai-recommend" className="btn-o btn-ink"><span>AI 향 추천받기</span><span>↗</span></Link>
          </div>
        )}
        <div style={{ marginTop: 70 }}><RecentViewed mode="recent" title="최근 본 상품" /></div>
      </div>
    </Shell>
  );
}
