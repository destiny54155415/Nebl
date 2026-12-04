import { NextResponse } from 'next/server';
import { clearSessionCookie, sameSite } from '@/lib/auth';

export async function POST(req: Request) {
  if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
