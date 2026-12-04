// FOUNDRY ADMIN KIT: src/lib/admin-auth.ts  (copy as-is)
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';

const COOKIE = 'admin_token';
const MAX_AGE = 60 * 60 * 8; // 8 hours
const scryptAsync = promisify(crypto.scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
// Failed-login counters (per key + one global): counted BEFORE the password check so parallel guesses cannot slip past.
const fails = new Map<string, { n: number; until: number }>();
const WINDOW = 10 * 60_000;

function appSecret(): string {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error('JWT_SECRET missing');
  return s;
}
const sha = (s: string) => crypto.createHash('sha256').update(s).digest();
/** Fingerprint of the platform password (ADMIN_PASSWORD + ADMIN_RESET), keyed with JWT_SECRET — '' when unset. */
function envPrint(): string {
  const env = process.env.ADMIN_PASSWORD;
  if (!env || !env.trim()) return '';
  return crypto.createHmac('sha256', appSecret()).update(`${env}|${process.env.ADMIN_RESET ?? ''}`).digest('hex').slice(0, 16);
}
/** A password changed on the admin page — valid only while ADMIN_PASSWORD is the one it replaced.
 *  If the owner forgets it, a modify build that sets ADMIN_PASSWORD + a new ADMIN_RESET wins again (recovery path).
 *  (A new JWT_SECRET also resets it to ADMIN_PASSWORD.) */
async function screenHash(): Promise<string[] | null> {
  const row = await prisma.appSetting.findUnique({ where: { key: 'admin.passwordHash' } });
  const parts = row?.value.split(':') ?? [];
  return parts.length === 3 && parts[0] === envPrint() ? parts : null;
}
/** The current password's fingerprint — part of the cookie signing key, so a password change revokes every login. */
async function passwordStamp(): Promise<string | null> {
  const h = await screenHash();
  if (h) return h.join(':');
  return envPrint() ? 'env:' + envPrint() : null;
}
export async function verifyAdminPassword(pw: unknown): Promise<boolean> {
  if (typeof pw !== 'string' || !pw || pw.length > 200) return false;
  const h = await screenHash();
  if (h) {
    const got = await scryptAsync(pw, Buffer.from(h[1], 'hex'), 32);
    const want = Buffer.from(h[2], 'hex');
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  }
  const env = process.env.ADMIN_PASSWORD;
  if (!env || !env.trim()) return false; // no password set → nobody gets in
  return crypto.timingSafeEqual(sha(pw), sha(env));
}
const sign = (payload: string, stamp: string) =>
  crypto.createHmac('sha256', `${appSecret()}|${stamp}`).update(payload).digest('base64url');

function bump(key: string, limit: number): boolean {
  const now = Date.now();
  const f = fails.get(key);
  if (f && f.until > now) return false; // locked
  const n = (f && f.until === 0 ? f.n : 0) + 1;
  fails.set(key, n >= limit ? { n: 0, until: now + WINDOW } : { n, until: 0 });
  return true;
}
/** Login — 'ok' | 'wrong' | 'locked'. `ip` = the client address (see the wiring note). */
export async function adminLogin(pw: unknown, ip = 'unknown'): Promise<'ok' | 'wrong' | 'locked'> {
  if (fails.size > 5000) fails.clear(); // memory cap
  const key = 'ip:' + String(ip).slice(0, 64);
  const g = fails.get('global');
  if ((fails.get(key)?.until ?? 0) > Date.now() || (g?.until ?? 0) > Date.now()) return 'locked';
  // count first, then check — a burst of parallel guesses is counted before any of them finishes
  bump(key, 5);
  bump('global', 200);
  if (!(await verifyAdminPassword(pw))) return 'wrong';
  fails.delete(key);
  const gg = fails.get('global');
  if (gg && gg.until === 0 && gg.n > 0) gg.n--; // a successful login does not count toward the global pause
  const stamp = await passwordStamp();
  if (!stamp) return 'wrong';
  const payload = `admin.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload, stamp)}`, {
    httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: MAX_AGE,
  });
  return 'ok';
}
export async function adminLogout(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
/** Guard for /api/admin/* routes — and anywhere else that changes or reveals owner data. */
export async function isAdmin(): Promise<boolean> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const i = v.lastIndexOf('.');
  if (i < 0) return false;
  const payload = v.slice(0, i);
  const [tag, exp] = payload.split('.');
  if (tag !== 'admin' || !/^\d+$/.test(exp ?? '') || Number(exp) * 1000 < Date.now()) return false;
  const stamp = await passwordStamp();
  if (!stamp) return false;
  const want = Buffer.from(sign(payload, stamp));
  const got = Buffer.from(v.slice(i + 1));
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
/** Guard for admin PAGES — call as the first line of EVERY page under /admin (layouts alone are not enough). */
export async function requireAdminPage(): Promise<void> {
  if (!(await isAdmin())) redirect('/admin/login');
}
/** Changing requests (POST/PUT/PATCH/DELETE) must come from this same site — blocks another *.serion.dev page posting here. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}
/** Password change — 'ok' | 'wrong' (current is wrong) | 'weak' (8~100 chars). Logs everyone out (new stamp). */
export async function changeAdminPassword(current: unknown, next: unknown): Promise<'ok' | 'wrong' | 'weak'> {
  if (!(await verifyAdminPassword(current))) return 'wrong';
  if (typeof next !== 'string' || next.length < 8 || next.length > 100) return 'weak';
  if (!envPrint()) return 'wrong';
  const salt = crypto.randomBytes(16);
  const value = `${envPrint()}:${salt.toString('hex')}:${(await scryptAsync(next, salt, 32)).toString('hex')}`;
  await prisma.appSetting.upsert({ where: { key: 'admin.passwordHash' }, update: { value }, create: { key: 'admin.passwordHash', value } });
  return 'ok';
}
