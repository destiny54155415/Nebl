'use client';
import { useEffect, useState } from 'react';
import { AI_FEATURES, DEFAULT_MODEL, HISTORY_KEEP, INPUT_CHOICES, MAX_SYSTEM_CHARS, MODEL_CHOICES, modelFits, type FeatureKey, type Provider } from '@/lib/ai-features';

type FeatureState = { system: string; model: string; input: string; effectiveModel: string; effectiveInput: number; history: { text: string; at: string }[] };
type Loaded = {
  provider: Provider;
  model: string;
  last4: string | null;
  keySource?: 'sealed' | 'env' | null;
  effectiveProvider?: Provider;
  notices: { model: string; at: string; detail: string }[];
  features: Record<string, FeatureState>;
};
type ModelItem = { id: string; label: string; endsOn?: string };

const box = 'bg-white border p-5 space-y-4';
const inp = 'w-full border px-3 py-2 text-base bg-white';
const KEYS = Object.keys(AI_FEATURES) as FeatureKey[];

function ModelSelect({ provider, value, onChange, listed, allowDefault }: { provider: Provider; value: string; onChange: (v: string) => void; listed: ModelItem[] | null; allowDefault: boolean }) {
  const base: ModelItem[] = listed ?? MODEL_CHOICES[provider];
  const known = base.some((m) => m.id === value);
  const [custom, setCustom] = useState(false);
  const showCustom = custom || (!!value && !known && false);
  return (
    <div className="space-y-2">
      <select
        className={inp}
        value={showCustom ? '__custom' : value}
        onChange={(e) => {
          if (e.target.value === '__custom') { setCustom(true); return; }
          setCustom(false);
          onChange(e.target.value);
        }}>
        {allowDefault && <option value="">앱 기본값 사용</option>}
        {!allowDefault && !value && <option value="">기본 모델 ({DEFAULT_MODEL[provider]})</option>}
        {value && !known && !showCustom && <option value={value}>{value} (목록에 없음)</option>}
        {base.map((m) => <option key={m.id} value={m.id}>{m.label}{m.endsOn ? ` — ${m.endsOn} 종료 예정` : ''}</option>)}
        <option value="__custom">직접 입력…</option>
      </select>
      {showCustom && <input
        className={inp}
        placeholder="모델 이름 직접 입력"
        value={value}
        onChange={(e) => onChange(e.target.value.trim())} />}
    </div>
  );
}

export default function AiSettings() {
  const [data, setData] = useState<Loaded | null>(null);
  const [provider, setProvider] = useState<Provider>('openai');
  const [key, setKey] = useState('');
  const [appModel, setAppModel] = useState('');
  const [feats, setFeats] = useState<Record<string, { system: string; model: string; input: string }>>({});
  const [lists, setLists] = useState<Partial<Record<Provider, ModelItem[]>>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [tryMsg, setTryMsg] = useState<Record<string, string>>({});
  const [tryOut, setTryOut] = useState<Record<string, string>>({});

  const load = async () => {
    const r = await fetch('/api/admin/ai', { cache: 'no-store' });
    if (!r.ok) return;
    const j: Loaded = await r.json();
    setData(j);
    setProvider(j.provider);
    setAppModel(j.model);
    const f: Record<string, { system: string; model: string; input: string }> = {};
    for (const k of KEYS) f[k] = { system: j.features[k]?.system ?? '', model: j.features[k]?.model ?? '', input: j.features[k]?.input ?? '' };
    setFeats(f);
  };
  useEffect(() => { void load(); }, []);

  const save = async () => {
    setBusy(true);
    setMsg('');
    const r = await fetch('/api/admin/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider, key, model: appModel, features: feats }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.error ?? '저장하지 못했어요.');
    setKey('');
    setMsg('저장했어요. 다음 답변부터 바로 적용돼요.');
    await load();
  };
  const test = async () => {
    setMsg('연결을 확인하는 중…');
    const r = await fetch('/api/admin/ai/test', { method: 'POST' });
    const j = await r.json().catch(() => ({}));
    if (j.ok) setMsg(`✅ 연결 성공 · ${j.provider || provider} / ${j.model || appModel || DEFAULT_MODEL[provider]}`);
    else if (j.code === 'no-key' || j.error === 'no-key') setMsg('키를 먼저 저장해 주세요. (.env의 GEMINI_API_KEY도 폴백으로 쓰여요)');
    else if (j.code === 'model-gone' || j.error === 'model-gone') setMsg(typeof j.error === 'string' && j.error !== 'model-gone' ? j.error : '이 모델은 지금 쓸 수 없어요. «최신 모델 불러오기»로 gemini-3.5-flash 등을 골라 저장해 주세요.');
    else setMsg(`연결하지 못했어요: ${j.error ?? '알 수 없는 오류'}`);
  };
  const removeKey = async () => {
    if (!confirm('저장된 AI 키를 삭제할까요? AI 기능이 멈춰요.')) return;
    await fetch('/api/admin/ai', { method: 'DELETE' });
    setMsg('키를 삭제했어요.');
    await load();
  };
  const loadModels = async () => {
    setMsg('');
    const r = await fetch(`/api/admin/ai/models?provider=${provider}`);
    const j = await r.json().catch(() => ({}));
    if (j.error === 'no-key') return setMsg('키를 먼저 저장해 주세요.');
    if (!r.ok || j.error) return setMsg(`목록을 불러오지 못했어요: ${j.error ?? ''}`);
    setLists((l) => ({ ...l, [provider]: j.models }));
    setMsg('최신 모델 목록을 불러왔어요.');
  };
  const tryIt = async (k: FeatureKey) => {
    const q = tryMsg[k]?.trim();
    if (!q) return;
    setTryOut((o) => ({ ...o, [k]: '답변을 만드는 중…' }));
    const r = await fetch('/api/admin/ai/try', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ feature: k, message: q, draft: feats[k]?.system ?? '' }) });
    const j = await r.json().catch(() => ({}));
    setTryOut((o) => ({ ...o, [k]: j.text ?? (j.error === 'no-key' ? '키를 먼저 저장해 주세요.' : j.error === 'model-gone' ? '이 모델은 지금 쓸 수 없어요. 다른 모델을 골라 주세요.' : `오류: ${j.error ?? '알 수 없음'}`) }));
  };

  if (!data) return (
    <p
      className="text-sm text-gray-500">불러오는 중…</p>
  );
  const listed = lists[provider] ?? null;
  const switched = data.provider !== provider;

  return (
    <div
      className="space-y-5 max-w-3xl">
      {data.notices.map((n) => (
        <div
          key={n.model}
          className="border border-amber-400 bg-amber-50 p-3 text-sm text-amber-900">
          ⚠️ '{n.model}' 모델을 지금 쓸 수 없어서 AI 답변이 멈췄어요({new Date(n.at).toLocaleDateString('ko-KR')}) — 없어졌거나 이 키로 쓸 수 없는 모델이에요. «최신 모델 불러오기»로 다른 모델을 골라 저장해 주세요.
          {n.detail && <div
            className="text-xs mt-1">{n.detail}</div>}
        </div>
      ))}
      <section
        className={box}
        style={{ borderColor: '#373d2d22' }}>
        <h2
          className="font-semibold">연결</h2>
        <div>
          <label
            className="block text-xs text-gray-600 mb-1">AI 제공사</label>
          <select
            className={inp}
            value={provider}
            onChange={(e) => { const p = e.target.value as Provider; setProvider(p); if (appModel && !modelFits(p, appModel)) setAppModel(''); }}>
            <option value="openai">OpenAI</option>
            <option value="anthropic">Claude (Anthropic)</option>
            <option value="gemini">Gemini (Google AI Studio)</option>
          </select>
        </div>
        <div>
          <label
            className="block text-xs text-gray-600 mb-1">API 키 {data.last4 && !switched
              ? `— 연결됨${data.keySource === 'env' ? ' (환경 변수)' : ''} · …${data.last4}`
              : '— 키 없음'}</label>
          <input
            type="password"
            className={inp}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={data.last4 ? '바꾸려면 새 키를 붙여 넣으세요 (비워 두면 그대로)' : provider === 'gemini' ? 'AIza… (Google AI Studio)' : 'sk-… 또는 sk-ant-…'}
            autoComplete="off" />
          <p
            className="text-xs text-gray-500 mt-1">키는 이 앱 안에 암호화해 저장돼요. 채팅창에는 붙여 넣지 마세요. `.env`의 GEMINI_API_KEY / OPENAI_API_KEY / ANTHROPIC_API_KEY도 폴백으로 쓰여요 — 제공사를 맞춰 저장하면 쇼핑몰 «AI 향 추천»이 켜집니다. 발급: platform.openai.com/api-keys · console.anthropic.com · aistudio.google.com/apikey — 사용 한도(월 상한)를 꼭 설정하세요.</p>
          {data.keySource === 'env' && data.effectiveProvider && data.effectiveProvider !== provider && !switched && (
            <p className="text-xs text-amber-800 mt-1">지금 실제 연결은 {data.effectiveProvider} 환경 변수 키예요. 위에서 제공사를 그 값으로 저장해 두면 관리 화면과 쇼핑몰이 일치해요.</p>
          )}
        </div>
        <div>
          <label
            className="block text-xs text-gray-600 mb-1">앱 기본 모델</label>
          <ModelSelect
            provider={provider}
            value={appModel}
            onChange={setAppModel}
            listed={listed}
            allowDefault={false} />
          <button
            type="button"
            onClick={() => void loadModels()}
            className="text-xs border px-2 py-1 mt-2">최신 모델 불러오기</button>
          <p
            className="text-xs text-gray-500 mt-1">새 모델이 나오면 여기서 바로 고를 수 있어요(재빌드·크레딧 없음).</p>
        </div>
        <div
          className="flex flex-wrap gap-2">
          <button
            onClick={() => void save()}
            disabled={busy}
            className="px-4 py-2 text-white text-sm disabled:opacity-50"
            style={{ background: '#5b6338' }}>{busy ? '저장 중…' : '저장'}</button>
          <button
            onClick={() => void test()}
            className="px-4 py-2 border text-sm">연결 테스트</button>
          {data.last4 && <button
            onClick={() => void removeKey()}
            className="px-4 py-2 border text-sm text-red-700">키 삭제</button>}
        </div>
        {msg && <p
          className="text-sm"
          role="status">{msg}</p>}
      </section>
      {KEYS.map((k) => {
        const f = AI_FEATURES[k];
        const st = data.features[k];
        const cur = feats[k] ?? { system: '', model: '', input: '' };
        const setF = (patch: Partial<typeof cur>) => setFeats((x) => ({ ...x, [k]: { ...cur, ...patch } }));
        return (
          <section
            key={k}
            className={box}
            style={{ borderColor: '#373d2d22' }}>
            <div>
              <h2
                className="font-semibold">{f.name}</h2>
              <p
                className="text-sm text-gray-600">{f.help}</p>
              <p
                className="text-xs text-gray-500 mt-1">지금 쓰는 모델: {st?.effectiveModel} · 한 번에 보내는 자료: 약 {st?.effectiveInput.toLocaleString('ko-KR')}자</p>
            </div>
            {f.ownerEditable ? (
              <div>
                <label
                  className="block text-xs text-gray-600 mb-1">AI 답변 지침</label>
                <textarea
                  className={inp}
                  rows={8}
                  maxLength={MAX_SYSTEM_CHARS}
                  value={cur.system}
                  placeholder={f.defaultSystem}
                  onChange={(e) => setF({ system: e.target.value })} />
                <div
                  className="text-xs text-gray-500 flex justify-between"><span>비우면 기본 지침으로 돌아가요.</span><span>{cur.system.length}/{MAX_SYSTEM_CHARS}</span></div>
                <p
                  className="text-xs text-gray-500 mt-1">AI가 어떤 태도로, 무엇을 지키며 답할지 적어 주세요. 저장하면 다음 답변부터 바로 적용됩니다(재빌드·크레딧 없음). ⚠️ 비밀번호·API 키·개인정보는 적지 마세요 — 사용자가 AI에게 물어 지침 내용을 알아낼 수 있습니다.</p>
              </div>
            ) : <p
              className="text-xs text-gray-500">이 기능은 정해진 형식으로 답해야 해서 지침을 바꿀 수 없어요.</p>}
            {f.ownerEditable && (
              <div
                className="border p-3 space-y-2"
                style={{ borderColor: '#373d2d22' }}>
                <label
                  className="block text-xs text-gray-600">시험해 보기 — 저장하지 않은 지침으로 답을 먼저 확인해요</label>
                <div className="flex gap-2">
                  <input
                    className={inp}
                    value={tryMsg[k] ?? ''}
                    onChange={(e) => setTryMsg((m) => ({ ...m, [k]: e.target.value }))}
                    placeholder="예: 드라이브가 길고 차분한 향이 좋아요"
                    maxLength={2000} />
                  <button
                    type="button"
                    onClick={() => void tryIt(k)}
                    className="px-3 border text-sm whitespace-nowrap">시험</button>
                </div>
                <p
                  className="text-xs text-gray-500">기능이 함께 보내는 자료(상품 목록 등) 없이 질문만으로 시험해요.</p>
                {tryOut[k] && <div
                  className="text-sm bg-gray-50 border p-3 whitespace-pre-line">{tryOut[k]}</div>}
              </div>
            )}
            {f.ownerEditable && st && st.history.length > 0 && (
              <details className="text-sm">
                <summary
                  className="cursor-pointer">이전 지침 (최근 {HISTORY_KEEP}개)</summary>
                <ul
                  className="mt-2 space-y-2">
                  {st.history.map((h, i) => (
                    <li
                      key={i}
                      className="border p-2"
                      style={{ borderColor: '#373d2d22' }}>
                      <div
                        className="text-xs text-gray-500 flex justify-between"><span>{new Date(h.at).toLocaleString('ko-KR')}</span><button
                        type="button"
                        className="underline"
                        onClick={() => setF({ system: h.text })}>되돌리기</button></div>
                      <div
                        className="text-xs whitespace-pre-line mt-1">{h.text.slice(0, 300)}{h.text.length > 300 ? '…' : ''}</div>
                    </li>
                  ))}
                </ul>
                <p
                  className="text-xs text-gray-500 mt-1">«되돌리기»는 위 칸에 채워 넣기만 해요. «저장»을 눌러야 적용돼요.</p>
              </details>
            )}
            <div
              className="grid sm:grid-cols-2 gap-3">
              <div>
                <label
                  className="block text-xs text-gray-600 mb-1">모델</label>
                <ModelSelect
                  provider={provider}
                  value={cur.model}
                  onChange={(v) => setF({ model: v })}
                  listed={listed}
                  allowDefault />
              </div>
              <div>
                <label
                  className="block text-xs text-gray-600 mb-1">한 번에 보낼 자료 양</label>
                <select
                  className={inp}
                  value={cur.input}
                  onChange={(e) => setF({ input: e.target.value })}>
                  <option value="">기본 ({f.defaultInput.toLocaleString('ko-KR')}자)</option>
                  {INPUT_CHOICES.map((c) => <option
                    key={c.chars}
                    value={String(c.chars)}>{c.label}</option>)}
                </select>
              </div>
            </div>
            <button
              onClick={() => void save()}
              disabled={busy}
              className="px-4 py-2 text-white text-sm disabled:opacity-50"
              style={{ background: '#5b6338' }}>이 카드 저장</button>
          </section>
        );
      })}
    </div>
  );
}
