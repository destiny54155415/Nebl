import AdminNav from '@/components/admin/AdminNav';
import { requireAdminPage } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const metadata = { title: '네블 관리자' };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  const [orders, reviews, restock] = await Promise.all([
    prisma.order.count({ where: { status: 'paid' } }),
    prisma.review.count({ where: { isHidden: false, reply: '', isSample: false } }),
    // requests for products that are back in stock — the owner should tell those people
    prisma.restockRequest.count({ where: { product: { stock: { gt: 0 } } } }),
  ]);
  return (
    <div
      className="min-h-screen"
      style={{ background: '#f6f4ee', color: '#2b2f24' }}>
      <AdminNav
        badges={{ orders, reviews, restock }} />
      <div
        className="max-w-6xl mx-auto px-4 sm:px-6 py-8">{children}</div>
    </div>
  );
}
