import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { getSitePhotoMap } from '@/lib/site-photos';
import { SITE_PHOTO_PREFIX, SITE_PHOTO_SLOTS, isSitePhotoKey } from '@/lib/site-photo-slots';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  return Response.json({ photos: await getSitePhotoMap() });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const photos = body?.photos;
  if (!photos || typeof photos !== 'object') return Response.json({ error: 'bad' }, { status: 400 });
  for (const s of SITE_PHOTO_SLOTS) {
    if (!(s.key in photos)) continue;
    const v = (photos as Record<string, unknown>)[s.key];
    if (typeof v !== 'string' || v.length > 600) return Response.json({ error: 'bad' }, { status: 400 });
    const url = v.trim();
    if (url && !/^https:\/\//.test(url)) return Response.json({ error: '사진 주소는 https:// 로 시작해야 해요.' }, { status: 400 });
    const key = SITE_PHOTO_PREFIX + s.key;
    if (!isSitePhotoKey(s.key)) continue;
    if (!url) await prisma.appSetting.deleteMany({ where: { key } });
    else await prisma.appSetting.upsert({ where: { key }, update: { value: url }, create: { key, value: url } });
  }
  return Response.json({ ok: true });
}
