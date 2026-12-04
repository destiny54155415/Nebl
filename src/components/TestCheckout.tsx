// FOUNDRY PAYMENT KIT: src/components/TestCheckout.tsx  (classNames may follow the app's design; keep the test notice)
'use client';
import { useEffect, useState } from 'react';

type Checkout = { endpoint: string; env: string; test: boolean; mxId: string; mxIssueNo: string; mxIssueDate: string; orderName: string; amount: number; callHash: string };
type FirstPayCtor = new (o: { env: string; openType: string; onFailure: (e: { code?: string; message?: string }) => void }) => { goPay: (o: Record<string, unknown>) => void };

const loadSdk = (endpoint: string) =>
  new Promise<void>((resolve, reject) => {
    if ((window as unknown as { FirstPay?: unknown }).FirstPay) return resolve();
    const s = document.createElement('script');
    s.src = `${endpoint}/js/firstpay_v2.js`;
    s.onload = () => resolve();
    s.onerror = () => { s.remove(); reject(new Error('sdk')); };
    document.body.appendChild(s);
  });

// the payment window's script lives on KPN's development system — load it in advance so the window opens right after the click
const DEV_ENDPOINT = 'https://dev.firstpay.co.kr';

/** `prepareUrl` is the app's own POST route that returns createCheckout(). `body` names what is bought, never a price. */
export default function TestCheckout({ prepareUrl, body, label = '테스트 결제하기', test = true }: { prepareUrl: string; body?: Record<string, unknown>; label?: string; test?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showNotice, setShowNotice] = useState(test);
  useEffect(() => {
    if (test) void loadSdk(DEV_ENDPOINT).catch(() => undefined);
  }, [test]);
  const pay = async () => {
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch(prepareUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });
      const prep = (await r.json().catch(() => null)) as (Checkout & { status?: string; error?: string }) | null;
      if (!r.ok || !prep?.callHash) {
        if (r.status === 401) setMessage('로그인이 풀렸어요. 다시 로그인한 뒤 결제해 주세요.');
        else if (r.status === 404) setMessage('결제할 수 있는 주문이 아니에요. 주문 내역을 확인해 주세요.');
        else if (r.status === 429) setMessage('요청이 너무 많아요. 잠시 후 다시 시도해 주세요.');
        else if (prep?.status === 'not-configured') setMessage('결제를 준비하고 있어요. 잠시 후 다시 시도해 주세요.');
        else setMessage('결제 준비에 실패했어요. 잠시 후 다시 시도해 주세요.');
        setBusy(false);
        return;
      }
      if (prep.test && !test) { setMessage('테스트 결제 안내 없이 열 수 없어요.'); setBusy(false); return; }
      setShowNotice(prep.test);
      try {
        await loadSdk(prep.endpoint);
      } catch {
        setMessage('결제창 스크립트를 불러오지 못했어요. 광고 차단 기능을 끄거나 네트워크를 확인한 뒤 다시 시도해 주세요.');
        setBusy(false);
        return;
      }
      const FirstPay = (window as unknown as { FirstPay?: FirstPayCtor }).FirstPay;
      if (!FirstPay) {
        setMessage('결제창을 준비하지 못했어요. 페이지를 새로고침한 뒤 다시 시도해 주세요.');
        setBusy(false);
        return;
      }
      new FirstPay({
        env: prep.env,
        openType: 'popup',
        onFailure: (e) => {
          if (e?.code !== 'USER_CANCEL') setMessage(`결제창을 열지 못했어요. 브라우저의 팝업 차단을 허용한 뒤 다시 시도해 주세요.${e?.message ? ` (${e.message})` : ''}`);
          setBusy(false);
        },
      }).goPay({
        mxId: prep.mxId,
        mxIssueNo: prep.mxIssueNo,
        mxIssueDate: prep.mxIssueDate,
        orderName: prep.orderName,
        amount: prep.amount,
        returnUrl: `${window.location.origin}/api/payment/return`,
        callHash: prep.callHash,
      });
    } catch {
      setMessage('잠시 후 다시 시도해 주세요.');
      setBusy(false);
    }
  };
  return (
    <div>
      {showNotice && (
        <p
          className="mb-2 rounded border border-amber-400 bg-amber-50 p-2 text-sm text-amber-900"
          role="note">
          현재 결제는 개발계(테스트)로 연결되어 실제 결제가 되지 않습니다. 실제로 청구되지 않으며 주문도 접수되지 않습니다. 실제 카드 정보를 입력하지 마세요.
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => void pay()}
        className="rounded bg-black px-4 py-2 text-white disabled:opacity-50">{label}</button>
      {message && <p
        className="mt-2 text-sm"
        role="status">{message}</p>}
    </div>
  );
}

/** Admin notice — put it at the top of the admin «연동 설정» page (or the admin home when there is no such page). Pass test={paymentIsTest()}. */
export function PaymentAdminNotice({ test = true }: { test?: boolean }) {
  if (!test) return null;
  return (
    <section
      className="rounded border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900"
      role="note">
      <h2 className="font-medium">결제 (KPN)</h2>
      <p className="mt-1">현재는 개발계(테스트)로 연결되어 실제 결제가 되지 않습니다. 방문자가 결제해도 청구되지 않고, 주문도 실제로 접수되지 않습니다.</p>
      <p className="mt-2">실제 결제를 받으려면 준비가 필요합니다.</p>
      <ol
        className="mt-1 list-decimal space-y-1 pl-5">
        <li>사업자등록</li>
        <li>PG사(KPN) 가맹 신청과 서류 심사</li>
        <li>코드를 내려받아 직접 운영하면서, 심사 후 받은 가맹점 값을 넣기</li>
      </ol>
    </section>
  );
}
