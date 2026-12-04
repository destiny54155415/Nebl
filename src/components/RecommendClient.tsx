'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { won } from '@/lib/format';
import { moodProductPhoto } from '@/lib/mood-photos';
import { FAMILIES, INTENSITIES, SCENES } from '@/lib/survey';

type Pick = {
  id: string;
  name: string;
  tagline: string;
  scentFamily: string;
  kind?: string;
  price: number;
  imageUrl: string;
  reason: string;
};

export default function RecommendClient({ ready }: { ready: boolean }) {
  const router = useRouter();
  const [scene, setScene] = useState('');
  const [intensity, setIntensity] = useState('');
  const [families, setFamilies] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState<{ summary: string; picks: Pick[] } | null>(null);
  const [added, setAdded] = useState<Record<string, string>>({});

  const toggle = (f: string) => setFamilies((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  const run = async () => {
    if (!scene) return setErr('어떤 장면에서 쓸지 골라 주세요.');
    if (!families.length) return setErr('좋아하는 향 계열을 하나 이상 골라 주세요.');
    if (!intensity) return setErr('향의 세기를 골라 주세요.');
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/ai/recommend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scene, intensity, families }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error === 'not-ready' ? 'AI 기능 준비 중 · 상품에서 직접 골라 보세요' : j.error ?? '잠시 후 다시 시도해 주세요.');
        return;
      }
      setResult(j);
      setAdded({});
      setTimeout(() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch {
      setErr('잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  const addToCart = async (p: Pick) => {
    // options are chosen on the product page when a product has them
    const prod = await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: p.id, quantity: 1 }) });
    if (prod.status === 401) return router.push('/auth?next=/ai-recommend');
    const j = await prod.json().catch(() => ({}));
    if (!prod.ok) {
      // a product with options needs one chosen → send to its page
      if (typeof j.error === 'string' && j.error.includes('옵션')) return router.push(`/products/${p.id}`);
      return setAdded((a) => ({ ...a, [p.id]: j.error ?? '담지 못했어요.' }));
    }
    setAdded((a) => ({ ...a, [p.id]: '담았어요 ✓' }));
    router.refresh();
  };

  if (!ready) {
    return (
      <div
        className="sumbox"
        style={{ maxWidth: 560 }}>
        <div className="eyebrow">AI PICK</div>
        <p
          style={{ margin: '12px 0 18px', fontSize: 15 }}>AI 기능 준비 중 · 상품에서 직접 골라 보세요</p>
        <Link
          href="/products"
          className="btn-o btn-ink"><span>상품 둘러보기</span><span>↗</span></Link>
      </div>
    );
  }

  return (
    <div>
      <div
        className="formgrid"
        style={{ maxWidth: 720, gap: 34 }}>
        <div className="field">
          <label>01 · 어떤 장면에서 쓰시나요?</label>
          <div
            className="chips"
            style={{ marginTop: 10 }}>
            {SCENES.map((m) => <button
              key={m}
              type="button"
              className="chip"
              aria-pressed={scene === m}
              onClick={() => setScene(m)}>{m}</button>)}
          </div>
        </div>
        <div className="field">
          <label>02 · 좋아하는 향 계열 (여러 개 가능)</label>
          <div
            className="chips"
            style={{ marginTop: 10 }}>
            {FAMILIES.map((m) => <button
              key={m}
              type="button"
              className="chip"
              aria-pressed={families.includes(m)}
              onClick={() => toggle(m)}>{m}</button>)}
          </div>
        </div>
        <div className="field">
          <label>03 · 향의 세기</label>
          <div
            className="chips"
            style={{ marginTop: 10 }}>
            {INTENSITIES.map((m) => <button
              key={m}
              type="button"
              className="chip"
              aria-pressed={intensity === m}
              onClick={() => setIntensity(m)}>{m}</button>)}
          </div>
        </div>
        {err && <p
          className="err"
          role="alert">{err}</p>}
        <div><button
          type="button"
          className="btn-s"
          disabled={busy}
          onClick={() => void run()}><span>{busy ? '향을 고르는 중…' : result ? '다시 추천받기' : '향 추천받기'}</span><span>↗</span></button></div>
      </div>
      {result && (
        <div
          id="result"
          style={{ marginTop: 80 }}>
          <div className="eyebrow">YOUR PICK</div>
          {result.summary && <p
            className="kr-sans"
            style={{ fontSize: 20, margin: '14px 0 36px', maxWidth: 640 }}>{result.summary}</p>}
          {result.picks.map((p, i) => (
            <article
              key={p.id}
              className="lcard">
              <Link
                href={`/products/${p.id}`}
                className="lph"
                aria-label={p.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.imageUrl || moodProductPhoto(p.kind || 'refill', p.name)}
                  alt={p.name}
                  loading="lazy"
                />
              </Link>
              <div>
                <div className="cap">{String(i + 1).padStart(2, '0')} / PICK{p.scentFamily ? ` · ${p.scentFamily}` : ''}</div>
                <h2
                  className="kr-serif"
                  style={{ fontSize: 'clamp(30px,3.6vw,48px)' }}>{p.name}</h2>
                {p.reason && <p
                  className="d"
                  style={{ fontSize: 14 }}>{p.reason}</p>}
                <div className="lc-bottom">
                  <span className="price">{won(p.price)}</span>
                  <div
                    style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    {added[p.id] && <span
                      className="muted"
                      style={{ fontSize: 12 }}>{added[p.id]}</span>}
                    <button
                      type="button"
                      className="btn-s"
                      onClick={() => void addToCart(p)}><span>바로 담기</span><span>+</span></button>
                  </div>
                </div>
              </div>
            </article>
          ))}
          <p
            className="muted"
            style={{ fontSize: 11, marginTop: 24 }}>추천은 AI가 설문을 바탕으로 만들어요. 옵션이 있는 상품은 상품 페이지에서 골라 담을 수 있어요.</p>
        </div>
      )}
    </div>
  );
}
