'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { SceneArt } from '@/components/ProductArt';
import { CART_EVENT, guestCount } from '@/lib/guest-cart';

type Sess = { user: { name: string | null; email: string } | null; cartCount: number };

/** Short label for the header account slot — name first, else email local-part. */
function shortIdentity(user: { name: string | null; email: string }): string {
  const name = user.name?.trim();
  if (name) return name.length > 16 ? `${name.slice(0, 15)}…` : name;
  const local = user.email.split('@')[0]?.trim() || user.email;
  return local.length > 16 ? `${local.slice(0, 15)}…` : local;
}

export default function SiteHeader({ tone = 'ink', menuPhoto, aiReady = false }: { tone?: 'photo' | 'ink'; menuPhoto: string; aiReady?: boolean }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [sess, setSess] = useState<Sess>({ user: null, cartCount: 0 });
  const [guestN, setGuestN] = useState(0);
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    const sync = () => setGuestN(guestCount());
    sync();
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    let live = true;
    fetch('/api/session', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && j && setSess(j))
      .catch(() => null);
    return () => {
      live = false;
    };
  }, [path]);

  useEffect(() => {
    dlg.current?.close();
  }, [path]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    setSess({ user: null, cartCount: 0 });
    dlg.current?.close();
    router.push('/');
    router.refresh();
  };

  const links: { href: string; label: string; disabled?: boolean }[] = [
    { href: '/', label: '홈' },
    { href: '/products', label: '상품' },
    { href: '/ai-recommend', label: aiReady ? 'AI 향 추천' : 'AI 향 추천 (준비 중)', disabled: !aiReady },
    { href: '/wishlist', label: '관심 상품' },
    { href: '/cart', label: '장바구니' },
    { href: sess.user ? '/orders' : '/auth', label: sess.user ? '주문 내역' : '로그인' },
    ...(sess.user ? [{ href: '/mypage', label: '마이페이지' }] : []),
  ];

  return (
    <>
      <header
        className={`hdr ${tone === 'ink' ? 'ink' : ''}`}>
        {aiReady ? (
          <Link href="/ai-recommend" className="l">SHOP · AI 향 추천 ↗</Link>
        ) : (
          <span className="l" aria-disabled="true">SHOP · AI 준비 중</span>
        )}
        <Link
          href="/"
          className="brand"
          aria-label="네블 홈">
          <b>네블</b>
          <small>NEBULIZER DIFFUSER</small>
        </Link>
        <div className="r">
          <Link
            href="/products?search=1"
            className="srch"
            aria-label="상품 검색">⌕</Link>
          {sess.user ? (
            <Link
              href="/mypage"
              className="acct"
              title={sess.user.email}
              aria-label={`로그인됨: ${sess.user.email}`}>
              {shortIdentity(sess.user)}
            </Link>
          ) : (
            <Link
              href="/auth"
              className="acct login"
              style={{ padding: '12px 0', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
              LOGIN
            </Link>
          )}
          <Link
            href="/cart"
            style={{ padding: '12px 0', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>CART {sess.user ? sess.cartCount : guestN}</Link>
          <button
            type="button"
            onClick={() => dlg.current?.showModal()}
            aria-haspopup="dialog">MENU ☰</button>
        </div>
      </header>
      <dialog
        ref={dlg}
        className="menu"
        aria-label="메뉴">
        <div className="menu-in">
          <div className="menu-top">
            <span />
            <Link
              href="/"
              className="brand"
              style={{ textAlign: 'center' }}>
              <b
                style={{ fontFamily: 'var(--serif)', fontWeight: 300, fontSize: 34, letterSpacing: '.04em' }}>네블</b>
            </Link>
            <button
              type="button"
              onClick={() => dlg.current?.close()}>CLOSE ×</button>
          </div>
          <form
            className="menu-search"
            role="search"
            style={{ gridColumn: '1 / -1' }}
            onSubmit={(e) => {
              e.preventDefault();
              const v = (new FormData(e.currentTarget).get('q') as string | null)?.trim() ?? '';
              dlg.current?.close();
              router.push(v ? `/products?q=${encodeURIComponent(v.slice(0, 40))}` : '/products?search=1');
            }}>
            <input
              name="q"
              type="search"
              placeholder="상품 검색"
              aria-label="상품 검색"
              maxLength={40} />
            <button type="submit" aria-label="검색">⌕</button>
          </form>
          <nav className="menu-links">
            {links.map((l, i) =>
              l.disabled ? (
                <span key={l.href + l.label} aria-disabled="true">
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {l.label}
                </span>
              ) : (
                <Link key={l.href + l.label} href={l.href}>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {l.label}
                </Link>
              ),
            )}
            {sess.user && (
              <a
                href="#logout"
                onClick={(e) => { e.preventDefault(); void logout(); }}>
                <span>{String(links.length + 1).padStart(2, '0')}</span>
                로그아웃
              </a>
            )}
          </nav>
          <div className="menu-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {menuPhoto ? <img src={menuPhoto} alt="" /> : <SceneArt cx={800} />}
          </div>
        </div>
      </dialog>
    </>
  );
}
