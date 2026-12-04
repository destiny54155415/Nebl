import { adminLogout, sameOrigin } from '@/lib/admin-auth';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  await adminLogout();
  return Response.json({ ok: true });
}
