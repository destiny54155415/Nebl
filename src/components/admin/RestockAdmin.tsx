'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export type RestockGroup = { productId: string; name: string; stock: number; requests: { id: string; email: string; createdAt: string }[] };

export default function RestockAdmin({ groups }: { groups: RestockGroup[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');

  const del = async (qs: string) => {
    setMsg('');
    const r = await fetch(`/api/admin/restock?${qs}`, { method: 'DELETE' });
    if (!r.ok) return setMsg('처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
    router.refresh();
  };

  if (groups.length === 0) return (
    <p
      className="text-sm text-gray-500 py-6">아직 재입고 알림 요청이 없어요.</p>
  );
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div
          key={g.productId}
          className="bg-white border p-4 space-y-2"
          style={{ borderColor: g.stock > 0 ? '#5b6338' : '#373d2d22' }}>
          <div
            className="flex flex-wrap justify-between gap-2">
            <div
              className="font-medium">{g.name} <span
              className="text-sm text-gray-500">· 요청 {g.requests.length}명</span></div>
            <div className="text-sm">
              {g.stock > 0 ? <span
                style={{ color: '#5b6338' }}>재고 {g.stock}개 — 다시 판매 중이에요. 안내해 주세요</span> : <span
                className="text-gray-500">아직 품절</span>}
            </div>
          </div>
          <ul
            className="text-sm divide-y">
            {g.requests.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                <span>{r.email} <span
                  className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString('ko-KR')}</span></span>
                <button
                  onClick={() => void del(`id=${encodeURIComponent(r.id)}`)}
                  className="border px-3 py-1">처리 완료</button>
              </li>
            ))}
          </ul>
          <button
            onClick={() => void del(`productId=${encodeURIComponent(g.productId)}`)}
            className="text-sm text-gray-500 underline">이 상품 요청 모두 처리 완료</button>
        </div>
      ))}
      {msg && <p
        className="text-sm text-red-700">{msg}</p>}
    </div>
  );
}
