'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ProfileForm({ name, phone, email, address }: { name: string; phone: string; email: string; address: string }) {
  const router = useRouter();
  const [f, setF] = useState({ name, phone, address });
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    const r = await fetch('/api/me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    setOk(r.ok);
    setMsg(r.ok ? '저장했어요.' : j.error ?? '잠시 후 다시 시도해 주세요.');
    if (r.ok) router.refresh();
  };
  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  return (
    <form
      onSubmit={save}
      className="formgrid">
      <div className="field"><label>EMAIL</label><div
        style={{ padding: '10px 2px', borderBottom: '1px solid var(--hair)' }}>{email}</div></div>
      <div className="field"><label htmlFor="m-name">NAME · 이름</label><input
        id="m-name"
        className="inp"
        value={f.name}
        onChange={(e) => setF({ ...f, name: e.target.value })}
        required
        maxLength={40} /></div>
      <div className="field"><label htmlFor="m-phone">PHONE · 연락처</label><input
        id="m-phone"
        type="tel"
        className="inp"
        value={f.phone}
        onChange={(e) => setF({ ...f, phone: e.target.value })}
        maxLength={20} /></div>
      <div className="field"><label htmlFor="m-addr">ADDRESS · 배송 주소</label><input
        id="m-addr"
        className="inp"
        value={f.address}
        onChange={(e) => setF({ ...f, address: e.target.value })}
        required
        minLength={5}
        maxLength={200}
        autoComplete="street-address"
        placeholder="도로명 주소와 상세 주소" /></div>
      {msg && <p
        className={ok ? 'okmsg' : 'err'}
        role="status">{msg}</p>}
      <div
        style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          className="btn-s"
          disabled={busy}><span>{busy ? '저장 중…' : '저장'}</span><span>→</span></button>
        <button
          type="button"
          className="btn-o btn-ink"
          onClick={() => void logout()}><span>로그아웃</span></button>
      </div>
    </form>
  );
}
