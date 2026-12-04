'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLogin() {
  const router = useRouter();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    setBusy(false);
    if (r.ok) {
      router.push('/admin');
      router.refresh();
      return;
    }
    setErr(r.status === 429 ? '시도가 너무 많아요. 10분 뒤에 다시 시도해 주세요.' : '비밀번호가 맞지 않아요.');
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: '#f2eee4' }}>
      <form
        onSubmit={submit}
        className="w-full max-w-sm bg-white p-8 border"
        style={{ borderColor: '#373d2d33' }}>
        <h1
          className="text-xl font-semibold mb-1"
          style={{ color: '#373d2d' }}>네블 관리자</h1>
        <p
          className="text-sm text-gray-500 mb-6">관리자 비밀번호를 입력해 주세요.</p>
        <input
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          autoFocus
          required
          className="w-full border px-3 py-3 text-base mb-3"
          style={{ borderColor: '#373d2d55' }}
          placeholder="비밀번호" />
        {err && <p
          className="text-sm text-red-600 mb-3"
          role="alert">{err}</p>}
        <button
          disabled={busy}
          className="w-full py-3 text-white text-sm disabled:opacity-50"
          style={{ background: '#5b6338' }}>{busy ? '확인 중…' : '로그인'}</button>
      </form>
    </div>
  );
}
