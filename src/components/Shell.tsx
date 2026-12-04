import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { aiReady } from '@/lib/ai';
import { getSitePhotos } from '@/lib/site-photos';

/** Header + page + footer. `tone="photo"` = header text in paper colour over a photo. */
export default async function Shell({ tone = 'ink', children }: { tone?: 'photo' | 'ink'; children: React.ReactNode }) {
  const [{ menu }, ready] = await Promise.all([getSitePhotos(), aiReady()]);
  return (
    <div id="top">
      <SiteHeader tone={tone} menuPhoto={menu} aiReady={ready} />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
