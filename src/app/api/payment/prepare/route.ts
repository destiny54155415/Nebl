import { createCheckout } from '@/lib/payment';
import { prisma } from '@/lib/prisma';
import { clientIp, getSessionUser, sameSite } from '@/lib/auth';
import { allow } from '@/lib/ratelimit';

export async function POST(req: Request) {
  if (!sameSite(req)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'login' }, { status: 401 });
  if (!(await allow(`pay:${clientIp(req)}`, 20, 10 * 60_000))) return Response.json({ error: 'busy' }, { status: 429 });
  const { orderId } = (await req.json().catch(() => ({}))) as { orderId?: unknown };
  if (typeof orderId !== 'string') return Response.json({ error: 'bad-request' }, { status: 400 });
  // the order must be this member's own and still unpaid — the amount comes from our database
  const order = await prisma.order.findFirst({ where: { id: orderId, userId: user.id, status: 'pending' } });
  if (!order) return Response.json({ error: 'not-found' }, { status: 404 });
  try {
    const checkout = await createCheckout({ amount: order.total, orderName: order.title, ref: order.id });
    return checkout ? Response.json(checkout) : Response.json({ status: 'not-configured' }, { status: 503 });
  } catch (e) {
    console.error('prepare failed', e instanceof Error ? e.message : e);
    return Response.json({ error: 'failed' }, { status: 500 });
  }
}
