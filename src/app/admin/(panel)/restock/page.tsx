import { requireAdminPage } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import RestockAdmin, { type RestockGroup } from '@/components/admin/RestockAdmin';

export const dynamic = 'force-dynamic';

export default async function AdminRestock() {
  await requireAdminPage();
  const rows = await prisma.restockRequest.findMany({ orderBy: { createdAt: 'asc' }, include: { product: { select: { id: true, name: true, stock: true } } }, take: 2000 });
  const map = new Map<string, RestockGroup>();
  for (const r of rows) {
    const g = map.get(r.productId) ?? { productId: r.productId, name: r.product.name, stock: r.product.stock, requests: [] };
    g.requests.push({ id: r.id, email: r.email, createdAt: r.createdAt.toISOString() });
    map.set(r.productId, g);
  }
  const groups = [...map.values()].sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || b.requests.length - a.requests.length);
  return (
    <div className="space-y-5">
      <div
        className="flex flex-wrap items-center justify-between gap-3">
        <h1
          className="text-xl font-semibold">재입고 알림 요청</h1>
        <a
          href="/api/admin/restock/export"
          className="border bg-white px-4 py-2 text-sm">CSV 내려받기</a>
      </div>
      <p
        className="text-sm text-gray-600">품절 상품에서 손님이 남긴 이메일이에요. 지금은 메일이 자동으로 나가지 않아요 — 입고되면 이 목록의 이메일로 직접 안내해 주세요. 안내를 마친 요청은 «처리 완료»로 지우세요.</p>
      <RestockAdmin groups={groups} />
    </div>
  );
}
