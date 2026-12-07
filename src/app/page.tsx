import Link from 'next/link';
import Shell from '@/components/Shell';
import Loader from '@/components/Loader';
import Hero from '@/components/Hero';
import ProductCard from '@/components/ProductCard';
import { SceneArt } from '@/components/ProductArt';
import { prisma } from '@/lib/prisma';
import { SHIP_TEXT } from '@/lib/format';
import { ensureStarterData } from '@/lib/starter-data';
import { getSitePhotos } from '@/lib/site-photos';
import { aiReady } from '@/lib/ai';

export const dynamic = 'force-dynamic';

const RITUALS = [
  { t: 'MORNING', h: ['출근길엔 시트러스로', '잠을 깨우고'], p: '자몽과 레몬 껍질의 산뜻한 향이 시동과 함께 퍼져요. 커피 한 모금 같은 첫 향이에요.', scent: '시트러스 로드' },
  { t: 'AFTERNOON', h: ['점심 뒤 졸음엔', '허브로 환기하듯'], p: '로즈마리와 유칼립투스 향이 머리를 맑게 해 줘요. 창문을 조금 연 듯한 가벼움이에요.', scent: '포레스트 허브' },
  { t: 'NIGHT', h: ['퇴근길엔 우디로', '천천히 내려놓기'], p: '시더우드의 차분한 나무 향이 하루의 긴장을 풀어 줘요. 드라이브가 조금 더 길었으면 하는 날에 어울려요.', scent: '우디 시더' },
];

const FAQ = [
  { q: '물이나 열을 쓰나요?', a: '쓰지 않아요. 네블은 오일을 미세한 입자로 날리는 네뷸라이저 방식이라, 물이 없고 열도 쓰지 않아요. 차 안이 눅눅해지거나 뜨거워지지 않아요.' },
  { q: '어디에 설치하나요?', a: '컵홀더에 올려 두는 것이 기본이고, 송풍구 근처에도 둘 수 있어요. USB-C 케이블로 차량 충전 포트에 연결해 사용해요. 운전 중에도 안정적으로 두기 쉬운 크기로 만들었어요.' },
  { q: '향은 얼마나 가나요?', a: '리필 오일 10ml 기준이며, 세기·사용 시간에 따라 달라요. 약하게 짧게 쓰면 더 오래 가고, 세게 오래 틀면 더 빨리 소진돼요. 향이 약해지면 리필을 갈아 끼우면 됩니다.' },
  { q: '처음엔 어떤 향이 좋아요?', a: '처음이면 시즌 세트, 향만 고르면 리필·본체를 고르세요. AI 향 추천에서 쓰는 장면·좋아하는 계열·세기를 고르면 네블 상품 중 하나를 골라 드리기도 해요.' },
  { q: '본체만 사도 되나요?', a: '가능해요. 본체(네블 에어)만 구매한 뒤 리필 오일을 따로 고를 수 있어요. 처음이면 본체와 향이 함께 있는 시즌 세트가 편합니다.' },
  { q: '배송은 얼마나 걸리나요?', a: `${SHIP_TEXT}되고, 택배 일정에 따라 도착해요. 배송비는 하단 배송 안내에서 확인할 수 있어요.` },
  { q: '교환·환불은 어떻게 하나요?', a: '이용약관과 환불규정 페이지를 확인해 주세요. 미개봉·미사용은 안내된 기간 안에 요청할 수 있고, 사용한 오일·개봉 상품은 교환·환불이 어려울 수 있어요.' },
  { q: '문의는 어디로 하나요?', a: '하단 고객센터(전화·이메일)로 연락해 주세요. 평일 10:00–17:00에 응대합니다. (연락처는 등록 후 표시됩니다.)' },
];

export default async function Home() {
  await ensureStarterData();
  const [photos, ready] = await Promise.all([getSitePhotos(), aiReady()]);
  // Same products, same order as /products.
  const picked = await prisma.product.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
  // Ritual links go to the refill with that scent; if it is hidden or renamed, fall back to the product list.
  const scentHref = (scent: string) => {
    const hit = picked.find((p) => p.kind === 'refill' && p.name.includes(scent));
    return hit ? `/products/${hit.id}` : '/products';
  };
  // «most added right now»: the product in the most carts; with no carts yet, the first in-stock set
  const hot = await prisma.cartItem.groupBy({ by: ['productId'], _sum: { quantity: true }, orderBy: { _sum: { quantity: 'desc' } }, take: 5 }).catch(() => []);
  const hotProduct = hot.map((h) => picked.find((p) => p.id === h.productId && p.stock > 0)).find(Boolean)
    ?? picked.find((p) => p.kind === 'set' && p.stock > 0);
  const setProduct = picked.find((p) => p.kind === 'set' && p.stock > 0);
  const reviews = await prisma.review.findMany({
    where: { isHidden: false, rating: { gte: 4 }, product: { isPublished: true } },
    orderBy: { createdAt: 'desc' },
    take: 3,
    include: { product: { select: { name: true } } },
  });

  return (
    <Shell tone="photo">
      <Loader />
      <Hero photos={photos.hero} />
      {(hotProduct || setProduct) && (
        <div className="hotline">
          {hotProduct && (
            <Link
              href={`/products/${hotProduct.id}`}
              className="hl-item">
              <span className="cap">지금 가장 많이 담는</span>
              <b>{hotProduct.name}</b>
              <span>₩{hotProduct.price.toLocaleString('ko-KR')} ↗</span>
            </Link>
          )}
          {setProduct && (
            <Link
              href={`/products/${setProduct.id}`}
              className="hl-item hl-set">
              <span className="cap">SET 추천</span>
              <b>{setProduct.name}</b>
              <span>개별보다 13,000원 저렴 · ₩{setProduct.price.toLocaleString('ko-KR')} ↗</span>
            </Link>
          )}
        </div>
      )}
      <section className="sec intro">
        <div className="eyebrow rv">ABOUT NEBL</div>
        <h2 className="kr-sans rv">
          물 없이, 열 없이.<br />한 방울의 <b>향</b>이 차 안 가득 퍼지는 시간.
        </h2>
        <div className="row rv">
          <div className="sun" aria-hidden="true">☼</div>
          <p>
            네블은 차량용 네뷸라이저 디퓨저와 향 오일을 만들어요. 크기는 작게, 향은 또렷하게 — 컵홀더에 쏙 들어가는 본체에 계절과 기분에 맞춘 리필 오일을 갈아 끼우기만 하면 돼요.
            운전하는 시간이 하루 중 가장 편안한 시간이 되도록, 은은하지만 오래 가는 향만 골랐어요.
          </p>
        </div>
      </section>
      <section className="sec" style={{ paddingTop: 20 }}>
        <div className="sec-head rv">
          <h2 className="kr-serif">오늘의 향을<br /><em>골라 보세요</em></h2>
          <p>세트·본체·리필을 한눈에 골라 보세요.</p>
        </div>
        <div className="hgrid">
          {picked.map((p, i) => (
            <ProductCard
              key={p.id}
              p={p}
              n={i + 1}
              label={p.kind === 'device' ? 'DEVICE' : p.kind === 'set' ? 'SET' : 'REFILL'} />
          ))}
        </div>
        <Link href="/products" className="tlink rv">전체 상품 보기 ↗</Link>
      </section>
      <section className="band">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photos.band ? <img src={photos.band} alt="" loading="lazy" /> : <SceneArt cx={900} />}
        <h2 className="kr-serif rv">한 방울이면<br /><em>충분해요</em></h2>
        {ready ? (
          <>
            <p className="rv">출퇴근·드라이브·휴식 장면과 좋아하는 향 계열만 알려 주세요. AI가 네블 상품 중 어울리는 향을 골라 드려요.</p>
            <div className="rv" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link href="/ai-recommend" className="btn-o"><span>AI 향 추천받기</span><span>↗</span></Link>
              <Link href="/products" className="btn-o"><span>상품 보러 가기</span><span>↗</span></Link>
            </div>
          </>
        ) : (
          <>
            <p className="rv">AI 기능 준비 중 · 상품에서 직접 골라 보세요</p>
            <div className="rv"><Link href="/products" className="btn-o"><span>상품 보러 가기</span><span>↗</span></Link></div>
          </>
        )}
      </section>
      <section className="sec">
        <div className="rituals">
          {RITUALS.map((r, i) => (
            <div key={r.t} className="rit rv">
              <div className="cap">{String(i + 1).padStart(2, '0')} / {r.t}</div>
              <h3>{r.h[0]}<br />{r.h[1]}</h3>
              <p>{r.p}</p>
              <Link
                href={scentHref(r.scent)}
                className="tlink"
                style={{ marginTop: 14 }}>{r.scent} 보러 가기 ↗</Link>
            </div>
          ))}
        </div>
      </section>
      {reviews.length > 0 && (
        <section className="reviews-band">
          <div
            className="eyebrow rv"
            style={{ marginBottom: 26 }}>WHAT DRIVERS SAY</div>
          <div className="rv-grid">
            {reviews.map((r) => (
              <div key={r.id} className="rv-item rv">
                <div
                  className="stars"
                  aria-label={`별점 ${r.rating}점`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                <p>{r.content}</p>
                <div className="cap muted">{r.authorName} · {r.product.name}{r.isSample ? ' · 샘플 후기' : ''}</div>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="sec story">
        <div className="pic rv">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photos.story ? <img
            src={photos.story}
            alt="네블 디퓨저"
            loading="lazy" /> : <>
            <SceneArt cx={800} />
            <span className="art-cap">ILLUSTRATION</span>
          </>}
        </div>
        <div className="rv">
          <div className="eyebrow">OUR STORY</div>
          <h2 className="kr-sans">연기도, 젖는 것도 없이<br />향만 남기는 방법.</h2>
          <p>차 안은 작고, 향은 금방 진해져요. 그래서 네블은 오래 머물러도 부담스럽지 않은 농도를 먼저 정하고, 그 안에서 가장 좋은 향을 골랐어요.</p>
          <p>본체는 한 번 사면 계속 쓰고, 향은 기분에 따라 바꿔 끼우면 돼요. 오늘은 시트러스, 내일은 우디 — 같은 차가 매일 조금씩 다른 공간이 돼요.</p>
          <Link
            href="/products"
            className="tlink"
            style={{ marginTop: 20 }}>상품 보러 가기 ↗</Link>
        </div>
      </section>
      <section className="sec faq">
        <h2 className="kr-serif rv">자주 묻는<br /><em>질문</em></h2>
        <div className="rv">
          {FAQ.map((f) => (
            <details key={f.q} className="fq">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </Shell>
  );
}
