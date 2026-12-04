import { requireAdminPage } from '@/lib/admin-auth';
import { getSitePhotoMap } from '@/lib/site-photos';
import SitePhotosForm from '@/components/admin/SitePhotosForm';

export const dynamic = 'force-dynamic';

export default async function AdminPhotos() {
  await requireAdminPage();
  const photos = await getSitePhotoMap();
  return (
    <div className="space-y-5">
      <h1
        className="text-xl font-semibold">홈 사진</h1>
      <p
        className="text-sm text-gray-600">
        컵홀더에 꽂힌 모습이나 실제 제품 사진을 올려 주세요. 비워 두면 그 자리는 사진 없이 단색으로 보여요.
        상품 카드·상세 사진은 «상품» 메뉴에서 상품마다 바꿀 수 있어요.
      </p>
      <SitePhotosForm initial={photos} />
    </div>
  );
}
