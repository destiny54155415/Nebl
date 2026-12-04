'use client';
import { useState } from 'react';

// Shown only when a product is sold out. The e-mail is stored for the owner; no mail is sent automatically yet.
export default function RestockForm({ productId }: { productId: string }) {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch('/api/restock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId, email }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setMsg(j.error ?? '잠시 후 다시 시도해 주세요.');
      setDone(true);
    } catch {
      setMsg('잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  if (done) return (
    <p
      className="note"
      role="status"
      style={{ color: 'var(--ink)' }}>재입고 알림 요청을 받았어요. 입고되면 알려 드릴게요.</p>
  );
  return (
    <form
      onSubmit={submit}
      className="restock">
      <label
        htmlFor={`rs-${productId}`}
        className="cap">재입고 알림 (이메일)</label>
      <div className="restock-row">
        <input
          id={`rs-${productId}`}
          type="email"
          className="inp"
          required
          maxLength={120}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          autoComplete="email" />
        <button
          className="btn-o btn-ink"
          disabled={busy}><span>{busy ? '…' : '알림 받기'}</span></button>
      </div>
      {msg && <p
        className="err"
        role="alert"
        style={{ fontSize: 12 }}>{msg}</p>}
      <p className="note">입력한 이메일은 재입고 안내에만 쓰여요.</p>
    </form>
  );
}
