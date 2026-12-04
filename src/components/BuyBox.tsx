'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { won, SHIP_LINE } from '@/lib/format';
import WishButton from '@/components/WishButton';
import RestockForm from '@/components/RestockForm';
import { addToCart } from '@/lib/cart-client';

type Opt = { id: string; label: string; additionalPrice: number; stock: number };

export default function BuyBox({ productId, basePrice, stock, options }: { productId: string; basePrice: number; stock: number; options: Opt[] }) {
  const router = useRouter();
  const first = options.find((o) => o.stock > 0 && stock > 0) ?? options[0];
  const [optId, setOptId] = useState(first?.id ?? '');
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const opt = options.find((o) => o.id === optId);
  const avail = opt ? Math.min(opt.stock, stock) : stock;
  const unit = basePrice + (opt?.additionalPrice ?? 0);
  const soldOut = avail <= 0;

  const add = async (goCheckout: boolean) => {
    setBusy(true);
    setMsg('');
    try {
      const res = await addToCart({ productId, optionId: opt?.id ?? null, quantity: qty });
      if (!res.ok) {
        setMsg(res.message);
        return;
      }
      if (goCheckout) router.push(res.mode === 'guest' ? '/auth?next=/checkout' : '/checkout');
      else {
        setMsg(res.message);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ratecard" id="buybox">
      <div className="big">{won(unit)}<small>/ 1개</small></div>
      <p className="shipline">{SHIP_LINE}</p>
      {soldOut ? <p className="lowstock">품절된 상품이에요</p> : avail <= 5 && <p className="lowstock">재고 임박 · 남은 {avail}개</p>}
      {options.length > 0 && (
        <div
          className="field"
          style={{ marginTop: 22 }}>
          <label htmlFor="opt">OPTION</label>
          <select
            id="opt"
            className="sel"
            style={{ width: '100%', marginTop: 6 }}
            value={optId}
            onChange={(e) => { setOptId(e.target.value); setQty(1); }}>
            {options.map((o) => (
              <option
                key={o.id}
                value={o.id}
                disabled={o.stock <= 0 || stock <= 0}>
                {o.label}{o.additionalPrice ? ` (+${won(o.additionalPrice)})` : ''}{o.stock <= 0 ? ' · 품절' : ''}
              </option>
            ))}
          </select>
        </div>
      )}
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '22px 0' }}>
        <div
          className="qty"
          role="group"
          aria-label="수량">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="하나 빼기">−</button>
          <span>{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(Math.max(avail, 1), 20, q + 1))}
            aria-label="하나 더하기">+</button>
        </div>
        <div className="price">{won(unit * qty)}</div>
      </div>
      <div
        style={{ display: 'grid', gap: 10 }}>
        <button
          type="button"
          className="btn-s btn-full"
          disabled={busy || soldOut}
          onClick={() => void add(false)}>
          <span>{soldOut ? '품절된 상품이에요' : '장바구니 담기'}</span><span>↗</span>
        </button>
        <button
          type="button"
          className="btn-o btn-ink btn-full"
          disabled={busy || soldOut}
          onClick={() => void add(true)}>
          <span>바로 구매</span><span>→</span>
        </button>
      </div>
      <div style={{ marginTop: 12 }}><WishButton productId={productId} label /></div>
      {soldOut && <RestockForm productId={productId} />}
      {msg && <p
        className="note"
        role="status"
        style={{ color: 'var(--ink)' }}>{msg}</p>}
      <p className="note">장바구니 담기는 로그인 없이 가능하고, 주문은 로그인 후 이어서 할 수 있어요. 비회원 주문은 준비 중이에요.</p>
    </div>
  );
}
