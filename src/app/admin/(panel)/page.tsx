import Link from 'next/link';
import { requireAdminPage } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { PaymentAdminNotice } from '@/components/TestCheckout';
import { paymentIsTest } from '@/lib/payment';
import { won } from '@/lib/shop';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  await requireAdminPage();
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const [todayOrders, todayPaid, toShip, approving, lowStock, newReviews] = await Promise.all([
    prisma.order.count({ where: { createdAt: { gte: since } } }),
    prisma.order.aggregate({ where: { createdAt: { gte: since }, status: { in: ['paid', 'shipping', 'delivered'] } }, _sum: { total: true } }),
    prisma.order.count({ where: { status: 'paid' } }),
    prisma.paymentOrder.count({ where: { status: 'APPROVING' } }),
    prisma.product.count({ where: { isPublished: true, stock: { lte: 5 } } }),
    prisma.review.count({ where: { isHidden: false, reply: '', isSample: false } }),
  ]);
  const cards = [
    { label: '오늘 들어온 주문', value: `${todayOrders}건`, href: '/admin/orders' },
    { label: '오늘 결제 완료 금액', value: won(todayPaid._sum.total ?? 0), href: '/admin/orders' },
    { label: '배송 준비 대기 (결제 완료)', value: `${toShip}건`, href: '/admin/orders' },
    { label: '재고 5개 이하 상품', value: `${lowStock}개`, href: '/admin/products' },
    { label: '답글 없는 새 리뷰', value: `${newReviews}개`, href: '/admin/reviews' },
  ];
  return (
    <div className="space-y-8">
      <PaymentAdminNotice test={paymentIsTest()} />
      {approving > 0 && (
        <p
          className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          결제 확인이 필요한 주문이 {approving}건 있어요. 결제사가 승인했을 수 있으니 확인 후 다시 청구하지 마세요.
        </p>
      )}
      <div>
        <h1
          className="text-xl font-semibold mb-4">오늘의 현황</h1>
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {cards.map((c) => (
            <Link
              key={c.label}
              href={c.href}
              className="block bg-white border p-4 hover:shadow-sm"
              style={{ borderColor: '#373d2d22' }}>
              <div
                className="text-xs text-gray-500">{c.label}</div>
              <div
                className="text-2xl mt-1 font-medium">{c.value}</div>
            </Link>
          ))}
        </div>
      </div>
      <div>
        <h2
          className="font-semibold mb-3">바로가기</h2>
        <div
          className="flex flex-wrap gap-2 text-sm">
          {[
            ['/admin/products', '상품·가격·재고 관리'],
            ['/admin/photos', '홈 사진 바꾸기'],
            ['/admin/orders', '주문·배송 관리'],
            ['/admin/reviews', '리뷰 숨김·답글'],
            ['/admin/ai', 'AI 설정'],
            ['/admin/password', '비밀번호 변경'],
          ].map(([h, l]) => (
            <Link
              key={h}
              href={h}
              className="border bg-white px-4 py-2"
              style={{ borderColor: '#373d2d33' }}>{l}</Link>
          ))}
        </div>
      </div>
    </div>
  );
}
