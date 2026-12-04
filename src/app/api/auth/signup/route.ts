import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clientIp, generateToken, hashPassword, sameSite, setSessionCookie } from '@/lib/auth';
import { allow } from '@/lib/ratelimit';
import { strip } from '@/lib/shop';
import { passwordProblem } from '@/lib/password-rule';

export async function POST(req: Request) {
  try {
    if (!sameSite(req)) return NextResponse.json({ error: '요청을 확인할 수 없어요.' }, { status: 403 });
    if (!(await allow(`signup:${clientIp(req)}`, 8, 3600_000))) return NextResponse.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 429 });
    const body = await req.json().catch(() => null);
    const email = strip(body?.email, 120).toLowerCase();
    const password = typeof body?.password === 'string' ? body.password : '';
    const name = strip(body?.name, 40);
    const phone = strip(body?.phone, 20);
    const address = strip(body?.address, 200);
    if (address.length < 5) return NextResponse.json({ error: '배송받을 주소를 입력해 주세요.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: '이메일 형식을 확인해 주세요.' }, { status: 400 });
    const pwProblem = passwordProblem(password);
    if (pwProblem) return NextResponse.json({ error: pwProblem }, { status: 400 });
    if (!name) return NextResponse.json({ error: '이름을 입력해 주세요.' }, { status: 400 });
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return NextResponse.json({ error: '이미 가입된 이메일이에요.' }, { status: 409 });
    const user = await prisma.user.create({ data: { email, password: await hashPassword(password), name, phone: phone || null, address } });
    await setSessionCookie(generateToken(user.id, user.email));
    return NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (e) {
    console.error('signup error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: '회원가입 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
