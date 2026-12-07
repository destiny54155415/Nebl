'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PASSWORD_HINT, passwordProblem } from '@/lib/password-rule';
import { clearGuest, readGuest } from '@/lib/guest-cart';

export default function AuthForm({ next, initialMode = 'login' }: { next: string; initialMode?: 'login' | 'signup' }) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [f, setF] = useState({ name: '', email: '', password: '', phone: '', address: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (mode === 'signup') {
      const problem = passwordProblem(f.password);
      if (problem) {
        setErr(problem);
        return;
      }
    }
    setBusy(true);
    try {
      const r = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error ?? '잠시 후 다시 시도해 주세요.');
        return;
      }
      // carry over what this browser's cart held before login
      for (const it of readGuest()) {
        await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(it) }).catch(() => null);
      }
      clearGuest();
      router.push(next);
      router.refresh();
    } catch {
      setErr('잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div
        className="chips"
        style={{ marginBottom: 30 }}>
        <button
          type="button"
          className="chip"
          aria-pressed={mode === 'login'}
          onClick={() => { setMode('login'); setErr(''); }}>로그인</button>
        <button
          type="button"
          className="chip"
          aria-pressed={mode === 'signup'}
          onClick={() => { setMode('signup'); setErr(''); }}>회원가입</button>
      </div>
      <form
        onSubmit={submit}
        className="formgrid">
        {mode === 'signup' && (
          <div className="field"><label htmlFor="a-name">NAME · 이름</label><input
            id="a-name"
            className="inp"
            value={f.name}
            onChange={set('name')}
            autoComplete="name"
            required
            maxLength={40} /></div>
        )}
        <div className="field"><label htmlFor="a-email">EMAIL · 이메일</label><input
          id="a-email"
          type="email"
          className="inp"
          value={f.email}
          onChange={set('email')}
          autoComplete="email"
          required /></div>
        <div className="field"><label htmlFor="a-pw">PASSWORD · 비밀번호</label><input
          id="a-pw"
          type="password"
          className="inp"
          value={f.password}
          onChange={set('password')}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          required
          minLength={mode === 'signup' ? 8 : undefined} />{mode === 'signup' && <p
          className="muted"
          style={{ fontSize: 15, margin: '6px 0 0' }}>{PASSWORD_HINT}</p>}</div>
        {mode === 'signup' && (
          <div className="field"><label htmlFor="a-phone">PHONE · 연락처 (선택)</label><input
            id="a-phone"
            type="tel"
            className="inp"
            value={f.phone}
            onChange={set('phone')}
            autoComplete="tel"
            maxLength={20} /></div>
        )}
        {mode === 'signup' && (
          <div className="field"><label htmlFor="a-addr">ADDRESS · 배송 주소</label><input
            id="a-addr"
            className="inp"
            value={f.address}
            onChange={set('address')}
            autoComplete="street-address"
            required
            minLength={5}
            maxLength={200}
            placeholder="도로명 주소와 상세 주소 — 주문할 때 이 주소로 보내드려요" /></div>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <button
          className="btn-s"
          disabled={busy}><span>{busy ? '잠시만요…' : mode === 'login' ? '로그인' : '가입하고 시작하기'}</span><span>→</span></button>
        {mode === 'login' && <p
          className="muted"
          style={{ fontSize: 15, margin: 0 }}>비밀번호를 잊으셨다면 가게로 문의해 주세요. 지금은 자동 재설정 메일을 보내지 않아요.</p>}
      </form>
    </div>
  );
}
