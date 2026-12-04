import Shell from '@/components/Shell';
import RecentViewed from '@/components/RecentViewed';

export const metadata = { title: '관심 상품 — 네블' };

export default function WishlistPage() {
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">관심 상품</h1></section>
      <div className="pbody">
        <p
          className="muted"
          style={{ margin: '0 0 28px', fontSize: 15 }}>♡를 누른 상품은 이 브라우저에 저장돼요. 로그인하지 않아도 볼 수 있어요.</p>
        <RecentViewed mode="wish" />
        <div style={{ marginTop: 70 }}><RecentViewed mode="recent" title="최근 본 상품" /></div>
      </div>
    </Shell>
  );
}
