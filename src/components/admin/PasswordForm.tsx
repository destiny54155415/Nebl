'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function PasswordForm() {
  const router = useRouter();
  const [cur, setCur] = useState('');
  const [n1, setN1] = useState('');
  const [n2, setN2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (n1 !== n2) return setErr('새 비밀번호가 서로 달라요.');
    setBusy(true);
    const r = await fetch('/api/admin/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current: cur, next: n1 }) });
    setBusy(false);
    if (r.ok) {
      router.push('/admin/login');
      router.refresh();
      return;
    }
    const j = await r.json().catch(() => ({}));
    setErr(j.error === 'weak' ? '새 비밀번호는 8자 이상 100자 이하로 해 주세요.' : '현재 비밀번호가 맞지 않아요.');
  };
  const cls = 'w-full border px-3 py-2 text-base bg-white';
  return (
    <form
      onSubmit={submit}
      className="max-w-sm space-y-4 bg-white border p-5"
      style={{ borderColor: '#373d2d22' }}>
      <div><label
        className="block text-xs text-gray-600 mb-1">현재 비밀번호</label><input
        type="password"
        className={cls}
        value={cur}
        onChange={(e) => setCur(e.target.value)}
        required /></div>
      <div><label
        className="block text-xs text-gray-600 mb-1">새 비밀번호 (8자 이상)</label><input
        type="password"
        className={cls}
        value={n1}
        onChange={(e) => setN1(e.target.value)}
        required
        minLength={8} /></div>
      <div><label
        className="block text-xs text-gray-600 mb-1">새 비밀번호 다시</label><input
        type="password"
        className={cls}
        value={n2}
        onChange={(e) => setN2(e.target.value)}
        required
        minLength={8} /></div>
      {err && <p
        className="text-sm text-red-600"
        role="alert">{err}</p>}
      <button
        disabled={busy}
        className="px-5 py-2.5 text-white text-sm disabled:opacity-50"
        style={{ background: '#5b6338' }}>{busy ? '바꾸는 중…' : '비밀번호 바꾸기'}</button>
      <p
        className="text-xs text-gray-500">바꾸면 모든 관리자 로그인이 풀려요. 새 비밀번호로 다시 로그인해 주세요.</p>
    </form>
  );
}
