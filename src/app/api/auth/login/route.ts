import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clientIp, generateToken, sameSite, setSessionCookie, verifyPassword } from '@/lib/auth';
import { allow } from '@/lib/ratelimit';
import { strip } from '@/lib/shop';

const MAX_FAILS = 5;
const LOCK_MS = 10 * 60_000;

export async function POST(req: Request) {
  try {
    if (!sameSite(req)) return NextResponse.json({ error: '요청을 확인할 수 없어요.' }, { status: 403 });
    if (!(await allow(`login:${clientIp(req)}`, 15, 10 * 60_000))) return NextResponse.json({ error: '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.' }, { status: 429 });
    const body = await req.json().catch(() => null);
    const email = strip(body?.email, 120).toLowerCase();
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!email || !password) return NextResponse.json({ error: '이메일과 비밀번호를 입력해 주세요.' }, { status: 400 });
    // 같은 이메일·같은 주소에서 10분 안에 5번 틀리면 잠깐 잠근다 (없는 이메일도 똑같이 세어 계정 존재를 알려주지 않는다)
    const failBucket = `loginfail:${email}:${clientIp(req)}`;
    const since = new Date(Date.now() - LOCK_MS);
    const fails = await prisma.rateHit.count({ where: { bucket: failBucket, createdAt: { gte: since } } }).catch(() => 0);
    if (fails >= MAX_FAILS) {
      return NextResponse.json({ error: '로그인에 5번 실패해서 잠시 잠겼어요. 10분 뒤에 다시 시도해 주세요.' }, { status: 429 });
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.password))) {
      await prisma.rateHit.create({ data: { bucket: failBucket } }).catch(() => null);
      const left = MAX_FAILS - fails - 1;
      return NextResponse.json(
        { error: left > 0 ? `이메일 또는 비밀번호가 올바르지 않아요. (${left}번 더 틀리면 잠시 잠겨요)` : '로그인에 5번 실패해서 잠시 잠겼어요. 10분 뒤에 다시 시도해 주세요.' },
        { status: left > 0 ? 401 : 429 },
      );
    }
    await prisma.rateHit.deleteMany({ where: { bucket: failBucket } }).catch(() => null);
    await setSessionCookie(generateToken(user.id, user.email));
    return NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (e) {
    console.error('login error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: '로그인 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
