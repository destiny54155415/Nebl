// Home photo slots — plain constants (no imports): safe in server and client files.
export const SITE_PHOTO_SLOTS = [
  { key: 'hero1', label: '메인 첫 화면 사진 1', help: '컵홀더에 꽂힌 제품 사진처럼, 첫인상이 되는 큰 사진이에요.' },
  { key: 'hero2', label: '메인 첫 화면 사진 2', help: '8초마다 바뀌는 두 번째 사진이에요. 비워 두면 건너뛰어요.' },
  { key: 'hero3', label: '메인 첫 화면 사진 3', help: '세 번째 사진이에요. 비워 두면 건너뛰어요.' },
  { key: 'band', label: '넓은 띠 사진', help: '«한 방울이면 충분해요» 문구 뒤에 깔리는 가로 사진이에요.' },
  { key: 'story', label: '브랜드 이야기 사진', help: '«OUR STORY» 옆 세로 사진이에요.' },
  { key: 'menu', label: '메뉴 창 사진', help: '메뉴를 열면 오른쪽에 보이는 사진이에요.' },
] as const;
export type SitePhotoKey = (typeof SITE_PHOTO_SLOTS)[number]['key'];
export const SITE_PHOTO_PREFIX = 'site.photo.';
export const isSitePhotoKey = (k: unknown): k is SitePhotoKey =>
  typeof k === 'string' && SITE_PHOTO_SLOTS.some((s) => s.key === k);
