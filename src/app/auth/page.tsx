import { redirect } from 'next/navigation';
import Shell from '@/components/Shell';
import AuthForm from '@/components/AuthForm';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: '로그인 · 회원가입 — 네블' };

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const sp = await searchParams;
  const raw = typeof sp.next === 'string' ? sp.next : '/';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';
  if (await getSessionUser()) redirect(next);
  return (
    <Shell>
      <section className="ptop">
        <h1 className="kr-serif rv">반가워요,<br /><em>네블입니다</em></h1>
        <p className="aside rv">로그인하면 장바구니와 주문 내역, 후기를 한곳에서 볼 수 있어요.</p>
      </section>
      <div className="pbody rv"><AuthForm next={next} initialMode={sp.mode === 'signup' ? 'signup' : 'login'} /></div>
    </Shell>
  );
}
