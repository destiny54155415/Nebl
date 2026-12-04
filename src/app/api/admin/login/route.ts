import { adminLogin, sameOrigin } from '@/lib/admin-auth';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const xff = req.headers.get('x-forwarded-for');
  const ip = xff ? xff.split(',')[0].trim() : 'unknown';
  const r = await adminLogin(body?.password, ip);
  if (r === 'ok') return Response.json({ ok: true });
  if (r === 'locked') return Response.json({ error: 'locked' }, { status: 429 });
  return Response.json({ error: 'wrong' }, { status: 401 });
}
