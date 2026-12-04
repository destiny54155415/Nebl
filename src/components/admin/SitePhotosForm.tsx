'use client';
import { useState } from 'react';
import ImageField from '@/components/admin/ImageField';
import { SITE_PHOTO_SLOTS, type SitePhotoKey } from '@/lib/site-photo-slots';

export default function SitePhotosForm({ initial }: { initial: Record<SitePhotoKey, string> }) {
  const [photos, setPhotos] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch('/api/admin/site-photos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photos }),
      });
      const d = await r.json().catch(() => ({}));
      setMsg(r.ok ? '저장했어요. 쇼핑몰에 바로 반영돼요.' : d.error || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    } catch {
      setMsg('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div
        className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {SITE_PHOTO_SLOTS.map((s) => (
          <div
            key={s.key}
            className="bg-white border p-4 space-y-2"
            style={{ borderColor: '#373d2d22' }}>
            <div
              className="font-medium text-sm">{s.label}</div>
            <p
              className="text-xs text-gray-500">{s.help}</p>
            <ImageField
              value={photos[s.key]}
              onChange={(url) => setPhotos((p) => ({ ...p, [s.key]: url }))} />
          </div>
        ))}
      </div>
      <div
        className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void save()}
          className="px-5 py-2.5 text-white text-sm disabled:opacity-50"
          style={{ background: '#5b6338' }}>{busy ? '저장 중…' : '저장'}</button>
        {msg && <span
          className="text-sm text-gray-700">{msg}</span>}
      </div>
    </div>
  );
}
