import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { askAI } from '@/lib/ai';

export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const r = await askAI('recommend', 'Reply with OK');
  if (r.error) {
    const msg =
      r.error === 'no-key'
        ? 'API 키가 없어요. Gemini 키를 저장하거나 .env의 GEMINI_API_KEY를 확인해 주세요.'
        : r.error === 'model-gone'
          ? r.detail || `모델(${r.model || '?'})을 지금 쓸 수 없어요. gemini-3.5-flash로 바꿔 주세요.`
          : r.detail || r.error;
    return Response.json({
      ok: false,
      error: msg,
      code: r.error,
      provider: r.provider,
      model: r.model,
    });
  }
  return Response.json({ ok: true, provider: r.provider, model: r.model });
}
