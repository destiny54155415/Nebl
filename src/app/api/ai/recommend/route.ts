import { NextResponse } from 'next/server';
import { askAI, aiReady } from '@/lib/ai';
import { clientIp, getSessionUser, sameSite } from '@/lib/auth';
import { KIND_LABEL } from '@/lib/format';
import { prisma } from '@/lib/prisma';
import { allow } from '@/lib/ratelimit';
import { FAMILIES, INTENSITIES, SCENES } from '@/lib/survey';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ ready: await aiReady() });
}

type Pick = { id: string; reason: string };
type CatalogRow = {
  id: string;
  name: string;
  tagline: string;
  scentFamily: string;
  kind: string;
  price: number;
  imageUrl: string;
  description: string;
  sortOrder: number;
};

/** Short in-memory catalog so repeat clicks skip a Prisma round-trip. */
let catalogCache: { at: number; rows: CatalogRow[] } | null = null;
const CATALOG_TTL_MS = 45_000;

async function loadCatalog(): Promise<CatalogRow[]> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) return catalogCache.rows;
  const rows = await prisma.product.findMany({
    where: { isPublished: true, stock: { gt: 0 } },
    orderBy: { sortOrder: 'asc' },
    take: 40,
    select: {
      id: true,
      name: true,
      tagline: true,
      scentFamily: true,
      kind: true,
      price: true,
      imageUrl: true,
      description: true,
      sortOrder: true,
    },
  });
  catalogCache = { at: Date.now(), rows };
  return rows;
}

function parsePicks(text: string, valid: Set<string>, max = 3): { summary: string; picks: Pick[] } | null {
  const cleaned = text.replace(/```json|```/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const j = JSON.parse(cleaned.slice(start, end + 1));
    const picks: Pick[] = [];
    for (const p of Array.isArray(j.picks) ? j.picks : []) {
      if (p && typeof p.id === 'string' && valid.has(p.id) && !picks.some((x) => x.id === p.id)) {
        picks.push({ id: p.id, reason: typeof p.reason === 'string' ? p.reason.slice(0, 240) : '' });
      }
    }
    if (!picks.length) return null;
    return { summary: typeof j.summary === 'string' ? j.summary.slice(0, 300) : '', picks: picks.slice(0, max) };
  } catch {
    return null;
  }
}

/** Heuristic ranking when the model returns unusable JSON — still only catalog SKUs. */
function heuristicPicks(products: CatalogRow[], scene: string, families: string[], intensity: string): { summary: string; picks: Pick[] } {
  const famSet = new Set(families);
  const score = (p: CatalogRow) => {
    let s = 0;
    if (p.kind === 'device') s -= 40; // 본체만은 향 추천에 부적합
    if (p.kind === 'refill') s += 12;
    if (p.kind === 'set') s += 8;
    if (famSet.has(p.scentFamily)) s += 30;
    if (families.some((f) => p.name.includes(f) || p.tagline.includes(f) || p.description.includes(f))) s += 8;
    if (scene === '출퇴근길' && /시트러스|허브|자몽|레몬|유칼립|로즈마리/.test(`${p.scentFamily}${p.name}${p.tagline}`)) s += 10;
    if (scene === '장거리 드라이브' && /우디|머스크|시더|우드/.test(`${p.scentFamily}${p.name}${p.tagline}`)) s += 10;
    if (scene === '가족·친구와 함께' && /은은|라이트|플로럴|시트러스/.test(`${p.scentFamily}${p.name}${p.tagline}${p.description}`)) s += 6;
    if (scene === '혼자만의 휴식' && /우디|플로럴|스위트|머스크/.test(`${p.scentFamily}${p.name}${p.tagline}`)) s += 8;
    if (intensity === '은은하게' && p.kind === 'refill') s += 4;
    if (intensity === '진하게' && (p.kind === 'set' || /우디|머스크/.test(p.scentFamily))) s += 6;
    if (intensity === '적당하게') s += 2;
    return s;
  };
  const ranked = [...products].sort((a, b) => score(b) - score(a) || a.sortOrder - b.sortOrder);
  const top = ranked.filter((p) => p.kind !== 'device').slice(0, 3);
  const picks = (top.length ? top : ranked.slice(0, 1)).map((p) => ({
    id: p.id,
    reason: `${families.join('·')} 계열과 ${scene}에 맞춰 고른 ${KIND_LABEL[p.kind] ?? p.kind}예요. ${intensity} 쓰고 싶을 때 잘 맞아요.`,
  }));
  return {
    summary: `${scene}에 ${families.join('·')} 향을 ${intensity} 쓰고 싶은 분께 어울리는 네블 향을 골랐어요.`,
    picks,
  };
}

function mapError(code?: string, detail?: string, model?: string): { status: number; error: string } {
  switch (code) {
    case 'no-key':
      return { status: 503, error: 'not-ready' };
    case 'too-long':
      return { status: 400, error: '설문이 너무 길어요. 다시 골라 주세요.' };
    case 'model-gone':
      return {
        status: 502,
        error:
          detail?.includes('no longer available')
            ? `추천 모델(${model || '알 수 없음'})을 이 API 키로 쓸 수 없어요. /admin/ai에서 gemini-3.5-flash로 바꿔 주세요.`
            : `추천 모델(${model || '설정값'})을 지금 쓸 수 없어요. /admin/ai에서 모델을 확인해 주세요.`,
      };
    case 'empty-answer':
      return { status: 502, error: '추천 문장을 받지 못했어요. 한 번 더 시도해 주세요.' };
    default:
      if (detail && !/^[a-z-]+$/.test(detail) && detail.length < 180) {
        return { status: 502, error: detail };
      }
      return { status: 502, error: '지금은 추천을 만들지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }
}

export async function POST(req: Request) {
  const t0 = Date.now();
  try {
    if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    if (Number(req.headers.get('content-length') || 0) > 4096) return NextResponse.json({ error: '요청이 너무 커요.' }, { status: 413 });

    // Parse body early (cheap) so we can 400 before AI / rate work when survey is incomplete.
    const body = await req.json().catch(() => null);
    const scene = SCENES.includes(body?.scene) ? (body.scene as string) : '';
    const intensity = INTENSITIES.includes(body?.intensity) ? (body.intensity as string) : '';
    const families = (Array.isArray(body?.families) ? body.families : []).filter((f: unknown): f is string => typeof f === 'string' && FAMILIES.includes(f)).slice(0, 6);
    if (!scene) return NextResponse.json({ error: '어떤 장면에서 쓸지 골라 주세요.' }, { status: 400 });
    if (!families.length) return NextResponse.json({ error: '좋아하는 향 계열을 하나 이상 골라 주세요.' }, { status: 400 });
    if (!intensity) return NextResponse.json({ error: '향의 세기를 골라 주세요.' }, { status: 400 });

    // AI off → skip rate/DB/AI work (ready is briefly cached after first hit).
    if (!(await aiReady())) return NextResponse.json({ error: 'not-ready' }, { status: 503 });

    const ip = clientIp(req);
    // Session, catalog, and IP/global rate limits are independent — run together.
    const [user, products, ipOk, allOk] = await Promise.all([
      getSessionUser(),
      loadCatalog(),
      allow(`ai:${ip}`, 10, 10 * 60_000),
      allow('ai:all', 500, 24 * 60 * 60_000),
    ]);
    const tooMany = { error: '추천을 너무 자주 요청했어요. 잠시 후 다시 시도해 주세요.' };
    if (!ipOk) return NextResponse.json(tooMany, { status: 429 });
    if (!allOk) {
      return NextResponse.json({ error: '오늘은 추천 요청이 많아 잠시 쉬고 있어요. 내일 다시 이용해 주세요.' }, { status: 429 });
    }
    if (user && !(await allow(`ai-user:${user.id}`, 20, 60 * 60_000))) {
      return NextResponse.json(tooMany, { status: 429 });
    }

    if (!products.length) return NextResponse.json({ error: '지금 추천할 수 있는 상품이 없어요.' }, { status: 404 });
    const byId = new Map(products.map((p) => [p.id, p]));
    const valid = new Set(byId.keys());

    // Devices add noise/tokens — keep them in byId for safety, omit from the model catalog.
    const forModel = products.filter((p) => p.kind !== 'device');
    const catalogRows = forModel.length ? forModel : products;
    const survey = `장면: ${scene}\n향 계열: ${families.join(', ')}\n세기: ${intensity}`;
    const catalog = catalogRows
      .map((p) => {
        const blurb = (p.tagline || p.description).replace(/\s+/g, ' ').trim().slice(0, 48);
        return `${p.id}|${p.name}|${p.scentFamily || '—'}|${KIND_LABEL[p.kind] ?? p.kind}|${blurb}`;
      })
      .join('\n');
    const prompt =
      `설문에 맞는 네블 상품 1~3개를 목록 id로만 고르세요(잘 맞는 순).\n\n` +
      `[설문]\n${survey}\n\n` +
      `[목록] id|이름|계열|종류|한줄\n${catalog}\n\n` +
      `규칙: 목록 id만·리필/세트 우선·reason/summary는 짧은 한국어 1~2문장·JSON만.\n` +
      `{"summary":"…","picks":[{"id":"…","reason":"…"}]}`;

    const r = await askAI('recommend', prompt, { maxOutputTokens: 512, json: true });
    if (r.error === 'no-key') return NextResponse.json({ error: 'not-ready' }, { status: 503 });

    let parsed = r.text ? parsePicks(r.text, valid, 3) : null;
    let via: 'ai' | 'heuristic' = 'ai';
    if (!parsed) {
      // 모델 실패·빈 답·깨진 JSON → 카탈로그 휴리스틱으로 상품 링크는 유지
      if (r.error && r.error !== 'empty-answer' && r.error !== 'too-long') {
        console.error('[recommend] ai error', r.provider, r.model, String(r.error).slice(0, 80), String(r.detail || '').slice(0, 80));
      }
      // model-gone / too-long / hard provider errors: show a concrete Korean message
      if (r.error === 'too-long' || r.error === 'model-gone') {
        const mapped = mapError(r.error, r.detail, r.model);
        return NextResponse.json({ error: mapped.error }, { status: mapped.status });
      }
      if (r.error && r.error !== 'empty-answer' && !/^[a-z-]+$/.test(r.error)) {
        const mapped = mapError(r.error, r.error, r.model);
        return NextResponse.json({ error: mapped.error }, { status: mapped.status });
      }
      parsed = heuristicPicks(products, scene, families, intensity);
      via = 'heuristic';
    }

    const picks = parsed.picks.map((p) => {
      const pr = byId.get(p.id)!;
      return {
        id: pr.id,
        name: pr.name,
        tagline: pr.tagline,
        scentFamily: pr.scentFamily,
        kind: pr.kind,
        price: pr.price,
        imageUrl: pr.imageUrl,
        reason: p.reason,
        href: `/products/${pr.id}`,
      };
    });
    // Log after response path — do not block the guest on a side-effect write.
    void prisma.aiRecommendLog
      .create({
        data: {
          userId: user?.id ?? null,
          inputSurvey: survey.slice(0, 1000),
          resultProducts: JSON.stringify({ via, picks: parsed.picks }).slice(0, 4000),
        },
      })
      .catch(() => null);

    const res = NextResponse.json({ summary: parsed.summary, picks, via });
    res.headers.set('Server-Timing', `total;dur=${Date.now() - t0}`);
    return res;
  } catch (e) {
    console.error('recommend error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
