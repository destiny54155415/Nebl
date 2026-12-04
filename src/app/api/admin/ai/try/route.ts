import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { askAI } from '@/lib/ai';
import { isFeature } from '@/lib/ai-features';

export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const b = (await req.json().catch(() => null)) as { feature?: unknown; message?: unknown; draft?: unknown } | null;
  if (!isFeature(b?.feature)) return Response.json({ error: 'bad feature' }, { status: 400 });
  const message = typeof b?.message === 'string' ? b.message.trim() : '';
  if (!message || message.length > 2000) return Response.json({ error: '질문은 1~2,000자로 적어 주세요.' }, { status: 400 });
  const draft = typeof b?.draft === 'string' ? b.draft : '';
  const r = await askAI(b.feature, message, { draftSystem: draft });
  return Response.json(r);
}
