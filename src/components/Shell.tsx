import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getSitePhotos } from '@/lib/site-photos';

/** Header + page + footer. `tone="photo"` = header text in paper colour over a photo. */
export default async function Shell({ tone = 'ink', children }: { tone?: 'photo' | 'ink'; children: React.ReactNode }) {
  const { menu } = await getSitePhotos();
  return (
    <div id="top">
      <SiteHeader tone={tone} menuPhoto={menu} />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
