import Shell from '@/components/Shell';
import CartClient from '@/components/CartClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: '장바구니 — 네블' };

export default function CartPage() {
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">장바구니</h1></section>
      <div className="pbody rv"><CartClient /></div>
    </Shell>
  );
}
