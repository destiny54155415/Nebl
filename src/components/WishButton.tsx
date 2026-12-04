'use client';
import { useEffect, useState } from 'react';
import { readWish, toggleWish, WISH_EVENT } from '@/lib/wish';

// Heart toggle. Saved only in this browser, no login needed.
export default function WishButton({ productId, label = false }: { productId: string; label?: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(readWish().includes(productId));
    sync();
    window.addEventListener(WISH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WISH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [productId]);
  return (
    <button
      type="button"
      className={`wish${on ? ' on' : ''}${label ? ' wish-l' : ''}`}
      aria-pressed={on}
      aria-label={on ? '관심 상품에서 빼기' : '관심 상품에 담기'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWish(productId);
      }}>
      <span aria-hidden="true">{on ? '♥' : '♡'}</span>
      {label && <span>{on ? '관심 상품에 담았어요' : '관심 상품'}</span>}
    </button>
  );
}
