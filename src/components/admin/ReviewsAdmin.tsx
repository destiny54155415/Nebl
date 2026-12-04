'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export type AdminReview = { id: string; productName: string; authorName: string; rating: number; content: string; reply: string; isHidden: boolean; isSample: boolean; createdAt: string };

function Item({ r }: { r: AdminReview }) {
  const router = useRouter();
  const [reply, setReply] = useState(r.reply);
  const [msg, setMsg] = useState('');
  const put = async (body: Record<string, unknown>) => {
    setMsg('');
    const res = await fetch(`/api/admin/reviews/${r.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) return setMsg('저장하지 못했어요.');
    setMsg('저장됨');
    router.refresh();
  };
  return (
    <div
      className="bg-white border p-4 space-y-2"
      style={{ borderColor: '#373d2d22', opacity: r.isHidden ? 0.6 : 1 }}>
      <div
        className="flex flex-wrap justify-between gap-2 text-sm">
        <span><b>{r.productName}</b> · {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} · {r.authorName}{r.isSample ? ' · 샘플' : ''}</span>
        <span
          className="text-gray-500">{new Date(r.createdAt).toLocaleDateString('ko-KR')}{r.isHidden ? ' · 숨김' : ''}</span>
      </div>
      <p
        className="text-sm whitespace-pre-line">{r.content}</p>
      <div
        className="flex flex-wrap gap-2 items-center">
        <input
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="답글 (고객에게 공개돼요)"
          className="border px-2 py-2 text-base flex-1 min-w-[200px]"
          maxLength={500} />
        <button
          onClick={() => void put({ reply })}
          disabled={reply === r.reply}
          className="border px-3 py-2 text-sm disabled:opacity-30">답글 저장</button>
        <button
          onClick={() => void put({ isHidden: !r.isHidden })}
          className="border px-3 py-2 text-sm">{r.isHidden ? '다시 보이기' : '숨기기'}</button>
        {msg && <span
          className="text-xs text-gray-500">{msg}</span>}
      </div>
    </div>
  );
}

export default function ReviewsAdmin({ reviews }: { reviews: AdminReview[] }) {
  if (reviews.length === 0) return (
    <p
      className="text-sm text-gray-500 py-6">아직 리뷰가 없어요.</p>
  );
  return <div className="space-y-3">{reviews.map((r) => <Item key={r.id} r={r} />)}</div>;
}
