'use client';
import { useEffect, useState } from 'react';

type Review = { id: string; authorName: string; rating: number; content: string; reply: string; createdAt: string };

export default function ReviewSection({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j) {
          setReviews(j.reviews);
          setCanReview(j.canReview);
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.rating === n).length }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    const r = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId, rating, content }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.error ?? '잠시 후 다시 시도해 주세요.');
    setContent('');
    setMsg('후기를 남겼어요. 고마워요!');
    void load();
  };

  return (
    <div>
      {reviews.length > 0 && (
        <div
          style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
          <span
            className="price"
            style={{ fontSize: 40 }}>{avg.toFixed(1)}</span>
          <span className="muted">후기 {reviews.length}개</span>
        </div>
      )}
      {reviews.length > 0 && (
        <div
          className="dist"
          aria-label="별점 분포">
          {dist.map((d) => (
            <div key={d.n}>
              <span>{d.n}★</span>
              <i><b
                style={{ width: `${reviews.length ? (d.c / reviews.length) * 100 : 0}%` }} /></i>
              <span>{d.c}</span>
            </div>
          ))}
        </div>
      )}
      {canReview && (
        <form
          onSubmit={submit}
          className="formgrid"
          style={{ margin: '10px 0 34px' }}>
          <div className="field">
            <label>RATING</label>
            <div
              className="chips"
              style={{ marginTop: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="chip"
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}>{n}★</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="rv-c">REVIEW</label>
            <textarea
              id="rv-c"
              className="inp"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={800}
              placeholder="써 보니 어땠는지 알려 주세요 (5자 이상)" />
          </div>
          <button
            className="btn-s"
            disabled={busy}>{busy ? '남기는 중…' : '후기 남기기'}</button>
        </form>
      )}
      {msg && <p
        className={msg.includes('고마워') ? 'okmsg' : 'err'}>{msg}</p>}
      {!canReview && <p
        className="muted"
        style={{ fontSize: 15 }}>후기는 배송이 완료된 구매 고객만 쓸 수 있어요.</p>}
      <div className="rv-list">
        {loaded && reviews.length === 0 && <p
          className="muted"
          style={{ padding: '20px 0' }}>구매 후 첫 후기를 기다려요</p>}
        {reviews.map((r) => (
          <div
            key={r.id}
            className="rv-row">
            <div className="who">
              <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
              <span>{r.authorName}</span>
              <span className="muted">{new Date(r.createdAt).toLocaleDateString('ko-KR')}</span>
            </div>
            <p>{r.content}</p>
            {r.reply && <div className="reply"><b
              style={{ fontWeight: 500 }}>네블 · </b>{r.reply}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
