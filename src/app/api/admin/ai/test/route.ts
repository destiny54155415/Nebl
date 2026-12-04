import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { askAI } from '@/lib/ai';

export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const r = await askAI('recommend', 'Reply with OK');
  return Response.json(r.error ? { ok: false, error: r.error } : { ok: true });
}
