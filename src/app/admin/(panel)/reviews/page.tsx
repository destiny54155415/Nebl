import { requireAdminPage } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import ReviewsAdmin from '@/components/admin/ReviewsAdmin';

export const dynamic = 'force-dynamic';

export default async function AdminReviews() {
  await requireAdminPage();
  const rows = await prisma.review.findMany({ orderBy: { createdAt: 'desc' }, take: 200, include: { product: { select: { name: true } } } });
  return (
    <div className="space-y-5">
      <h1
        className="text-xl font-semibold">리뷰 관리</h1>
      <p
        className="text-sm text-gray-600">부적절한 리뷰는 숨기고, 답글을 남기면 상품 페이지에 함께 보여요. 숨겨도 삭제되지 않아요.</p>
      <ReviewsAdmin
        reviews={rows.map((r) => ({ id: r.id, productName: r.product.name, authorName: r.authorName, rating: r.rating, content: r.content, reply: r.reply, isHidden: r.isHidden, isSample: r.isSample, createdAt: r.createdAt.toISOString() }))} />
    </div>
  );
}
