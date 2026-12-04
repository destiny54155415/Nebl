import { NextResponse } from 'next/server';
import { getSessionUser, sameSite } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { strip } from '@/lib/shop';

export async function PUT(req: Request) {
  if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const name = strip(body?.name, 40);
  const phone = strip(body?.phone, 20);
  const address = strip(body?.address, 200);
  if (!name) return NextResponse.json({ error: '이름을 입력해 주세요.' }, { status: 400 });
  if (address.length < 5) return NextResponse.json({ error: '배송받을 주소를 입력해 주세요.' }, { status: 400 });
  if (phone && !/^[0-9+\- ]{8,20}$/.test(phone)) return NextResponse.json({ error: '연락처를 확인해 주세요.' }, { status: 400 });
  await prisma.user.update({ where: { id: user.id }, data: { name, phone: phone || null, address } });
  return NextResponse.json({ ok: true });
}
