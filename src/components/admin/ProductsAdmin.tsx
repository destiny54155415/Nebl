'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export type AdminRow = { id: string; name: string; price: number; stock: number; isPublished: boolean; isFeatured: boolean; isSample: boolean; imageUrl: string; kind: string };

function Row({ p }: { p: AdminRow }) {
  const router = useRouter();
  const [price, setPrice] = useState(String(p.price));
  const [stock, setStock] = useState(String(p.stock));
  const [msg, setMsg] = useState('');

  const patch = async (body: Record<string, unknown>) => {
    setMsg('');
    const r = await fetch(`/api/admin/products/${p.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.error ?? '저장하지 못했어요.');
    setMsg('저장됨');
    router.refresh();
  };

  return (
    <tr
      className="border-t align-middle"
      style={{ borderColor: '#373d2d22' }}>
      <td className="p-2">
        <div
          className="flex items-center gap-3 min-w-[200px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.imageUrl ? <img
            src={p.imageUrl}
            alt=""
            className="w-12 h-12 object-cover bg-gray-100" /> : <div
            className="w-12 h-12 bg-gray-100" />}
          <div>
            <div
              className="font-medium">{p.name}</div>
            <div
              className="text-xs text-gray-500">{p.stock <= 0 ? <span
              className="text-red-600">품절</span> : p.isPublished ? '판매 중' : '숨김'}</div>
          </div>
        </div>
      </td>
      <td className="p-2">
        <div
          className="flex gap-1">
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            inputMode="numeric"
            className="w-24 border px-2 py-1.5 text-base"
            aria-label="가격" />
          <button
            onClick={() => void patch({ price: Number(price) })}
            disabled={Number(price) === p.price}
            className="text-xs border px-2 disabled:opacity-30">저장</button>
        </div>
      </td>
      <td className="p-2">
        <div
          className="flex gap-1">
          <input
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            inputMode="numeric"
            className="w-20 border px-2 py-1.5 text-base"
            aria-label="재고" />
          <button
            onClick={() => void patch({ stock: Number(stock) })}
            disabled={Number(stock) === p.stock}
            className="text-xs border px-2 disabled:opacity-30">저장</button>
        </div>
      </td>
      <td
        className="p-2 whitespace-nowrap">
        <div
          className="flex flex-wrap gap-1 text-xs">
          <button
            onClick={() => void patch({ isPublished: !p.isPublished })}
            className="border px-2 py-1.5">{p.isPublished ? '숨기기' : '판매 시작'}</button>
          <button
            onClick={() => { setStock('0'); void patch({ stock: 0 }); }}
            disabled={p.stock <= 0}
            className="border px-2 py-1.5 disabled:opacity-30">품절 처리</button>
          <button
            onClick={() => void patch({ isFeatured: !p.isFeatured })}
            className="border px-2 py-1.5"
            style={p.isFeatured ? { background: '#5b6338', color: '#fff' } : undefined}>{p.isFeatured ? '홈 노출 중' : '홈 노출'}</button>
          <Link
            href={`/admin/products/${p.id}`}
            className="border px-2 py-1.5">수정</Link>
        </div>
        {msg && <div
          className="text-xs text-gray-500 mt-1">{msg}</div>}
      </td>
    </tr>
  );
}

export default function ProductsAdmin({ rows }: { rows: AdminRow[] }) {
  return (
    <div
      className="overflow-x-auto bg-white border"
      style={{ borderColor: '#373d2d22' }}>
      <table
        className="w-full text-sm">
        <thead
          className="text-left text-xs text-gray-500"><tr><th className="p-2">상품</th><th className="p-2">가격(원)</th><th className="p-2">재고</th><th className="p-2">관리</th></tr></thead>
        <tbody>{rows.map((p) => <Row key={p.id} p={p} />)}</tbody>
      </table>
      {rows.length === 0 && <p
        className="p-6 text-sm text-gray-500">등록된 상품이 없어요. 위의 «새 상품 등록»으로 시작하세요.</p>}
    </div>
  );
}
