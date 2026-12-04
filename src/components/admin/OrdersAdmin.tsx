'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { STATUS_LABEL, STATUSES, won } from '@/lib/format';

export type AdminOrder = {
  id: string; no: string; createdAt: string; status: string; total: number; title: string; trackingNo: string;
  shipName: string; shipPhone: string; shipAddress: string; shipMemo: string; giftMessage: string; userEmail: string;
  items: { id: string; name: string; optionLabel: string; quantity: number }[]; needsCheck: boolean;
};

function Card({ o, test }: { o: AdminOrder; test: boolean }) {
  const router = useRouter();
  const [track, setTrack] = useState(o.trackingNo);
  const [msg, setMsg] = useState('');

  const put = async (body: Record<string, unknown>) => {
    setMsg('');
    const r = await fetch(`/api/admin/orders/${o.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.error ?? '저장하지 못했어요.');
    setMsg('저장됨');
    router.refresh();
  };
  const paidLike = ['paid', 'shipping', 'delivered'].includes(o.status);

  return (
    <div
      className="bg-white border p-4 space-y-3"
      style={{ borderColor: o.status === 'paid' ? '#5b6338' : '#373d2d22' }}>
      <div
        className="flex flex-wrap justify-between gap-2">
        <div>
          <div
            className="text-xs text-gray-500">{o.no} · {new Date(o.createdAt).toLocaleString('ko-KR')} · {o.userEmail}</div>
          <div className="font-medium">{o.title}</div>
        </div>
        <div className="text-right">
          <div className="font-medium">{won(o.total)}</div>
          {test && paidLike && <div
            className="text-xs text-amber-700">(테스트 결제)</div>}
        </div>
      </div>
      {o.needsCheck && <p
        className="text-sm text-red-700 bg-red-50 border border-red-200 p-2">결제 확인 필요 — 결제사가 승인했을 수 있어요. 확인 후 상태를 바꿔 주세요.</p>}
      <ul
        className="text-sm text-gray-700">
        {o.items.map((i) => <li key={i.id}>· {i.name}{i.optionLabel ? ` (${i.optionLabel})` : ''} × {i.quantity}</li>)}
      </ul>
      <div
        className="text-sm text-gray-600">{o.shipName} · {o.shipPhone}<br />{o.shipAddress}{o.shipMemo ? ` (메모: ${o.shipMemo})` : ''}{o.giftMessage && <><br /><b
        style={{ color: '#5b6338' }}>🎁 선물 메시지:</b> {o.giftMessage}</>}</div>
      <div
        className="flex flex-wrap gap-2 items-center text-sm">
        <select
          value={o.status}
          onChange={(e) => void put({ status: e.target.value })}
          className="border px-2 py-2 text-base bg-white"
          aria-label="주문 상태">
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <input
          value={track}
          onChange={(e) => setTrack(e.target.value)}
          placeholder="운송장 (예: CJ대한통운 1234)"
          className="border px-2 py-2 text-base flex-1 min-w-[180px]"
          maxLength={60} />
        <button
          onClick={() => void put({ trackingNo: track })}
          disabled={track === o.trackingNo}
          className="border px-3 py-2 disabled:opacity-30">운송장 저장</button>
        {o.status === 'paid' && <button
          onClick={() => void put({ status: 'shipping', trackingNo: track })}
          className="px-3 py-2 text-white"
          style={{ background: '#5b6338' }}>배송 시작</button>}
      </div>
      {o.status === 'cancelled' && <p
        className="text-xs text-gray-500">취소된 주문은 재고가 되돌아갔어요.</p>}
      {msg && <p
        className="text-xs text-gray-500">{msg}</p>}
    </div>
  );
}

export default function OrdersAdmin({ orders, test }: { orders: AdminOrder[]; test: boolean }) {
  const [filter, setFilter] = useState('all');
  const shown = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  return (
    <div className="space-y-3">
      <div
        className="flex flex-wrap gap-2 text-sm">
        {['all', ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className="px-3 py-1.5 border"
            style={filter === s ? { background: '#5b6338', color: '#fff', borderColor: '#5b6338' } : { background: '#fff' }}>
            {s === 'all' ? '전체' : STATUS_LABEL[s]}{s !== 'all' ? ` ${orders.filter((o) => o.status === s).length}` : ''}
          </button>
        ))}
      </div>
      {shown.length === 0 && <p
        className="text-sm text-gray-500 py-6">해당하는 주문이 없어요.</p>}
      {shown.map((o) => <Card
        key={o.id}
        o={o}
        test={test} />)}
    </div>
  );
}
