import Link from 'next/link';
import { redirect } from 'next/navigation';
import Shell from '@/components/Shell';
import CheckoutForm from '@/components/CheckoutForm';
import { getSessionUser } from '@/lib/auth';
import { loadCart } from '@/lib/cart';
import { paymentIsTest } from '@/lib/payment';

export const dynamic = 'force-dynamic';
export const metadata = { title: '주문 — 네블' };

export default async function CheckoutPage() {
  const user = await getSessionUser();
  if (!user) redirect('/auth?next=/checkout');
  const lines = await loadCart(user.id);
  const blocked = lines.some((l) => !l.ok);
  const total = lines.reduce((s, l) => s + l.unit * l.quantity, 0);
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">주문하기</h1></section>
      <div className="pbody rv">
        {lines.length === 0 ? (
          <div>
            <p style={{ fontSize: 16 }}>주문할 상품이 없어요.</p>
            <Link href="/products" className="btn-s"><span>상품 보러 가기</span><span>↗</span></Link>
          </div>
        ) : blocked ? (
          <div>
            <p style={{ fontSize: 16 }}>재고가 부족하거나 판매가 끝난 상품이 있어요. 장바구니에서 확인해 주세요.</p>
            <Link href="/cart" className="btn-s"><span>장바구니로</span><span>→</span></Link>
          </div>
        ) : (
          <CheckoutForm
            lines={lines.map((l) => ({ id: l.id, name: l.name, optionLabel: l.optionLabel, unit: l.unit, quantity: l.quantity }))}
            total={total}
            test={paymentIsTest()}
            defaults={{ name: user.name ?? '', phone: user.phone ?? '', address: user.address ?? '' }} />
        )}
      </div>
    </Shell>
  );
}
