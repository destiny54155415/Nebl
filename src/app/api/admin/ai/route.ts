import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { aiConfig, bustAiReadyCache, NOTICE_PREFIX, parseNotice, seal } from '@/lib/ai';
import { AI_FEATURES, HISTORY_KEEP, INPUT_CHOICES, isFeature, MAX_SYSTEM_CHARS, modelFits, type FeatureKey, type Provider } from '@/lib/ai-features';

export const dynamic = 'force-dynamic';

const MODEL_RE = /^[\w.:-]{1,64}$/;

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: 'ai.' } } });
  const get = (k: string) => rows.find((r) => r.key === k)?.value ?? '';
  const rawProvider = get('ai.provider');
  const provider: Provider = rawProvider === 'anthropic' || rawProvider === 'gemini' ? rawProvider : 'openai';
  const keyMeta = async () => {
    try {
      const cfg = await aiConfig('recommend');
      return {
        last4: cfg.key ? cfg.key.slice(-4) : null,
        keySource: cfg.keySource,
        effectiveProvider: cfg.provider,
      };
    } catch {
      return { last4: null, keySource: null as 'sealed' | 'env' | null, effectiveProvider: provider };
    }
  };
  const features: Record<string, unknown> = {};
  const effectiveModels = new Set<string>();
  for (const k of Object.keys(AI_FEATURES) as FeatureKey[]) {
    const cfg = await aiConfig(k);
    effectiveModels.add(cfg.model);
    let history: unknown = [];
    try {
      history = JSON.parse(get(`ai.f.${k}.history`) || '[]');
    } catch {
      history = [];
    }
    features[k] = {
      system: get(`ai.f.${k}.system`),
      model: get(`ai.f.${k}.model`),
      input: get(`ai.f.${k}.input`),
      effectiveModel: cfg.model,
      effectiveInput: cfg.maxInput,
      history: Array.isArray(history) ? history : [],
    };
  }
  const notices = rows
    .filter((r) => r.key.startsWith(NOTICE_PREFIX))
    .map((r) => ({ model: r.key.slice(NOTICE_PREFIX.length), n: parseNotice(r.value) }))
    .filter((x) => x.n && effectiveModels.has(x.model))
    .map((x) => ({ model: x.model, at: x.n!.at, detail: x.n!.detail }));
  const meta = await keyMeta();
  return Response.json({
    provider,
    model: get('ai.model'),
    last4: meta.last4,
    keySource: meta.keySource,
    effectiveProvider: meta.effectiveProvider,
    notices,
    features,
  });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return Response.json({ error: 'bad body' }, { status: 400 });
  const provider = b.provider;
  if (provider !== 'openai' && provider !== 'anthropic' && provider !== 'gemini') return Response.json({ error: '제공사를 골라 주세요.' }, { status: 400 });

  const oldRow = await prisma.appSetting.findUnique({ where: { key: 'ai.provider' } });
  const changed = !!oldRow && oldRow.value !== provider;
  const set = (key: string, value: string) => prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  const del = (key: string) => prisma.appSetting.deleteMany({ where: { key } });

  if (typeof b.key === 'string' && b.key.trim()) {
    const k = b.key.trim();
    if (k.length < 20 || k.length > 300) return Response.json({ error: '키 길이를 확인해 주세요.' }, { status: 400 });
    try {
      await set(`ai.key.${provider}`, seal(k));
    } catch {
      return Response.json({ error: '키를 안전하게 저장하지 못했어요.' }, { status: 500 });
    }
  }
  await set('ai.provider', provider);

  const modelRow = async (key: string, v: unknown) => {
    const m = typeof v === 'string' ? v.trim() : '';
    if (!m || (changed && !modelFits(provider, m))) return del(key);
    if (!MODEL_RE.test(m)) throw new Error('model');
    return set(key, m);
  };
  try {
    await modelRow('ai.model', b.model);
    const fs = (b.features && typeof b.features === 'object' ? b.features : {}) as Record<string, Record<string, unknown>>;
    for (const k of Object.keys(fs)) {
      if (!isFeature(k)) continue;
      const f = fs[k] ?? {};
      await modelRow(`ai.f.${k}.model`, f.model);
      const inp = Number(f.input);
      if (INPUT_CHOICES.some((c) => c.chars === inp)) await set(`ai.f.${k}.input`, String(inp));
      else await del(`ai.f.${k}.input`);
      if (AI_FEATURES[k].ownerEditable && typeof f.system === 'string') {
        const next = f.system.trim().slice(0, MAX_SYSTEM_CHARS);
        const prevRow = await prisma.appSetting.findUnique({ where: { key: `ai.f.${k}.system` } });
        const prev = prevRow?.value ?? '';
        if (next !== prev) {
          if (prev) {
            let hist: { text: string; at: string }[] = [];
            try {
              const h = JSON.parse((await prisma.appSetting.findUnique({ where: { key: `ai.f.${k}.history` } }))?.value ?? '[]');
              hist = Array.isArray(h) ? h : [];
            } catch {
              hist = [];
            }
            if (hist[0]?.text !== prev) hist.unshift({ text: prev, at: new Date().toISOString() });
            await set(`ai.f.${k}.history`, JSON.stringify(hist.slice(0, HISTORY_KEEP)));
          }
          if (next) await set(`ai.f.${k}.system`, next);
          else await del(`ai.f.${k}.system`);
        }
      }
    }
  } catch {
    return Response.json({ error: '모델 이름을 확인해 주세요.' }, { status: 400 });
  }
  bustAiReadyCache();
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  await prisma.appSetting.deleteMany({ where: { key: { startsWith: 'ai.key.' } } });
  bustAiReadyCache();
  return Response.json({ ok: true });
}
