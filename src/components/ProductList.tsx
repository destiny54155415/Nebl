'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { won, KIND_LABEL } from '@/lib/format';
import { moodProductPhoto } from '@/lib/mood-photos';
import { addToCart } from '@/lib/cart-client';
import WishButton from '@/components/WishButton';

export type ListProduct = {
  id: string; name: string; tagline: string; description: string; scentFamily: string; kind: string; volume: string;
  price: number; stock: number; imageUrl: string; isSample: boolean; sortOrder: number; createdAt: string; rating: number; reviewCount: number;
  hasOptions: boolean;
};

const PAGE = 12;

export default function ProductList({ products, initialQ = '', focusSearch = false }: { products: ListProduct[]; initialQ?: string; focusSearch?: boolean }) {
  const [q, setQ] = useState(initialQ);
  const [kind, setKind] = useState('all');
  const [family, setFamily] = useState('all');
  const [sort, setSort] = useState('pop');
  const [page, setPage] = useState(1);
  const [added, setAdded] = useState<Record<string, string>>({});

  const quickAdd = async (p: ListProduct) => {
    setAdded((a) => ({ ...a, [p.id]: '담는 중…' }));
    const r = await addToCart({ productId: p.id, optionId: null, quantity: 1 });
    setAdded((a) => ({ ...a, [p.id]: r.ok ? '담았어요 ✓' : r.message }));
    window.setTimeout(() => setAdded((a) => { const n = { ...a }; delete n[p.id]; return n; }), 2500);
  };

  const families = useMemo(() => Array.from(new Set(products.map((p) => p.scentFamily).filter(Boolean))), [products]);
  const kinds = useMemo(() => Array.from(new Set(products.map((p) => p.kind))), [products]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = products.filter((p) => (kind === 'all' || p.kind === kind) && (family === 'all' || p.scentFamily === family)
      && (!needle || `${p.name} ${p.tagline} ${p.scentFamily} ${p.description}`.toLowerCase().includes(needle)));
    list = [...list];
    if (sort === 'new') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (sort === 'low') list.sort((a, b) => a.price - b.price);
    else if (sort === 'high') list.sort((a, b) => b.price - a.price);
    // popular: most reviews first, then the owner's own order
    else list.sort((a, b) => b.reviewCount - a.reviewCount || a.sortOrder - b.sortOrder);
    return list;
  }, [products, kind, family, sort, q]);

  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const cur = Math.min(page, pages);
  const slice = shown.slice((cur - 1) * PAGE, cur * PAGE);
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  return (
    <>
      <form
        className="searchbar"
        role="search"
        onSubmit={(e) => e.preventDefault()}>
        <input
          className="inp"
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="상품 검색 (이름, 향, 종류)"
          aria-label="상품 검색"
          maxLength={40}
          autoFocus={focusSearch} />
        <button type="submit" aria-label="검색">⌕</button>
      </form>
      <div className="filters">
        <div
          className="chips"
          role="group"
          aria-label="상품 종류">
          <button
            type="button"
            className="chip"
            aria-pressed={kind === 'all'}
            onClick={() => reset(setKind)('all')}>전체</button>
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              className="chip"
              aria-pressed={kind === k}
              onClick={() => reset(setKind)(k)}>{KIND_LABEL[k] ?? k}</button>
          ))}
        </div>
        <div
          className="chips"
          role="group"
          aria-label="향 계열">
          <button
            type="button"
            className="chip"
            aria-pressed={family === 'all'}
            onClick={() => reset(setFamily)('all')}>모든 향</button>
          {families.map((f) => (
            <button
              key={f}
              type="button"
              className="chip"
              aria-pressed={family === f}
              onClick={() => reset(setFamily)(f)}>{f}</button>
          ))}
        </div>
        <select
          className="sel"
          value={sort}
          onChange={(e) => reset(setSort)(e.target.value)}
          aria-label="정렬">
          <option value="pop">인기순</option>
          <option value="new">신상품</option>
          <option value="low">낮은 가격순</option>
          <option value="high">높은 가격순</option>
        </select>
      </div>
      <div className="count">{String(shown.length).padStart(2, '0')} PRODUCTS</div>
      {slice.length === 0 && <p
        className="muted"
        style={{ padding: '40px 0' }}>조건에 맞는 상품이 아직 없어요.</p>}
      {slice.map((p) => (
        <article key={p.id} className="lcard">
          <Link
            href={`/products/${p.id}`}
            className="lph"
            aria-label={p.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.imageUrl || moodProductPhoto(p.kind, p.name)}
              alt={p.name}
              loading="lazy"
              className="art" />
          </Link>
          <div>
            <div className="lc-top"><div className="cap">{KIND_LABEL[p.kind] ?? p.kind} · {won(p.price)}</div><WishButton productId={p.id} /></div>
            <h2 className="kr-serif">{p.name}</h2>
            <p className="kor">{p.tagline}</p>
            <p className="d">{p.description}</p>
            <div className="tags">
              {p.scentFamily && <span className="tag">{p.scentFamily}</span>}
              {p.volume && <span className="tag">{p.volume}</span>}
              {p.reviewCount > 0 && <span className="tag">★ {p.rating.toFixed(1)} ({p.reviewCount})</span>}
              {p.stock <= 0 && <span className="tag">품절</span>}
              {p.stock > 0 && p.stock <= 5 && <span className="tag lowstock">남은 {p.stock}개</span>}
            </div>
            <div className="lc-bottom">
              <span className="price">{won(p.price)}</span>
              <Link
                href={`/products/${p.id}`}
                className="tlink"
                style={{ margin: 0 }}>자세히 보기 ↗</Link>
            </div>
            <div className="lc-add">
              {p.stock <= 0 ? (
                <span className="muted">품절된 상품이에요</span>
              ) : p.hasOptions ? (
                <Link
                  href={`/products/${p.id}#buybox`}
                  className="btn-o btn-ink"><span>옵션 고르고 담기</span><span>→</span></Link>
              ) : (
                <button
                  type="button"
                  className="btn-o btn-ink"
                  disabled={added[p.id] === '담는 중…'}
                  onClick={() => void quickAdd(p)}><span>장바구니 담기</span><span>↗</span></button>
              )}
              {added[p.id] && <span
                className="note"
                role="status">{added[p.id]}</span>}
            </div>
          </div>
        </article>
      ))}
      {pages > 1 && (
        <div className="pager">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              className="chip"
              aria-pressed={cur === i + 1}
              onClick={() => { setPage(i + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{i + 1}</button>
          ))}
        </div>
      )}
    </>
  );
}
