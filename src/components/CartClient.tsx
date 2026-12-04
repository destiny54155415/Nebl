'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { won, SHIP_LINE } from '@/lib/format';
import SetBanner from '@/components/SetBanner';
import type { CartLine } from '@/lib/cart';
import { moodProductPhoto } from '@/lib/mood-photos';
import { guestKey, readGuest, writeGuest } from '@/lib/guest-cart';

export default function CartClient() {
  const router = useRouter();
  const [lines, setLines] = useState<CartLine[] | null>(null);
  const [total, setTotal] = useState(0);
  const [msg, setMsg] = useState('');
  const [guest, setGuest] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch('/api/cart', { cache: 'no-store' });
    if (r.status === 401) {
      // not logged in: show the cart kept in this browser
      setGuest(true);
      const items = readGuest();
      if (items.length === 0) {
        setLines([]);
        setTotal(0);
        return;
      }
      const g = await fetch('/api/cart/guest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
      const gj = await g.json().catch(() => null);
      if (gj) {
        setLines(gj.lines);
        setTotal(gj.total);
      }
      return;
    }
    setGuest(false);
    const j = await r.json().catch(() => null);
    if (j) {
      setLines(j.lines);
      setTotal(j.total);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setQty = async (l: CartLine, q: number) => {
    setMsg('');
    if (q < 1 || q > 20) return;
    if (q > l.stock) return setMsg(l.stock <= 0 ? '품절된 상품이에요.' : `재고가 ${l.stock}개 남아 있어요.`);
    if (guest) {
      writeGuest(readGuest().map((i) => (guestKey(i) === l.id ? { ...i, quantity: q } : i)));
    } else {
      await fetch(`/api/cart/${l.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quantity: q }) });
    }
    await load();
    router.refresh();
  };
  const remove = async (l: CartLine) => {
    if (guest) writeGuest(readGuest().filter((i) => guestKey(i) !== l.id));
    else await fetch(`/api/cart/${l.id}`, { method: 'DELETE' });
    await load();
    router.refresh();
  };

  if (!lines) return <p className="muted">불러오는 중…</p>;
  if (lines.length === 0) {
    return (
      <div>
        <p
          style={{ fontSize: 16, margin: '0 0 24px' }}>장바구니가 비어 있어요.</p>
        <Link
          href="/products"
          className="btn-s"><span>상품 보러 가기</span><span>↗</span></Link>
      </div>
    );
  }
  const blocked = lines.some((l) => !l.ok);

  return (
    <div className="twocol">
      <div>
        {lines.map((l) => (
          <div key={l.id} className="line">
            <Link
              href={`/products/${l.productId}`}
              className="th">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.imageUrl || moodProductPhoto(l.kind, l.name)} alt={l.name} />
            </Link>
            <div>
              <h3>{l.name}</h3>
              <div
                className="muted"
                style={{ fontSize: 12 }}>{l.optionLabel || '기본'} · {won(l.unit)}</div>
              {!l.ok && <div
                className="err"
                style={{ fontSize: 12 }}>{l.stock <= 0 ? '품절이에요. 삭제해 주세요.' : `재고가 ${l.stock}개뿐이에요. 수량을 줄여 주세요.`}</div>}
            </div>
            <div
              style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="qty">
                <button
                  type="button"
                  onClick={() => void setQty(l, l.quantity - 1)}
                  aria-label="하나 빼기">−</button>
                <span>{l.quantity}</span>
                <button
                  type="button"
                  onClick={() => void setQty(l, l.quantity + 1)}
                  aria-label="하나 더하기">+</button>
              </div>
              <span
                className="price"
                style={{ minWidth: 90, textAlign: 'right' }}>{won(l.unit * l.quantity)}</span>
              <button
                type="button"
                className="chip"
                onClick={() => void remove(l)}>삭제</button>
            </div>
          </div>
        ))}
        {msg && <p className="err">{msg}</p>}
        <SetBanner
          hasSet={lines.some((l) => l.kind === 'set')} />
      </div>
      <aside className="sumbox">
        <div
          className="eyebrow"
          style={{ marginBottom: 12 }}>ORDER SUMMARY</div>
        <div className="r"><span>상품 금액</span><span>{won(total)}</span></div>
        <div className="r"><span>배송비</span><span>무료</span></div>
        <div
          className="r"
          style={{ borderTop: '1px solid var(--hair)', marginTop: 10, paddingTop: 16, alignItems: 'baseline' }}>
          <span>합계</span><span className="t">{won(total)}</span>
        </div>
        <div style={{ marginTop: 20 }}>
          {blocked ? (
            <button
              className="btn-s btn-full"
              disabled><span>재고를 확인해 주세요</span></button>
          ) : (
            guest ? (
              <div
                style={{ display: 'grid', gap: 10 }}>
                <Link
                  href="/auth?next=/checkout"
                  className="btn-s btn-full"><span>로그인하고 주문하기</span><span>→</span></Link>
                <Link
                  href="/auth?next=/checkout&mode=signup"
                  className="btn-o btn-ink btn-full"><span>회원가입하고 주문하기</span><span>→</span></Link>
              </div>
            ) : (
              <Link
                href="/checkout"
                className="btn-s btn-full"><span>주문하기</span><span>→</span></Link>
            )
          )}
          {guest && <p
            className="note"
            style={{ marginTop: 12 }}>결제 전에 로그인 또는 회원가입을 골라 주세요. 담아 둔 상품은 그대로 이어져요. 비회원 주문은 준비 중이에요.</p>}
          <p
            className="shipline"
            style={{ marginTop: 12 }}>{SHIP_LINE}</p>
        </div>
      </aside>
    </div>
  );
}
