'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { won } from '@/lib/format';
import { moodProductPhoto } from '@/lib/mood-photos';
import { pushRecent, readRecent, readWish, WISH_EVENT } from '@/lib/wish';
import WishButton from '@/components/WishButton';

type Item = { id: string; name: string; kind: string; price: number; imageUrl: string; stock: number };

// mode "recent": recently viewed row (records `currentId` when given) · mode "wish": the wishlist grid
export default function RecentViewed({ mode = 'recent', currentId, title }: { mode?: 'recent' | 'wish'; currentId?: string; title?: string }) {
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    if (mode === 'recent' && currentId) pushRecent(currentId);
    let live = true;
    const load = async () => {
      const ids = (mode === 'wish' ? readWish() : readRecent()).filter((i) => i !== currentId).slice(0, 12);
      if (ids.length === 0) return live && setItems([]);
      const r = await fetch('/api/products/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) }).catch(() => null);
      const j = r && r.ok ? await r.json().catch(() => null) : null;
      if (!live) return;
      const map = new Map<string, Item>((j?.items ?? []).map((p: Item) => [p.id, p]));
      setItems(ids.map((i) => map.get(i)).filter((p): p is Item => !!p));
    };
    void load();
    if (mode === 'wish') window.addEventListener(WISH_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(WISH_EVENT, load);
    };
  }, [mode, currentId]);

  if (!items) return null;
  if (items.length === 0) {
    return mode === 'wish' ? (
      <div>
        <p
          style={{ fontSize: 16, margin: '0 0 24px' }}>아직 담은 관심 상품이 없어요. 상품의 ♡를 눌러 보세요.</p>
        <Link
          href="/products"
          className="btn-s"><span>상품 보러 가기</span><span>↗</span></Link>
      </div>
    ) : null;
  }
  return (
    <section
      className={mode === 'recent' ? 'sec' : undefined}>
      {title && <div
        className="eyebrow"
        style={{ marginBottom: 20 }}>{title}</div>}
      <div className="recent-row">
        {items.map((p) => (
          <div
            key={p.id}
            className="recent-item">
            <Link
              href={`/products/${p.id}`}
              className="recent-link">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.imageUrl || moodProductPhoto(p.kind, p.name)}
                alt={p.name}
                loading="lazy" />
              <span className="recent-name">{p.name}</span>
              <span className="recent-price">{p.stock <= 0 ? '품절' : won(p.price)}</span>
            </Link>
            {mode === 'wish' && <WishButton productId={p.id} />}
          </div>
        ))}
      </div>
    </section>
  );
}
