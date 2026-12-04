import { changeAdminPassword, isAdmin, sameOrigin } from '@/lib/admin-auth';

export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const r = await changeAdminPassword(body?.current, body?.next);
  if (r === 'ok') return Response.json({ ok: true });
  return Response.json({ error: r }, { status: r === 'wrong' ? 401 : 400 });
}
