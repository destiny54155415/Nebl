// FOUNDRY MEDIA KIT 2/3: src/app/api/admin/media-ticket/route.ts  (copy as-is)
import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { mediaApi, mediaTicket } from '@/lib/foundry-media';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const upload = mediaTicket('upload');
  const generate = mediaTicket('generate');
  if (!upload || !generate) return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  return NextResponse.json({ api: mediaApi(), upload, generate });
}
