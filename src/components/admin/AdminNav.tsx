'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function AdminNav({ badges }: { badges: { orders: number; reviews: number; restock?: number } }) {
  const path = usePathname();
  const router = useRouter();
  const items = [
    { href: '/admin', label: '홈', badge: 0 },
    { href: '/admin/products', label: '상품', badge: 0 },
    { href: '/admin/photos', label: '홈 사진', badge: 0 },
    { href: '/admin/orders', label: '주문', badge: badges.orders },
    { href: '/admin/reviews', label: '리뷰', badge: badges.reviews },
    { href: '/admin/restock', label: '재입고 알림', badge: badges.restock ?? 0 },
    { href: '/admin/ai', label: 'AI 설정', badge: 0 },
    { href: '/admin/password', label: '비밀번호 변경', badge: 0 },
  ];
  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };
  return (
    <header
      className="border-b bg-white"
      style={{ borderColor: '#373d2d33' }}>
      <div
        className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center gap-x-5 gap-y-1">
        <Link
          href="/admin"
          className="font-semibold py-3 mr-2"
          style={{ color: '#373d2d' }}>네블 관리자</Link>
        <nav
          className="flex flex-wrap gap-x-4 text-sm">
          {items.map((i) => {
            const on = i.href === '/admin' ? path === '/admin' : path.startsWith(i.href);
            return (
              <Link
                key={i.href}
                href={i.href}
                className="py-3 inline-flex items-center gap-1"
                style={{ color: on ? '#5b6338' : '#555', fontWeight: on ? 600 : 400 }}>
                {i.label}
                {i.badge > 0 && <span
                  className="text-xs text-white rounded-full px-1.5"
                  style={{ background: '#a2412f' }}>{i.badge}</span>}
              </Link>
            );
          })}
        </nav>
        <div
          className="ml-auto flex gap-4 text-sm">
          <Link
            href="/"
            target="_blank"
            className="py-3 text-gray-500">쇼핑몰 보기 ↗</Link>
          <button
            onClick={() => void logout()}
            className="py-3 text-gray-500">로그아웃</button>
        </div>
      </div>
    </header>
  );
}
