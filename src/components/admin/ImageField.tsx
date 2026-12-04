// FOUNDRY MEDIA KIT 3/3: src/components/admin/ImageField.tsx  (copy as-is; restyle only the classNames to match the admin)
'use client';
import { useEffect, useRef, useState } from 'react';

const T = {
  ko: { pick: '내 컴퓨터에서 올리기', ai: 'AI로 만들기', url: '주소 직접 입력', busy: '올리는 중…', making: '만드는 중…', make: '만들기', describe: '어떤 사진을 만들까요? (예: 흰 배경 위 분홍 선크림 스틱)', cost: '만들 때마다 포이가 차감돼요', remove: '빼기', fail: '실패했어요' },
  en: { pick: 'Upload from my computer', ai: 'Make it with AI', url: 'Paste an address', busy: 'Uploading…', making: 'Making…', make: 'Make', describe: 'What should the picture show? (e.g. a pink sunscreen stick on white)', cost: 'Each picture uses Poy', remove: 'Remove', fail: 'Failed' },
};
type Ticket = { api: string; upload: string; generate: string; at: number };
let cached: Ticket | null = null;
async function ticket(): Promise<Ticket> {
  if (cached && Date.now() - cached.at < 8 * 60_000) return cached;
  const r = await fetch('/api/admin/media-ticket', { method: 'POST' });
  if (!r.ok) throw new Error(String(r.status));
  cached = { ...(await r.json()), at: Date.now() };
  return cached!;
}
// Longest side 1600px, WEBP (Safari can't encode WEBP and silently gives PNG → JPEG then) — product photos stay sharp and small.
function shrink(file: File): Promise<string> {
  // GIF is sent as it is — redrawing it on a canvas keeps only the first frame. Foundry turns it into a moving WEBP.
  if (file.type === 'image/gif' || (!file.type && /\.gif$/i.test(file.name))) {
    if (file.size > 8 * 1024 * 1024) return Promise.reject(new Error('too large (8MB)'));
    return new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, 'data:image/gif;base64,')); r.onerror = () => bad(new Error('image')); r.readAsDataURL(file); });
  }
  return new Promise((ok, bad) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      const webp = c.toDataURL('image/webp', 0.85);
      ok(webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => bad(new Error('image'));
    img.src = URL.createObjectURL(file);
  });
}
async function send(path: 'upload' | 'generate', body: object): Promise<string> {
  const t = await ticket();
  const r = await fetch(`${t.api}/api/app-media/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Foundry-Ticket': path === 'upload' ? t.upload : t.generate },
    body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({ message: r.status === 413 ? 'too large (8MB)' : '' }));
  if (r.status === 401) cached = null;
  if (!r.ok || !d.url) throw new Error(d.message || String(r.status));
  return d.url as string;
}

export default function ImageField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  // Language after mount — reading document during render makes server HTML (ko) and the browser disagree.
  const [lang, setLang] = useState<'ko' | 'en'>('ko');
  useEffect(() => { setLang(document.documentElement.lang.startsWith('ko') ? 'ko' : 'en'); }, []);
  const t = T[lang];
  const file = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'' | 'ai' | 'url'>('');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState<'gemini' | 'gpt'>('gemini');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const run = async (label: string, job: () => Promise<string>) => {
    setBusy(label); setErr('');
    try { onChange(await job()); setMode(''); } catch (e) { setErr(`${t.fail}: ${(e as Error).message}`); } finally { setBusy(''); }
  };
  return (
    <div className="space-y-2">
      {value && <img
        src={value}
        alt=""
        className="h-24 w-24 rounded-lg object-cover" />}
      <div
        className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!!busy}
          onClick={() => file.current?.click()}
          className="rounded-lg border px-3 py-2 text-sm">{busy === 'up' ? t.busy : t.pick}</button>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => setMode(mode === 'ai' ? '' : 'ai')}
          className="rounded-lg border px-3 py-2 text-sm">{t.ai}</button>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => setMode(mode === 'url' ? '' : 'url')}
          className="rounded-lg px-3 py-2 text-sm opacity-70">{t.url}</button>
        {value && <button
          type="button"
          disabled={!!busy}
          onClick={() => onChange('')}
          className="rounded-lg px-3 py-2 text-sm opacity-70">{t.remove}</button>}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]; e.target.value = '';
          if (f) void run('up', async () => send('upload', { data: await shrink(f) }));
        }} />
      {mode === 'ai' && (
        <div className="space-y-2">
          <textarea
            value={prompt}
            maxLength={1000}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t.describe}
            className="w-full rounded-lg border p-2 text-sm"
            rows={2} />
          <div
            className="flex items-center gap-2 text-sm">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as 'gemini' | 'gpt')}
              className="rounded-lg border px-2 py-1"><option value="gemini">Gemini</option><option value="gpt">GPT</option></select>
            <button
              type="button"
              disabled={!!busy || !prompt.trim()}
              onClick={() => void run('ai', () => send('generate', { prompt, provider: model }))}
              className="rounded-lg border px-3 py-1">{busy === 'ai' ? t.making : t.make}</button>
            <span className="opacity-60">{t.cost}</span>
          </div>
        </div>
      )}
      {mode === 'url' && <input
        value={value}
        onChange={(e) => onChange(e.target.value.trim())}
        placeholder="https://"
        className="w-full rounded-lg border p-2 text-sm" />}
      {err && <p
        className="text-sm text-red-500">{err}</p>}
    </div>
  );
}
