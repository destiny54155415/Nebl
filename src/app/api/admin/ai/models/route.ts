import { isAdmin } from '@/lib/admin-auth';
import { listModels } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const provider = new URL(req.url).searchParams.get('provider');
  if (provider !== 'openai' && provider !== 'anthropic') return Response.json({ error: 'bad-provider' }, { status: 400 });
  return Response.json(await listModels(provider));
}
