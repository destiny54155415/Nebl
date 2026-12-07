// the ONLY place that calls an AI provider. Server only — never import in a 'use client' file.
import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';
import {
  AI_FEATURES,
  DEFAULT_MODEL,
  INPUT_CHOICES,
  MAX_SYSTEM_CHARS,
  RETIRED_GEMINI_MODELS,
  modelFits,
  type AiFeature,
  type FeatureKey,
  type Provider,
} from '@/lib/ai-features';

const MAX_OUTPUT_TOKENS = 2048;
/** Recommend JSON is tiny — keep ceiling low once thinking is disabled. */
const RECOMMEND_OUTPUT_TOKENS = 768;

let readyCache: { at: number; ready: boolean } | null = null;
const READY_CACHE_MS = 20_000;

/** Clear after admin AI key/provider saves so storefront readiness updates quickly. */
export function bustAiReadyCache() {
  readyCache = null;
}

const parseProvider = (v: string): Provider => (v === 'anthropic' || v === 'gemini' ? v : 'openai');

const PROVIDERS: Provider[] = ['gemini', 'openai', 'anthropic'];

/** Env fallback when admin UI has not saved a sealed key yet. */
function envKey(provider: Provider): string | null {
  const raw =
    provider === 'openai'
      ? process.env.OPENAI_API_KEY
      : provider === 'anthropic'
        ? process.env.ANTHROPIC_API_KEY
        : process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const k = raw?.trim();
  return k && k.length >= 20 ? k : null;
}

function openSealed(sealed: string): string | null {
  try {
    return sealed ? open(sealed) : null;
  } catch {
    return null;
  }
}

/**
 * Resolve provider + key.
 * 1) Saved provider’s sealed key → that provider’s env
 * 2) If still empty, any other sealed key, then any other env key (Gemini preferred for env).
 */
function resolveKey(
  savedProvider: Provider,
  sealedByProvider: Partial<Record<Provider, string>>,
): { provider: Provider; key: string | null; keySource: 'sealed' | 'env' | null } {
  const sealed = openSealed(sealedByProvider[savedProvider] ?? '');
  if (sealed) return { provider: savedProvider, key: sealed, keySource: 'sealed' };
  const env = envKey(savedProvider);
  if (env) return { provider: savedProvider, key: env, keySource: 'env' };

  for (const p of PROVIDERS) {
    if (p === savedProvider) continue;
    const k = openSealed(sealedByProvider[p] ?? '');
    if (k) return { provider: p, key: k, keySource: 'sealed' };
  }
  for (const p of PROVIDERS) {
    if (p === savedProvider) continue;
    const k = envKey(p);
    if (k) return { provider: p, key: k, keySource: 'env' };
  }
  return { provider: savedProvider, key: null, keySource: null };
}

const encKey = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error('JWT_SECRET missing — cannot store AI keys safely');
  return crypto.createHash('sha256').update('ai-key:' + s).digest();
};
export function seal(plain: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', encKey(), iv);
  const data = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
}
function open(sealed: string) {
  const [iv, tag, data] = sealed.split('.').map((s) => Buffer.from(s, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', encKey(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
}

const allowedInput = (n: number, fallback: number) => (INPUT_CHOICES.some((c) => c.chars === n) ? n : fallback);
const NO_EFFORT = new Set<string>();
const SAFE_ID = /^[\w.:-]{1,64}$/;

export const NOTICE_PREFIX = 'ai.notice.model.';
export function parseNotice(v: string): { at: string; detail: string } | null {
  try {
    const n = JSON.parse(v);
    return n && typeof n.at === 'string' ? { at: n.at, detail: typeof n.detail === 'string' ? n.detail : '' } : null;
  } catch {
    return null;
  }
}
async function noteModelGone(model: string, detail: string, noted: string[]) {
  if (noted.includes(model) || !SAFE_ID.test(model) || model.endsWith('.history')) return;
  try {
    const value = JSON.stringify({ at: new Date().toISOString(), detail: String(detail).slice(0, 300) });
    await prisma.appSetting.upsert({ where: { key: NOTICE_PREFIX + model }, update: { value }, create: { key: NOTICE_PREFIX + model, value } });
  } catch {
    /* only a notice */
  }
}
async function clearModelGone(model: string, noted: string[]) {
  if (!noted.includes(model)) return;
  try {
    await prisma.appSetting.deleteMany({ where: { key: NOTICE_PREFIX + model } });
  } catch {
    /* next answer retries */
  }
}

function pickModel(provider: Provider, featureModel: string, appModel: string): string {
  const raw = [featureModel, appModel].find((m) => m && modelFits(provider, m)) || DEFAULT_MODEL[provider];
  if (provider === 'gemini' && RETIRED_GEMINI_MODELS.has(raw)) return DEFAULT_MODEL.gemini;
  return raw;
}

/** Persist corrected provider/model when env/key reality disagrees with saved AppSetting. */
async function healAiSettings(savedProvider: Provider, provider: Provider, chosen: string, feature: FeatureKey, featureModel: string, appModel: string) {
  try {
    const set = (key: string, value: string) => prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
    if (savedProvider !== provider) await set('ai.provider', provider);
    // Pin working default when missing, retired, or mismatched (e.g. leftover openai id under gemini).
    if (!appModel || appModel !== chosen || (provider === 'gemini' && RETIRED_GEMINI_MODELS.has(appModel)) || !modelFits(provider, appModel || chosen)) {
      await set('ai.model', chosen);
    }
    if (featureModel && ((provider === 'gemini' && RETIRED_GEMINI_MODELS.has(featureModel)) || !modelFits(provider, featureModel))) {
      await prisma.appSetting.deleteMany({ where: { key: `ai.f.${feature}.model` } });
    }
  } catch {
    /* heal is best-effort */
  }
}

/** Effective settings for one feature. */
export async function aiConfig(feature: FeatureKey) {
  const f: AiFeature = AI_FEATURES[feature];
  const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: 'ai.' }, NOT: { key: { endsWith: '.history' } } } });
  const get = (k: string) => rows.find((r) => r.key === k)?.value?.trim() || '';
  const savedProvider = parseProvider(get('ai.provider'));
  const sealedByProvider: Partial<Record<Provider, string>> = {};
  for (const p of PROVIDERS) {
    const v = get(`ai.key.${p}`);
    if (v) sealedByProvider[p] = v;
  }
  const { provider, key, keySource } = resolveKey(savedProvider, sealedByProvider);
  const featureModel = get(`ai.f.${feature}.model`);
  const appModel = get('ai.model');
  const model = pickModel(provider, featureModel, appModel);
  const needsHeal =
    savedProvider !== provider ||
    !appModel ||
    appModel !== model ||
    (provider === 'gemini' && (RETIRED_GEMINI_MODELS.has(appModel) || RETIRED_GEMINI_MODELS.has(featureModel))) ||
    !!(featureModel && !modelFits(provider, featureModel));
  if (needsHeal) void healAiSettings(savedProvider, provider, model, feature, featureModel, appModel);
  const owner = f.ownerEditable ? (get(`ai.f.${feature}.system`) || (f.legacy ? get('ai.systemPrompt') : '')).slice(0, MAX_SYSTEM_CHARS) : '';
  const maxInput = allowedInput(Number(get(`ai.f.${feature}.input`)), f.defaultInput);
  const noted = rows.filter((r) => r.key.startsWith(NOTICE_PREFIX)).map((r) => r.key.slice(NOTICE_PREFIX.length));
  return { provider, savedProvider, model, key, keySource, system: owner || f.defaultSystem, ownerSystem: owner, maxInput, noted };
}

/** True when a key is saved for the chosen provider (used to show «AI 기능 준비 중»). */
export async function aiReady(): Promise<boolean> {
  try {
    if (readyCache && Date.now() - readyCache.at < READY_CACHE_MS) return readyCache.ready;
    const ready = !!(await aiConfig('recommend')).key;
    readyCache = { at: Date.now(), ready };
    return ready;
  } catch {
    return false;
  }
}

export type AskAIResult = {
  text?: string;
  error?: string;
  /** Short Korean (or safe English) detail for admins / UI — never includes API keys. */
  detail?: string;
  provider?: Provider;
  model?: string;
};

function sanitizeApiDetail(raw: unknown, status?: number): string {
  const s = String(raw ?? (status ? `HTTP ${status}` : '')).replace(/\s+/g, ' ').trim().slice(0, 220);
  if (!s) return status ? `HTTP ${status}` : '';
  // Drop anything that looks like a key fragment.
  if (/AIza[0-9A-Za-z_-]{10,}|sk-[A-Za-z0-9]{10,}|sk-ant-/i.test(s)) return status ? `HTTP ${status}` : 'provider-error';
  return s;
}

function koreanProviderError(provider: Provider, status: number, detail: string): string {
  if (status === 401 || status === 403) return 'API 키가 거부됐어요. /admin/ai에서 키를 확인해 주세요.';
  if (status === 429) return 'AI 사용량 한도에 걸렸어요. 잠시 후 다시 시도해 주세요.';
  if (status >= 500) return 'AI 서버가 잠시 불안정해요. 잠시 후 다시 시도해 주세요.';
  if (detail) return detail;
  return `${provider} 응답 오류 (HTTP ${status})`;
}

export async function askAI(
  feature: FeatureKey,
  prompt: string,
  opts?: { draftSystem?: string; maxOutputTokens?: number; json?: boolean },
): Promise<AskAIResult> {
  try {
    const cfg = await aiConfig(feature);
    if (!cfg.key) return { error: 'no-key', detail: 'API 키가 없어요. /admin/ai에서 Gemini 키를 저장하거나 .env의 GEMINI_API_KEY를 확인해 주세요.', provider: cfg.provider, model: cfg.model };
    const f: AiFeature = AI_FEATURES[feature];
    const draft = f.ownerEditable && typeof opts?.draftSystem === 'string' ? opts.draftSystem.trim().slice(0, MAX_SYSTEM_CHARS) || f.defaultSystem : undefined;
    const system = draft ?? cfg.system;
    if (prompt.length > cfg.maxInput) return { error: 'too-long', detail: '입력이 너무 길어요.', provider: cfg.provider, model: cfg.model };
    const { model, key } = cfg;
    const meta = { provider: cfg.provider, model };
    const outTokens = Math.min(
      MAX_OUTPUT_TOKENS,
      Math.max(64, opts?.maxOutputTokens ?? (feature === 'recommend' ? RECOMMEND_OUTPUT_TOKENS : MAX_OUTPUT_TOKENS)),
    );
    // Only when the caller opts in (recommend route) — admin try/test stay free-form.
    const wantJson = opts?.json === true;
    let text = '';
    if (cfg.provider === 'openai') {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          max_completion_tokens: outTokens,
          ...(/^(gpt-([5-9]|\d{2,})|o\d)/.test(model) && !/chat/.test(model) ? { reasoning_effort: 'low' } : {}),
          ...(wantJson ? { response_format: { type: 'json_object' } } : {}),
          messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: prompt }],
        }),
        signal: AbortSignal.timeout(90_000),
      });
      const j = await r.json().catch(() => ({}));
      const detail = sanitizeApiDetail(j.error?.message, r.status);
      if (r.status === 404) {
        await noteModelGone(model, detail || 'HTTP 404', cfg.noted);
        return { error: 'model-gone', detail: detail || `'${model}' 모델을 찾을 수 없어요.`, ...meta };
      }
      if (!r.ok) return { error: koreanProviderError('openai', r.status, detail), detail, ...meta };
      text = j.choices?.[0]?.message?.content ?? '';
    } else if (cfg.provider === 'gemini') {
      const modelId = model.replace(/^models\//, '');
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
      // Flash 2.5/3.x default thinking burns maxOutputTokens and adds multi-second latency.
      // Shop/admin prompts here are short — disable thinking; retry without the field if rejected.
      const geminiBody = (thinkOff: boolean) =>
        JSON.stringify({
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: outTokens,
            temperature: wantJson ? 0.35 : 0.7,
            ...(wantJson ? { responseMimeType: 'application/json' } : {}),
            ...(thinkOff ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
          },
        });
      const callGemini = (thinkOff: boolean) =>
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: geminiBody(thinkOff),
          signal: AbortSignal.timeout(90_000),
        });
      let r = await callGemini(true);
      let j = await r.json().catch(() => ({}));
      if (r.status === 400 && /thinking|Thinking|budget/i.test(String(j.error?.message ?? ''))) {
        r = await callGemini(false);
        j = await r.json().catch(() => ({}));
      }
      const detail = sanitizeApiDetail(j.error?.message, r.status);
      if (r.status === 404) {
        await noteModelGone(model, detail || 'HTTP 404', cfg.noted);
        return {
          error: 'model-gone',
          detail: detail || `'${model}' 모델을 이 키로 쓸 수 없어요. /admin/ai에서 gemini-3.5-flash 등으로 바꿔 주세요.`,
          ...meta,
        };
      }
      if (!r.ok) return { error: koreanProviderError('gemini', r.status, detail), detail, ...meta };
      const parts = j.candidates?.[0]?.content?.parts;
      text = Array.isArray(parts)
        ? parts
            .filter((p: { thought?: boolean; text?: string }) => !p.thought)
            .map((p: { text?: string }) => p.text ?? '')
            .join('')
        : '';
    } else {
      const call = (effort: boolean) =>
        fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            max_tokens: outTokens,
            ...(effort ? { output_config: { effort: 'low' } } : {}),
            ...(system ? { system } : {}),
            messages: [{ role: 'user', content: prompt }],
          }),
          signal: AbortSignal.timeout(90_000),
        });
      let r = await call(!NO_EFFORT.has(model));
      let j = await r.json().catch(() => ({}));
      if (r.status === 400 && !NO_EFFORT.has(model) && /does not support.*effort/i.test(j.error?.message ?? '')) {
        NO_EFFORT.add(model);
        r = await call(false);
        j = await r.json().catch(() => ({}));
      }
      const detail = sanitizeApiDetail(j.error?.message, r.status);
      if (r.status === 404) {
        await noteModelGone(model, detail || 'HTTP 404', cfg.noted);
        return { error: 'model-gone', detail: detail || `'${model}' 모델을 찾을 수 없어요.`, ...meta };
      }
      if (!r.ok) return { error: koreanProviderError('anthropic', r.status, detail), detail, ...meta };
      text = (j.content ?? []).map((b: { text?: string }) => b.text ?? '').join('');
    }
    void clearModelGone(model, cfg.noted);
    return text.trim() ? { text, ...meta } : { error: 'empty-answer', detail: '모델이 빈 답을 보냈어요.', ...meta };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'network';
    const detail = /aborted|timeout/i.test(msg) ? 'AI 응답이 시간 초과됐어요.' : sanitizeApiDetail(msg);
    return { error: detail || 'network', detail };
  }
}

const OPENAI_CHAT = /^(gpt-|o\d)/;
const OPENAI_NOT_CHAT = /(audio|realtime|tts|transcribe|image|search|embed|moderation|codex|deep-research|live|instruct|-pro(-|$))/;

export async function listModels(provider: Provider): Promise<{ models?: { id: string; label: string; endsOn?: string }[]; error?: string }> {
  if (provider !== 'openai' && provider !== 'anthropic' && provider !== 'gemini') return { error: 'bad-provider' };
  try {
    const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: 'ai.key.' } } });
    const sealedByProvider: Partial<Record<Provider, string>> = {};
    for (const p of PROVIDERS) {
      const v = rows.find((r) => r.key === `ai.key.${p}`)?.value?.trim();
      if (v) sealedByProvider[p] = v;
    }
    // Prefer the requested provider’s key (sealed → env); do not jump to another provider’s models.
    const sealed = openSealed(sealedByProvider[provider] ?? '');
    const key = sealed || envKey(provider);
    if (!key) return { error: 'no-key' };
    if (provider === 'openai') {
      const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15_000) });
      const j = await r.json();
      if (!r.ok) return { error: j.error?.message ?? `HTTP ${r.status}` };
      const all: { id: string; created?: number; shutdown_date?: string }[] = Array.isArray(j.data) ? j.data : [];
      const ids = new Set(all.map((m) => m.id));
      const today = new Date().toISOString().slice(0, 10);
      const models = all
        .filter((m) => typeof m.id === 'string' && SAFE_ID.test(m.id) && OPENAI_CHAT.test(m.id) && !OPENAI_NOT_CHAT.test(m.id))
        .filter((m) => !(typeof m.shutdown_date === 'string' && m.shutdown_date <= today))
        .filter((m) => {
          const base = m.id.replace(/-\d{4}-\d{2}-\d{2}$/, '');
          return base === m.id || !ids.has(base);
        })
        .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))
        .slice(0, 40)
        .map((m) => ({ id: m.id, label: m.id, ...(typeof m.shutdown_date === 'string' ? { endsOn: m.shutdown_date.slice(0, 10) } : {}) }));
      return { models };
    }
    if (provider === 'gemini') {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
        headers: { 'x-goog-api-key': key },
        signal: AbortSignal.timeout(15_000),
      });
      const j = await r.json();
      if (!r.ok) return { error: j.error?.message ?? `HTTP ${r.status}` };
      const all: { name?: string; displayName?: string; supportedGenerationMethods?: string[] }[] = Array.isArray(j.models) ? j.models : [];
      return {
        models: all
          .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map((m) => {
            const id = String(m.name ?? '').replace(/^models\//, '');
            return { id, label: (typeof m.displayName === 'string' && m.displayName.slice(0, 80)) || id };
          })
          .filter((m) => SAFE_ID.test(m.id) && /^gemini/i.test(m.id))
          .slice(0, 40),
      };
    }
    const r = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(15_000) });
    const j = await r.json();
    if (!r.ok) return { error: j.error?.message ?? `HTTP ${r.status}` };
    const all: { id: string; display_name?: string }[] = Array.isArray(j.data) ? j.data : [];
    return {
      models: all
        .filter((m) => typeof m.id === 'string' && SAFE_ID.test(m.id) && /^claude/i.test(m.id))
        .map((m) => ({ id: m.id, label: (typeof m.display_name === 'string' && m.display_name.slice(0, 80)) || m.id })),
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'network' };
  }
}
