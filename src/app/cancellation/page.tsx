import Shell from '@/components/Shell';
import { paymentIsTest } from '@/lib/payment';

export const dynamic = 'force-dynamic';
export const metadata = { title: '환불규정 — 네블' };

export default function CancellationPage() {
  const test = paymentIsTest();
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">환불규정</h1></section>
      <div className="pbody prose rv">
        {test && <p
          className="testnote"
          role="note">현재 테스트 운영 중이며 실제 판매·청구는 없습니다. 이 내용은 정식 운영 전 초안입니다.</p>}
        <h2>1. 결제 전 주문 취소</h2>
        <p>결제 대기 중인 주문은 주문 내역에서 직접 취소할 수 있어요. 취소하면 재고가 바로 되돌아가요.</p>
        <h2>2. 결제 후 취소·환불</h2>
        <p>배송 전이라면 취소를 요청해 주세요. 확인 후 결제 수단으로 환불해 드려요. 배송이 시작된 뒤에는 상품을 받아본 뒤 반품으로 진행해요.</p>
        <h2>3. 교환·반품</h2>
        <ul>
          <li>상품을 받은 날부터 관련 법령이 정한 기간 안에 요청할 수 있어요.</li>
          <li>상품이 불량이거나 잘못 배송된 경우 배송비는 네블이 부담해요.</li>
          <li>단순 변심에 의한 반품은 반품 배송비를 고객님이 부담해요.</li>
        </ul>
        <h2>4. 교환·환불이 어려운 경우</h2>
        <ul>
          <li>리필 오일을 개봉하거나 사용해 상품 가치가 크게 줄어든 경우</li>
          <li>고객님의 부주의로 본체가 파손되거나 오염된 경우</li>
          <li>포장을 훼손해 다시 판매하기 어려운 경우</li>
        </ul>
        <h2>5. 환불 시기</h2>
        <p>반품 상품을 확인한 뒤 관련 법령이 정한 기간 안에 결제 수단으로 환불해 드려요.</p>
      </div>
    </Shell>
  );
}
