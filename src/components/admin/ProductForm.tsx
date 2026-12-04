'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ImageField from '@/components/admin/ImageField';

import type { ProductFormValue, ProductOptInput as Opt } from '@/lib/product-form';

const inp = 'w-full border px-3 py-2 text-base bg-white';
const lab = 'block text-xs text-gray-600 mb-1';

export default function ProductForm({ initial }: { initial: ProductFormValue }) {
  const router = useRouter();
  const [v, setV] = useState<ProductFormValue>(initial);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => setV((x) => ({ ...x, [k]: val }));
  const setOpt = (i: number, k: keyof Opt, val: string) => set('options', v.options.map((o, j) => (j === i ? { ...o, [k]: val } : o)));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const body = {
      ...v,
      price: Number(v.price), stock: Number(v.stock), sortOrder: Number(v.sortOrder || 0),
      options: v.options.map((o) => ({ label: o.label, additionalPrice: Number(o.additionalPrice || 0), stock: Number(o.stock || 0) })),
    };
    const r = await fetch(v.id ? `/api/admin/products/${v.id}` : '/api/admin/products', { method: v.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error ?? '저장하지 못했어요.');
    router.push('/admin/products');
    router.refresh();
  };

  return (
    <form
      onSubmit={save}
      className="space-y-5 max-w-3xl bg-white border p-5"
      style={{ borderColor: '#373d2d22' }}>
      <div><label className={lab}>상품 이름</label><input
        className={inp}
        value={v.name}
        onChange={(e) => set('name', e.target.value)}
        required
        maxLength={80} /></div>
      <div><label className={lab}>한 줄 소개</label><input
        className={inp}
        value={v.tagline}
        onChange={(e) => set('tagline', e.target.value)}
        maxLength={120} /></div>
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><label className={lab}>종류</label>
          <select
            className={inp}
            value={v.kind}
            onChange={(e) => set('kind', e.target.value)}>
            <option value="device">본체</option><option value="refill">리필 오일</option><option value="set">세트</option>
          </select>
        </div>
        <div><label className={lab}>향 계열 (예: 우디)</label><input
          className={inp}
          value={v.scentFamily}
          onChange={(e) => set('scentFamily', e.target.value)}
          maxLength={20} /></div>
        <div><label className={lab}>용량·구성</label><input
          className={inp}
          value={v.volume}
          onChange={(e) => set('volume', e.target.value)}
          maxLength={30} /></div>
        <div><label className={lab}>정렬 번호 (작을수록 앞)</label><input
          className={inp}
          value={v.sortOrder}
          onChange={(e) => set('sortOrder', e.target.value)}
          inputMode="numeric" /></div>
      </div>
      <div
        className="grid grid-cols-2 gap-3">
        <div><label className={lab}>가격 (원)</label><input
          className={inp}
          value={v.price}
          onChange={(e) => set('price', e.target.value)}
          inputMode="numeric"
          required /></div>
        <div><label className={lab}>재고</label><input
          className={inp}
          value={v.stock}
          onChange={(e) => set('stock', e.target.value)}
          inputMode="numeric"
          required /></div>
      </div>
      <div><label className={lab}>상품 사진</label><ImageField
        value={v.imageUrl}
        onChange={(u) => set('imageUrl', u)} /></div>
      <div><label className={lab}>상품 설명</label><textarea
        className={inp}
        rows={4}
        value={v.description}
        onChange={(e) => set('description', e.target.value)}
        maxLength={3000} /></div>
      <div><label className={lab}>성분</label><textarea
        className={inp}
        rows={3}
        value={v.ingredients}
        onChange={(e) => set('ingredients', e.target.value)}
        maxLength={2000} /></div>
      <div><label className={lab}>사용법</label><textarea
        className={inp}
        rows={3}
        value={v.usage}
        onChange={(e) => set('usage', e.target.value)}
        maxLength={2000} /></div>
      <div><label className={lab}>주의사항</label><textarea
        className={inp}
        rows={3}
        value={v.caution}
        onChange={(e) => set('caution', e.target.value)}
        maxLength={2000} /></div>
      <div>
        <div
          className="flex items-center justify-between mb-1">
          <span className={lab}>옵션 (용량·색상 등 — 없으면 비워 두세요)</span>
          <button
            type="button"
            className="text-xs border px-2 py-1"
            onClick={() => set('options', [...v.options, { label: '', additionalPrice: '0', stock: '0' }])}>+ 옵션 추가</button>
        </div>
        {v.options.map((o, i) => (
          <div
            key={i}
            className="grid grid-cols-[1fr_90px_80px_auto] gap-2 mb-2 items-center">
            <input
              className={inp}
              placeholder="이름 (예: 30ml)"
              value={o.label}
              onChange={(e) => setOpt(i, 'label', e.target.value)}
              maxLength={40} />
            <input
              className={inp}
              placeholder="추가금"
              inputMode="numeric"
              value={o.additionalPrice}
              onChange={(e) => setOpt(i, 'additionalPrice', e.target.value)} />
            <input
              className={inp}
              placeholder="재고"
              inputMode="numeric"
              value={o.stock}
              onChange={(e) => setOpt(i, 'stock', e.target.value)} />
            <button
              type="button"
              className="text-xs border px-2 py-2"
              onClick={() => set('options', v.options.filter((_, j) => j !== i))}>삭제</button>
          </div>
        ))}
        {v.options.length > 0 && <p
          className="text-xs text-gray-500">옵션을 저장하면 장바구니에 담긴 옵션 상품은 비워져요.</p>}
      </div>
      <div
        className="flex flex-wrap gap-6 text-sm">
        <label
          className="flex items-center gap-2"><input
          type="checkbox"
          checked={v.isPublished}
          onChange={(e) => set('isPublished', e.target.checked)} /> 판매 중 (끄면 숨김)</label>
        <label
          className="flex items-center gap-2"><input
          type="checkbox"
          checked={v.isFeatured}
          onChange={(e) => set('isFeatured', e.target.checked)} /> 홈 화면에 노출</label>
      </div>
      {err && <p
        className="text-sm text-red-600"
        role="alert">{err}</p>}
      <div className="flex gap-3">
        <button
          disabled={busy}
          className="px-5 py-2.5 text-white text-sm disabled:opacity-50"
          style={{ background: '#5b6338' }}>{busy ? '저장 중…' : '저장'}</button>
        <button
          type="button"
          className="px-5 py-2.5 border text-sm"
          onClick={() => router.push('/admin/products')}>목록으로</button>
      </div>
    </form>
  );
}
