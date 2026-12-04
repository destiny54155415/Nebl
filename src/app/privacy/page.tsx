import Shell from '@/components/Shell';
import { paymentIsTest } from '@/lib/payment';

export const dynamic = 'force-dynamic';
export const metadata = { title: '개인정보 처리방침 — 네블' };

export default function PrivacyPage() {
  const test = paymentIsTest();
  return (
    <Shell>
      <section className="ptop"><h1 className="kr-serif rv">개인정보 처리방침</h1></section>
      <div className="pbody prose rv">
        {test && <p className="testnote" role="note">현재 테스트 운영 중이며 이 내용은 정식 운영 전 초안입니다.</p>}
        <h2>1. 모으는 정보</h2>
        <ul>
          <li>회원가입: 이메일, 이름, 비밀번호(암호화해 저장), 연락처, 배송 주소</li>
          <li>주문: 받는 분 이름·연락처·주소, 배송 메모, 주문 상품과 결제 상태</li>
          <li>후기: 작성한 별점과 내용(이름은 일부를 가려 표시)</li>
          <li>AI 향 추천: 고른 장면·향 계열·세기와 추천 결과</li>
        </ul>
        <h2>2. 쓰는 목적</h2>
        <p>회원 확인, 주문 처리와 배송, 결제 확인, 문의 대응, 후기 표시, 향 추천 제공에만 써요.</p>
        <h2>3. 보관 기간</h2>
        <p>회원 정보는 탈퇴 요청 전까지, 주문·결제 기록은 관련 법령이 정한 기간 동안 보관해요.</p>
        <h2>4. 제3자 제공과 처리 위탁</h2>
        <ul>
          <li>결제는 결제대행사를 통해 처리되며, 결제에 필요한 최소한의 정보가 전달돼요.</li>
          <li>AI 향 추천을 켜면 고른 설문 내용(이름·연락처 등 개인정보는 보내지 않아요)이 AI 서비스 회사로 전달돼 추천 문장을 만들어요.</li>
          <li>그 밖에는 법령에 따른 요청이 아닌 한 외부에 제공하지 않아요.</li>
        </ul>
        <h2>5. 쿠키</h2>
        <p>로그인 상태를 유지하려고 로그인 쿠키를 써요. 비회원 장바구니는 이 브라우저에만 저장돼요.</p>
        <h2>6. 이용자의 권리</h2>
        <p>마이페이지에서 이름·연락처·주소를 고칠 수 있고, 열람·삭제·탈퇴는 아래 고객센터로 요청할 수 있어요.</p>
        <h2>7. 안전하게 지키기 위한 조치</h2>
        <p>비밀번호는 복원할 수 없게 암호화하고, 관리자 화면은 별도 로그인으로 분리해 접근을 제한해요.</p>
        <h2>8. 문의</h2>
        <p>개인정보 관련 문의는 페이지 아래 고객센터 정보로 보내 주세요.</p>
      </div>
    </Shell>
  );
}
