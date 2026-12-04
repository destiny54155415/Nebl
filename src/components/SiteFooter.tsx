import Link from 'next/link';
import { BUSINESS, SHIPPING } from '@/lib/business';

export default function SiteFooter() {
  return (
    <footer className="ftr">
      <div className="top">
        <div>
          <div className="eyebrow">DRIVE · SCENT · REPEAT</div>
          <h2>
            오늘 운전엔 어떤 향이<br />어울릴까요?
          </h2>
        </div>
        <Link
          href="/products"
          className="btn-o">
          <span>상품 보러 가기</span>
          <span>↗</span>
        </Link>
      </div>
      <div className="links">
        <span>차 안의 공기를 바꾸는 가장 작은 방법, 네블.</span>
        <nav>
          <Link href="/products">PRODUCTS</Link>
          <Link href="/ai-recommend">AI PICK</Link>
          <Link href="/orders">ORDERS</Link>
          <Link href="/terms">이용약관</Link>
          <Link href="/cancellation">환불규정</Link>
          <Link href="/privacy">개인정보 처리방침</Link>
        </nav>
      </div>
      <div
        className="giant"
        aria-hidden="true">NEBL</div>
      <div className="biz">
        <div>
          <b>배송 안내</b>
          <p>{SHIPPING.fee} · {SHIPPING.period}</p>
          <p>
            교환·반품은 받은 날부터 법령이 정한 기간 안에 요청할 수 있어요. <Link href="/cancellation">교환·환불 안내 보기 →</Link>
          </p>
        </div>
        <div>
          <b>사업자 정보</b>
          <p>
            상호 {BUSINESS.name || '등록 예정'} · 대표 {BUSINESS.ceo || '등록 예정'}
          </p>
          <p>
            사업자등록번호 {BUSINESS.regNo || '등록 예정'} · 통신판매업신고 {BUSINESS.mailOrderNo || '등록 예정'}
          </p>
          <p>주소 {BUSINESS.address || '등록 예정'}</p>
        </div>
        <div>
          <b>고객센터</b>
          <p>전화 {BUSINESS.phone || '등록 예정'}</p>
          <p>이메일 {BUSINESS.email || '등록 예정'}</p>
          <p>{BUSINESS.hours}</p>
        </div>
      </div>
      <div className="fine">
        <span>© NEBL. All rights reserved.</span>
        <span>사진은 분위기를 위한 컨셉 이미지예요</span>
        <a href="#top">BACK TO TOP ↑</a>
      </div>
    </footer>
  );
}
