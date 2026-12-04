import { requireAdminPage } from '@/lib/admin-auth';
import ProductForm from '@/components/admin/ProductForm';
import { EMPTY_PRODUCT } from '@/lib/product-form';

export const dynamic = 'force-dynamic';

export default async function NewProduct() {
  await requireAdminPage();
  return (
    <div
      className="space-y-5">
      <h1
        className="text-xl font-semibold">새 상품 등록</h1>
      <ProductForm
        initial={EMPTY_PRODUCT} />
    </div>
  );
}
