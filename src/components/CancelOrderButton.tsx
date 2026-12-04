'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CancelOrderButton({ orderId, redirectTo }: { orderId: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const cancel = async () => {
    if (!confirm('이 주문을 취소할까요?')) return;
    setBusy(true);
    setErr('');
    const r = await fetch(`/api/orders/${orderId}/cancel`, { method: 'POST' });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error ?? '취소하지 못했어요.');
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  };
  return (
    <span>
      <button
        type="button"
        className="chip"
        disabled={busy}
        onClick={() => void cancel()}>{busy ? '취소 중…' : '주문 취소'}</button>
      {err && <span
        className="err"
        style={{ marginLeft: 10 }}>{err}</span>}
    </span>
  );
}
