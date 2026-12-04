'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { won, SHIP_TEXT } from '@/lib/format';

const MEMO_OPTIONS = [
  '문 앞에 놓아주세요',
  '경비실에 맡겨주세요',
  '택배함에 넣어주세요',
  '배송 전 연락 주세요',
  '직접 받겠습니다',
  '부재 시 문 앞에 놓아주세요',
  '부재 시 경비실에 맡겨주세요',
];
const CUSTOM = '__custom__';

type Line = { id: string; name: string; optionLabel: string; unit: number; quantity: number };

export default function CheckoutForm({ lines, total, defaults, test }: { lines: Line[]; total: number; defaults: { name: string; phone: string; address: string }; test: boolean }) {
  const router = useRouter();
  const [isGift, setIsGift] = useState(false);
  const [gift, setGift] = useState('');
  const hasSaved = defaults.address.trim().length >= 5;
  const [f, setF] = useState({ name: defaults.name, phone: defaults.phone, address: defaults.address, memo: '' });
  const [memoChoice, setMemoChoice] = useState('');
  const pickMemo = (v: string) => {
    setMemoChoice(v);
    setF((p) => ({ ...p, memo: v === CUSTOM ? '' : v }));
  };
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, gift: isGift ? gift : '' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error ?? '잠시 후 다시 시도해 주세요.');
        return;
      }
      router.push(`/pay/${j.id}`);
    } catch {
      setErr('잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="twocol">
      <form
        onSubmit={submit}
        className="formgrid">
        <div className="eyebrow">01 · 배송지</div>
        <div className="field"><label htmlFor="c-name">받는 분</label><input
          id="c-name"
          className="inp"
          value={f.name}
          onChange={set('name')}
          required
          maxLength={40}
          autoComplete="name" /></div>
        <div className="field"><label htmlFor="c-phone">연락처</label><input
          id="c-phone"
          type="tel"
          className="inp"
          value={f.phone}
          onChange={set('phone')}
          required
          maxLength={20}
          autoComplete="tel" /></div>
        {hasSaved ? (
          <div className="field"><label>주소 (가입 시 등록한 주소)</label><div
            style={{ padding: '10px 2px', borderBottom: '1px solid var(--hair)', wordBreak: 'keep-all', overflowWrap: 'anywhere' }}>{defaults.address}</div>
            <p
              className="muted"
              style={{ fontSize: 15, margin: '6px 0 0' }}>다른 주소로 받고 싶다면 <a
              href="/mypage"
              style={{ textDecoration: 'underline' }}>마이페이지</a>에서 바꿀 수 있어요.</p></div>
        ) : (
          <div className="field"><label htmlFor="c-addr">주소</label><input
            id="c-addr"
            className="inp"
            value={f.address}
            onChange={set('address')}
            required
            minLength={5}
            maxLength={200}
            autoComplete="street-address"
            placeholder="도로명 주소와 상세 주소 (한 번만 적으면 회원 정보에 저장돼요)" /></div>
        )}
        <div className="field"><label htmlFor="c-memo">배송 메모 (선택)</label><select
          id="c-memo"
          className="inp"
          value={memoChoice}
          onChange={(e) => pickMemo(e.target.value)}>
          <option value="">선택 안 함</option>
          {MEMO_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
          <option value={CUSTOM}>직접 입력</option>
        </select>
        {memoChoice === CUSTOM && <input
          className="inp"
          style={{ marginTop: 8 }}
          value={f.memo}
          onChange={set('memo')}
          maxLength={100}
          placeholder="배송 메모를 직접 입력해 주세요"
          aria-label="배송 메모 직접 입력" />}
        </div>
        <div className="giftbox">
          <label className="chk">
            <input
              type="checkbox"
              checked={isGift}
              onChange={(e) => setIsGift(e.target.checked)}
              style={{ width: 20, height: 20 }} />
            선물이에요 (메시지 카드 남기기)
          </label>
          {isGift && (
            <>
              <textarea
                className="inp"
                value={gift}
                onChange={(e) => setGift(e.target.value)}
                maxLength={120}
                rows={3}
                placeholder="받는 분께 전할 메시지를 적어 주세요 (120자까지)"
                aria-label="선물 메시지" />
              <p
                className="muted"
                style={{ fontSize: 15, margin: 0 }}>{gift.length}/120 · 메시지는 상품과 함께 전달할 수 있도록 주문에 기록돼요. 가격은 포함하지 않아요.</p>
            </>
          )}
        </div>
        {err && <p
          className="err"
          role="alert">{err}</p>}
        <button
          className="btn-s"
          disabled={busy}><span>{busy ? '주문을 만드는 중…' : '다음 · 결제 단계로'}</span><span>→</span></button>
      </form>
      <aside className="sumbox">
        <div
          className="eyebrow"
          style={{ marginBottom: 12 }}>ORDER</div>
        {lines.map((l) => (
          <div key={l.id} className="r"><span>{l.name}{l.optionLabel ? ` · ${l.optionLabel}` : ''} × {l.quantity}</span><span>{won(l.unit * l.quantity)}</span></div>
        ))}
        <div className="r"><span>배송비</span><span>무료</span></div>
        <p
          className="shipline"
          style={{ margin: '8px 0 0' }}>{SHIP_TEXT}</p>
        <div
          className="r"
          style={{ borderTop: '1px solid var(--hair)', marginTop: 10, paddingTop: 16, alignItems: 'baseline' }}>
          <span>합계</span><span className="t">{won(total)}</span>
        </div>
        <div className="paynote">
          <b style={{ fontWeight: 500 }}>결제 수단 안내</b>
          <div className="pm">
            <span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"><rect
                x="2.5"
                y="5"
                width="19"
                height="14"
                rx="2" /><path d="M2.5 10h19" /><path d="M6 15h4" /></svg>
              신용·체크카드
            </span>
            <span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"><rect
                x="6"
                y="2.5"
                width="12"
                height="19"
                rx="2.5" /><path d="M10 18.5h4" /></svg>
              간편결제 등
            </span>
          </div>
          <p
            style={{ margin: '8px 0 0' }}>다음 단계 결제창에서 사용할 수 있는 수단을 고를 수 있어요.{test ? ' 지금은 개발계(테스트)라 실제로 청구되지 않아요.' : ''}</p>
        </div>
      </aside>
    </div>
  );
}
