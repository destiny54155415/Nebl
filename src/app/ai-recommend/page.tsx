import Shell from '@/components/Shell';
import RecommendClient from '@/components/RecommendClient';
import { aiReady } from '@/lib/ai';
import { ensureStarterData } from '@/lib/starter-data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'AI 향 추천 — 네블' };

export default async function RecommendPage() {
  await ensureStarterData();
  const ready = await aiReady();
  return (
    <Shell>
      <section className="ptop">
        <h1 className="kr-serif rv">내게 맞는<br /><em>향 찾기</em></h1>
        <p className="aside rv">{ready
          ? '쓰는 장면과 좋아하는 향 계열, 원하는 세기를 알려 주세요. AI가 어울리는 네블 상품을 골라 드리고, 추천 이유와 상품 링크를 함께 보여 드려요.'
          : 'AI 기능 준비 중 · 상품에서 직접 골라 보세요. 관리자가 AI 키를 연결하면 이 페이지에서 바로 추천을 받을 수 있어요.'}</p>
      </section>
      <div className="pbody rv"><RecommendClient ready={ready} /></div>
    </Shell>
  );
}
