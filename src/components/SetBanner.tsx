'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { won } from '@/lib/format';
import { moodProductPhoto } from '@/lib/mood-photos';

type P = { id: string; name: string; price: number; imageUrl: string; kind: string };

// «First purchase» suggestion in the cart: the season set, unless it is already in the cart
export default function SetBanner({ hasSet }: { hasSet: boolean }) {
  const [p, setP] = useState<P | null>(null);
  useEffect(() => {
    if (hasSet) return;
    let live = true;
    fetch('/api/promo/set', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && j?.set && j.firstPurchase && setP(j.set))
      .catch(() => null);
    return () => {
      live = false;
    };
  }, [hasSet]);
  if (hasSet || !p) return null;
  return (
    <Link
      href={`/products/${p.id}`}
      className="setbanner">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={p.imageUrl || moodProductPhoto(p.kind, p.name)}
        alt=""
        loading="lazy" />
      <span>
        <span className="cap">첫 구매라면 · 시즌 세트 추천</span>
        <b>{p.name}</b>
        <span className="sb-sub">개별보다 13,000원 저렴 · {won(p.price)} ↗</span>
      </span>
    </Link>
  );
}
