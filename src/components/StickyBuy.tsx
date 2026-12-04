'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { won } from '@/lib/format';
import { addToCart } from '@/lib/cart-client';

// Stays at the top of the product page once the visitor scrolls past the first screen.
export default function StickyBuy({ productId, name, price, stock, hasOptions }: { productId: string; name: string; price: number; stock: number; hasOptions: boolean }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const soldOut = stock <= 0;

  // Phones: the bar is always pinned to the bottom (price + add). Larger screens: top bar after scrolling past the first screen.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 650px)');
    const on = () => setShow(mq.matches || window.scrollY > 380);
    on();
    window.addEventListener('scroll', on, { passive: true });
    mq.addEventListener('change', on);
    return () => {
      window.removeEventListener('scroll', on);
      mq.removeEventListener('change', on);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle('has-buybar', show);
    return () => document.body.classList.remove('has-buybar');
  }, [show]);

  const go = async () => {
    if (hasOptions) {
      document.getElementById('buybox')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setBusy(true);
    const r = await addToCart({ productId, optionId: null, quantity: 1 });
    setBusy(false);
    setMsg(r.ok ? '담았어요' : r.message);
    window.setTimeout(() => setMsg(''), 2500);
  };

  return (
    <div
      className={`buybar${show ? ' on' : ''}`}
      aria-hidden={!show}>
      <div className="bb-name">{name}</div>
      <div className="bb-price">{hasOptions ? `${won(price)}~` : won(price)}</div>
      {msg && <span
        className="bb-msg"
        role="status">{msg}</span>}
      <button
        type="button"
        className="btn-s"
        disabled={busy || soldOut}
        onClick={() => void go()}
        tabIndex={show ? 0 : -1}>
        <span>{msg || (soldOut ? '품절' : hasOptions ? '옵션 선택' : '장바구니 담기')}</span>
      </button>
      <Link
        href="/cart"
        className="bb-cart"
        tabIndex={show ? 0 : -1}>CART</Link>
    </div>
  );
}
