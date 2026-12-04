import Shell from '@/components/Shell';
import { paymentIsTest } from '@/lib/payment';

export const dynamic = 'force-dynamic';
export const metadata = { title: '이용약관 — 네블' };

export default function TermsPage() {
  const test = paymentIsTest();
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">이용약관</h1></section>
      <div className="pbody prose rv">
        {test && <p className="testnote" role="note">현재 테스트 운영 중이며 실제 판매·청구는 없습니다. 이 내용은 정식 운영 전 초안입니다.</p>}
        <h2>1. 서비스 소개</h2>
        <p>네블은 차량용 네뷸라이저 디퓨저와 향 오일을 판매하는 온라인 쇼핑몰이에요. 이 약관은 네블 웹사이트를 이용하는 모든 분께 적용돼요.</p>
        <h2>2. 회원가입과 계정</h2>
        <p>이메일, 이름, 비밀번호로 가입할 수 있어요. 계정과 비밀번호는 본인이 직접 관리해 주세요. 타인의 정보를 사용하거나 허위로 가입하면 이용이 제한될 수 있어요.</p>
        <h2>3. 주문과 결제</h2>
        <ul>
          <li>상품과 가격은 각 상품 페이지에 표시된 내용을 기준으로 해요.</li>
          <li>장바구니에 담고 배송 정보를 입력해 주문을 만든 뒤, 결제 단계에서 결제를 마치면 주문이 접수돼요.</li>
          <li>결제 대기 상태로 일정 시간이 지나면 주문이 자동으로 취소되고 재고가 되돌아가요.</li>
          <li>재고가 부족하면 주문이 접수되지 않을 수 있어요.</li>
        </ul>
        <h2>4. 배송</h2>
        <p>결제가 확인된 주문부터 순서대로 준비해 발송해요. 운송장 번호는 주문 내역에서 확인할 수 있어요.</p>
        <h2>5. 교환과 환불</h2>
        <p>교환·환불은 환불규정 페이지의 기준을 따라요.</p>
        <h2>6. 후기</h2>
        <p>배송이 완료된 구매 상품에만 후기를 쓸 수 있어요. 욕설이나 광고 등 서비스 운영에 맞지 않는 후기는 숨김 처리될 수 있어요.</p>
        <h2>7. AI 향 추천</h2>
        <p>AI 향 추천은 입력하신 취향을 바탕으로 만든 참고용 안내예요. 향에 대한 느낌은 사람마다 다를 수 있어요.</p>
        <h2>8. 약관의 변경</h2>
        <p>약관이 바뀌면 이 페이지에 알려 드려요.</p>
      </div>
    </Shell>
  );
}
