import { prisma } from '@/lib/prisma';
import { MOOD_HOME } from '@/lib/mood-photos';
import { SITE_PHOTO_PREFIX, SITE_PHOTO_SLOTS, type SitePhotoKey } from '@/lib/site-photo-slots';

/** Saved home photos by slot ('' = not set). Never throws — a DB hiccup just shows the plain tiles. */
export async function getSitePhotoMap(): Promise<Record<SitePhotoKey, string>> {
  const out = Object.fromEntries(SITE_PHOTO_SLOTS.map((s) => [s.key, ''])) as Record<SitePhotoKey, string>;
  try {
    const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: SITE_PHOTO_PREFIX } } });
    for (const r of rows) {
      const k = r.key.slice(SITE_PHOTO_PREFIX.length) as SitePhotoKey;
      if (k in out && /^https:\/\//.test(r.value)) out[k] = r.value;
    }
  } catch (e) {
    console.error('site photos skipped', e instanceof Error ? e.message : e);
  }
  return out;
}

export async function getSitePhotos() {
  const m = await getSitePhotoMap();
  // Owner's own photos win; empty slots show the default mood photos (the admin form reads getSitePhotoMap, so it stays empty there).
  const own = [m.hero1, m.hero2, m.hero3].filter(Boolean);
  return {
    hero: own.length ? own : MOOD_HOME.hero,
    band: m.band || MOOD_HOME.band,
    story: m.story || MOOD_HOME.story,
    menu: m.menu || MOOD_HOME.menu,
  };
}
