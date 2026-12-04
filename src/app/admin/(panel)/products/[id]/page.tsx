import { notFound } from 'next/navigation';
import { requireAdminPage } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import ProductForm from '@/components/admin/ProductForm';

export const dynamic = 'force-dynamic';

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const p = await prisma.product.findUnique({ where: { id }, include: { options: { orderBy: { additionalPrice: 'asc' } } } });
  if (!p) notFound();
  return (
    <div
      className="space-y-5">
      <h1
        className="text-xl font-semibold">상품 수정</h1>
      <ProductForm
        initial={{
          id: p.id, name: p.name, tagline: p.tagline, description: p.description, scentFamily: p.scentFamily, kind: p.kind, volume: p.volume,
          price: String(p.price), stock: String(p.stock), imageUrl: p.imageUrl, ingredients: p.ingredients, usage: p.usage, caution: p.caution,
          isPublished: p.isPublished, isFeatured: p.isFeatured, sortOrder: String(p.sortOrder),
          options: p.options.map((o) => ({ label: o.label, additionalPrice: String(o.additionalPrice), stock: String(o.stock) })),
        }} />
    </div>
  );
}
