import Link from 'next/link';
import { notFound } from 'next/navigation';
import Shell from '@/components/Shell';
import BuyBox from '@/components/BuyBox';
import ReviewSection from '@/components/ReviewSection';
import StickyBuy from '@/components/StickyBuy';
import ProductCard from '@/components/ProductCard';
import { moodProductPhoto } from '@/lib/mood-photos';
import { prisma } from '@/lib/prisma';
import { KIND_LABEL, won } from '@/lib/shop';
import { SHIP_LINE } from '@/lib/format';
import RecentViewed from '@/components/RecentViewed';
import { ensureStarterData } from '@/lib/starter-data';
import { aiReady } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await prisma.product.findFirst({ where: { id, isPublished: true }, select: { name: true, tagline: true, description: true, imageUrl: true } }).catch(() => null);
  if (!p) return { title: '네블' };
  return {
    title: `${p.name} — 네블`,
    description: p.tagline || p.description.slice(0, 120),
    openGraph: { title: p.name, description: p.tagline || p.description.slice(0, 120), images: p.imageUrl ? [p.imageUrl] : [] },
  };
}

export default async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await ensureStarterData();
  const ready = await aiReady();
  const p = await prisma.product.findFirst({ where: { id, isPublished: true }, include: { options: { orderBy: { additionalPrice: 'asc' } } } });
  if (!p) notFound();
  // device / set: no oil ingredients or scent facts — only the refill shows them
  const stockText = p.stock <= 0 ? '품절' : p.stock <= 5 ? `${p.stock}개 남음` : '구매 가능';
  const facts: [string, string][] = p.kind === 'device'
    ? [['TYPE', KIND_LABEL[p.kind] ?? p.kind], ['POWER', 'USB-C'], ['INTENSITY', '3단계'], ['STOCK', stockText]]
    : p.kind === 'set'
      ? [['TYPE', KIND_LABEL[p.kind] ?? p.kind], ['INCLUDES', p.volume || '—'], ['POWER', 'USB-C'], ['STOCK', stockText]]
      : [['TYPE', KIND_LABEL[p.kind] ?? p.kind], ['SCENT', p.scentFamily || '—'], ['VOLUME', p.volume || '—'], ['STOCK', stockText]];
  const showIngredients = p.kind === 'refill' && !!p.ingredients;
  const next = (await prisma.product.findFirst({ where: { isPublished: true, id: { not: p.id }, sortOrder: { gte: p.sortOrder } }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }))
    ?? (await prisma.product.findFirst({ where: { isPublished: true, id: { not: p.id } }, orderBy: { sortOrder: 'asc' } }));

  // Cross-sell: device/set → refills, refill → device and set
  const related = await prisma.product.findMany({
    where: { isPublished: true, id: { not: p.id }, kind: p.kind === 'refill' ? { in: ['device', 'set'] } : 'refill' },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    take: 3,
  });
  const relatedTitle = p.kind === 'refill' ? '추천 본체 · 세트' : '추천 리필';
  const relatedSub = p.kind === 'refill' ? '이 향과 함께 쓰기 좋은 본체와 세트예요.' : '이 제품과 잘 맞는 리필 오일이에요.';

  // White vs matte black: shown on device pages, read from the two real products so price and stock stay true
  const devices = p.kind === 'device' ? await prisma.product.findMany({ where: { isPublished: true, kind: 'device' }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }) : [];
  const white = devices.find((d) => d.name.includes('화이트'));
  const black = devices.find((d) => d.name.includes('블랙'));
  const showCompare = !!white && !!black;
  const showIntensity = p.kind === 'device' || p.kind === 'set';
  const stockLabel = (n: number) => (n <= 0 ? '품절' : n <= 5 ? `${n}개 남음` : '구매 가능');

  // What is in the box (the owner's rule: device = body + cable only)
  const checklist = p.kind === 'device'
    ? ['본체 1대', 'USB-C 케이블']
    : p.kind === 'set'
      ? ['본체 1대', 'USB-C 케이블', p.volume ? `리필 오일 · ${p.volume}` : '리필 오일']
      : [`리필 오일 1병${p.volume ? ` (${p.volume})` : ''}`, '본체는 포함되어 있지 않아요'];
  // Use / caution in three short lines, taken from what the owner wrote for this product
  const firstLines = (t: string, n: number) => t.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, n);
  const summary: [string, string][] = [
    ...firstLines(p.usage ?? '', 2).map((t, i): [string, string] => [i === 0 ? '사용 전' : '사용 중', t]),
    ...firstLines(p.caution ?? '', 1).map((t): [string, string] => ['주의', t]),
  ];

  return (
    <Shell tone="photo">
      <StickyBuy
        productId={p.id}
        name={p.name}
        price={p.price}
        stock={p.stock}
        hasOptions={p.options.length > 0} />
      <section className="dhero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.imageUrl || moodProductPhoto(p.kind, p.name)} alt={p.name} />
        <div className="in">
          <Link
            href="/products"
            className="eyebrow">← ALL PRODUCTS</Link>
          <h1 className="kr-serif">{p.name}</h1>
          <div style={{ fontSize: 15 }}>{p.tagline}</div>
        </div>
      </section>
      <nav
        className="subnav"
        aria-label="상품 안내">
        <a href="#overview">OVERVIEW</a>
        <a href="#details">DETAILS</a>
        <a href="#reviews">REVIEWS</a>
        <a
          href="#overview"
          className="push">BUY ↗</a>
      </nav>
      <section
        className="sec"
        id="overview">
        <div className="overview">
          <div className="rv">
            <h2 className="kr-sans">{p.tagline || p.name}</h2>
            <p className="story-t">{p.description}</p>
            <div className="facts">
              {facts.map(([k, v]) => (
                <div key={k}><b>{k}</b><span>{v}</span></div>
              ))}
            </div>
            <div className="infobox">
              <div className="cap">구성품 체크</div>
              <ul className="checklist">
                {checklist.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </div>
            {summary.length > 0 && (
              <div className="infobox">
                <div className="cap">사용 · 주의 한눈에</div>
                <ul className="sum3">
                  {summary.map(([k, v]) => <li key={k + v}><b>{k}</b><span>{v}</span></li>)}
                </ul>
              </div>
            )}
          </div>
          <div className="rv">
            <BuyBox
              productId={p.id}
              basePrice={p.price}
              stock={p.stock}
              options={p.options.map((o) => ({ id: o.id, label: o.label, additionalPrice: o.additionalPrice, stock: o.stock }))} />
            {ready && (
              <p className="muted" style={{ fontSize: 13, marginTop: 14 }}>
                다른 향이 궁금하면 <Link href="/ai-recommend" className="tlink">AI 향 추천</Link>에서 장면·계열·세기로 골라 보세요.
              </p>
            )}
            <div className="infobox safebuy">
              <div className="cap">안심 구매</div>
              <ul className="sum3">
                <li><b>무료배송</b><span>배송비는 네블이 부담해요 · <Link
                  href="/cancellation"
                  style={{ textDecoration: 'underline' }}>배송 안내</Link></span></li>
                <li><b>출고 2~3일</b><span>결제 후 영업일 2~3일 내 출고해요 · <a
                  href="#details"
                  style={{ textDecoration: 'underline' }}>자세히</a></span></li>
                <li><b>미개봉 교환</b><span>미개봉·미사용 상품은 안내된 기간 안에 교환·환불할 수 있어요 · <Link
                  href="/cancellation"
                  style={{ textDecoration: 'underline' }}>환불규정</Link></span></li>
              </ul>
            </div>
          </div>
        </div>
      </section>
      {showIntensity && (
        <section
          className="sec"
          id="intensity">
          <div
            className="eyebrow rv"
            style={{ marginBottom: 20 }}>INTENSITY GUIDE · 향 세기 가이드</div>
          <p
            className="muted rv"
            style={{ margin: '0 0 18px', fontSize: 13 }}>버튼을 누를 때마다 약 → 중 → 강 순서로 바뀌고, 길게 누르면 꺼져요.</p>
          <div className="tbl-wrap rv">
            <table className="tbl">
              <thead><tr><th>세기</th><th>이럴 때 좋아요</th><th>향이 도는 정도</th><th>오일 소진</th></tr></thead>
              <tbody>
                <tr><th scope="row">약</th><td>처음 써 볼 때, 향에 민감할 때, 짧은 출퇴근길</td><td>은은하게 배어요</td><td>가장 오래 가요</td></tr>
                <tr><th scope="row">중</th><td>평소 운전, 혼자 또는 두세 명이 탈 때</td><td>기본 농도로 채워요</td><td>보통이에요</td></tr>
                <tr><th scope="row">강</th><td>장거리 운전, 환기를 자주 해서 향이 빨리 빠질 때</td><td>또렷하게 퍼져요</td><td>가장 빨리 소진돼요</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
      {showCompare && white && black && (
        <section className="sec" id="compare">
          <div
            className="eyebrow rv"
            style={{ marginBottom: 20 }}>WHITE VS MATTE BLACK · 색상 비교</div>
          <div className="tbl-wrap rv">
            <table className="tbl">
              <thead><tr><th></th><th><Link
                href={`/products/${white.id}`}>화이트</Link></th><th><Link
                href={`/products/${black.id}`}>매트 블랙</Link></th></tr></thead>
              <tbody>
                <tr><th scope="row">가격</th><td>{won(white.price)}</td><td>{won(black.price)}</td></tr>
                <tr><th scope="row">마감</th><td>밝은 화이트</td><td>무광 블랙 · 반사가 적어요</td></tr>
                <tr><th scope="row">어울리는 실내</th><td>밝은 톤 실내</td><td>어두운 톤 실내</td></tr>
                <tr><th scope="row">구성</th><td>본체 + USB-C 케이블</td><td>본체 + USB-C 케이블</td></tr>
                <tr><th scope="row">세기 · 전원</th><td>3단계 · USB-C</td><td>3단계 · USB-C</td></tr>
                <tr><th scope="row">재고</th><td>{stockLabel(white.stock)}</td><td>{stockLabel(black.stock)}</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section
        className="sec policies"
        id="details">
        <h2 className="kr-sans rv">{showIngredients ? '성분 · 사용법 ·' : '사용법 ·'}<br />주의사항</h2>
        <div className="rv">
          {showIngredients && <details className="fq" open><summary>성분</summary><p
            style={{ whiteSpace: 'pre-line' }}>{p.ingredients}</p></details>}
          {p.usage && <details className="fq"><summary>사용법</summary><p
            style={{ whiteSpace: 'pre-line' }}>{p.usage}</p></details>}
          {p.caution && <details className="fq"><summary>주의사항</summary><p
            style={{ whiteSpace: 'pre-line' }}>{p.caution}</p></details>}
          <details className="fq" open><summary>배송 · 교환 · 환불</summary>
            <ul className="refund3">
              <li>{SHIP_LINE}</li>
              <li>결제 전 주문은 주문 내역에서 바로 취소할 수 있고, 배송 전이면 취소를 요청해 환불받을 수 있어요.</li>
              <li>불량·오배송은 배송비를 네블이 부담해요. 단순 변심 반품 배송비는 고객님 부담이고, 개봉·사용한 리필 오일은 교환·환불이 어려워요.</li>
            </ul>
            <p>자세한 기준은 <Link
            href="/cancellation"
            style={{ textDecoration: 'underline' }}>환불규정</Link>에서 확인할 수 있어요.</p></details>
        </div>
      </section>
      <section className="sec" id="reviews">
        <div
          className="eyebrow rv"
          style={{ marginBottom: 24 }}>REVIEWS</div>
        <div className="rv"><ReviewSection productId={p.id} /></div>
      </section>
      {related.length > 0 && (
        <section className="sec">
          <div
            className="eyebrow rv"
            style={{ marginBottom: 8 }}>{relatedTitle}</div>
          <p
            className="muted"
            style={{ margin: '0 0 24px', fontSize: 13 }}>{relatedSub}</p>
          <div className="relgrid">
            {related.map((r, i) => (
              <ProductCard
                key={r.id}
                p={r}
                n={i + 1}
                label={r.kind === 'device' ? 'DEVICE' : r.kind === 'set' ? 'SET' : 'REFILL'} />
            ))}
          </div>
        </section>
      )}
      <RecentViewed
        mode="recent"
        currentId={p.id}
        title="최근 본 상품" />
      {next && (
        <Link
          href={`/products/${next.id}`}
          className="nextp rv">
          <span className="eyebrow">NEXT PRODUCT →</span>
          <span className="kr-serif">{next.name}</span>
        </Link>
      )}
    </Shell>
  );
}
