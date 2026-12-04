// the ONLY place that calls an AI provider. Server only — never import in a 'use client' file.
import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { AI_FEATURES, DEFAULT_MODEL, INPUT_CHOICES, MAX_SYSTEM_CHARS, modelFits, type AiFeature, type FeatureKey, type Provider } from '@/lib/ai-features';

const MAX_OUTPUT_TOKENS = 2048;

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

/** Effective settings for one feature. */
export async function aiConfig(feature: FeatureKey) {
  const f: AiFeature = AI_FEATURES[feature];
  const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: 'ai.' }, NOT: { key: { endsWith: '.history' } } } });
  const get = (k: string) => rows.find((r) => r.key === k)?.value?.trim() || '';
  const provider: Provider = get('ai.provider') === 'anthropic' ? 'anthropic' : 'openai';
  const sealed = get(`ai.key.${provider}`);
  let key: string | null = null;
  try {
    key = sealed ? open(sealed) : null;
  } catch {
    key = null;
  }
  const model = [get(`ai.f.${feature}.model`), get('ai.model')].find((m) => m && modelFits(provider, m)) || DEFAULT_MODEL[provider];
  const owner = f.ownerEditable ? (get(`ai.f.${feature}.system`) || (f.legacy ? get('ai.systemPrompt') : '')).slice(0, MAX_SYSTEM_CHARS) : '';
  const maxInput = allowedInput(Number(get(`ai.f.${feature}.input`)), f.defaultInput);
  const noted = rows.filter((r) => r.key.startsWith(NOTICE_PREFIX)).map((r) => r.key.slice(NOTICE_PREFIX.length));
  return { provider, model, key, system: owner || f.defaultSystem, ownerSystem: owner, maxInput, noted };
}

/** True when a key is saved for the chosen provider (used to show «AI 기능 준비 중»). */
export async function aiReady(): Promise<boolean> {
  try {
    return !!(await aiConfig('recommend')).key;
  } catch {
    return false;
  }
}

export async function askAI(feature: FeatureKey, prompt: string, opts?: { draftSystem?: string }): Promise<{ text?: string; error?: string }> {
  try {
    const cfg = await aiConfig(feature);
    if (!cfg.key) return { error: 'no-key' };
    const f: AiFeature = AI_FEATURES[feature];
    const draft = f.ownerEditable && typeof opts?.draftSystem === 'string' ? opts.draftSystem.trim().slice(0, MAX_SYSTEM_CHARS) || f.defaultSystem : undefined;
    const system = draft ?? cfg.system;
    if (prompt.length > cfg.maxInput) return { error: 'too-long' };
    const { model, key } = cfg;
    let text = '';
    if (cfg.provider === 'openai') {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          max_completion_tokens: MAX_OUTPUT_TOKENS,
          ...(/^(gpt-([5-9]|\d{2,})|o\d)/.test(model) && !/chat/.test(model) ? { reasoning_effort: 'low' } : {}),
          messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: prompt }],
        }),
        signal: AbortSignal.timeout(90_000),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 404) {
        await noteModelGone(model, j.error?.message ?? 'HTTP 404', cfg.noted);
        return { error: 'model-gone' };
      }
      if (!r.ok) return { error: j.error?.message ?? `HTTP ${r.status}` };
      text = j.choices?.[0]?.message?.content ?? '';
    } else {
      const call = (effort: boolean) =>
        fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            max_tokens: MAX_OUTPUT_TOKENS,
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
      if (r.status === 404) {
        await noteModelGone(model, j.error?.message ?? 'HTTP 404', cfg.noted);
        return { error: 'model-gone' };
      }
      if (!r.ok) return { error: j.error?.message ?? `HTTP ${r.status}` };
      text = (j.content ?? []).map((b: { text?: string }) => b.text ?? '').join('');
    }
    await clearModelGone(model, cfg.noted);
    return text.trim() ? { text } : { error: 'empty-answer' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'network' };
  }
}

const OPENAI_CHAT = /^(gpt-|o\d)/;
const OPENAI_NOT_CHAT = /(audio|realtime|tts|transcribe|image|search|embed|moderation|codex|deep-research|live|instruct|-pro(-|$))/;

export async function listModels(provider: Provider): Promise<{ models?: { id: string; label: string; endsOn?: string }[]; error?: string }> {
  if (provider !== 'openai' && provider !== 'anthropic') return { error: 'bad-provider' };
  try {
    const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: 'ai.key.' } } });
    const sealed = rows.find((r) => r.key === `ai.key.${provider}`)?.value;
    let key: string | null = null;
    try {
      key = sealed ? open(sealed) : null;
    } catch {
      key = null;
    }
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
