import Link from 'next/link';
import { requireAdminPage } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import ProductsAdmin from '@/components/admin/ProductsAdmin';

export const dynamic = 'force-dynamic';

export default async function AdminProducts() {
  await requireAdminPage();
  const rows = await prisma.product.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
  return (
    <div
      className="space-y-5">
      <div
        className="flex flex-wrap items-center justify-between gap-3">
        <h1
          className="text-xl font-semibold">상품 관리</h1>
        <Link
          href="/admin/products/new"
          className="px-4 py-2 text-white text-sm"
          style={{ background: '#5b6338' }}>+ 새 상품 등록</Link>
      </div>
      <p
        className="text-sm text-gray-600">가격·재고는 목록에서 바로 고치고, 숨기기·품절 처리도 한 번에 할 수 있어요. 바꾸면 쇼핑몰에 바로 반영돼요.</p>
      <ProductsAdmin
        rows={rows.map((p) => ({ id: p.id, name: p.name, price: p.price, stock: p.stock, isPublished: p.isPublished, isFeatured: p.isFeatured, isSample: p.isSample, imageUrl: p.imageUrl, kind: p.kind }))} />
    </div>
  );
}
