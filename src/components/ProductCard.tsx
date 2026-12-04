import Link from 'next/link';
import { won } from '@/lib/shop';
import { moodProductPhoto } from '@/lib/mood-photos';
import WishButton from '@/components/WishButton';

export type CardProduct = { id: string; name: string; kind: string; tagline: string; scentFamily: string; price: number; imageUrl: string; stock: number; isSample: boolean };

export default function ProductCard({ p, n, label }: { p: CardProduct; n: number; label: string }) {
  return (
    <Link
      href={`/products/${p.id}`}
      className="pcard rv">
      <div className="ph">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={p.imageUrl || moodProductPhoto(p.kind, p.name)}
          alt={p.name}
          loading="lazy"
          className="art" />
        {p.stock <= 0 && <span className="sold">SOLD OUT</span>}
        <span
          style={{ position: 'absolute', right: 6, top: 6, background: '#f2eee4cc', zIndex: 2 }}><WishButton productId={p.id} /></span>
        <span className="arrow">↗</span>
      </div>
      <div className="meta">
        <span>{String(n).padStart(2, '0')} / {label}</span>
        <span>{won(p.price)}</span>
      </div>
      <h3 className="kr-serif">{p.name}</h3>
      <p className="feat">{p.tagline}{p.scentFamily ? ` · ${p.scentFamily}` : ''}</p>
      {p.stock > 0 && p.stock <= 5 && <p
        className="feat lowstock"
        style={{ marginTop: 4 }}>남은 {p.stock}개</p>}
      {p.kind === 'set' && <p
        className="feat"
        style={{ marginTop: 4 }}>개별보다 13,000원 저렴</p>}
    </Link>
  );
}
