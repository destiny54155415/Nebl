import { prisma } from '@/lib/prisma';

/**
 * Count a hit for `bucket` and tell whether it is still within `max` hits per `windowMs`.
 * Used on public endpoints (sign-up, login, AI, payment) so one address cannot flood them.
 */
export async function allow(bucket: string, max: number, windowMs: number): Promise<boolean> {
  try {
    const since = new Date(Date.now() - windowMs);
    const n = await prisma.rateHit.count({ where: { bucket, createdAt: { gte: since } } });
    if (n >= max) return false;
    await prisma.rateHit.create({ data: { bucket } });
    // tidy old rows now and then
    if (Math.random() < 0.02) {
      await prisma.rateHit.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 3600_000) } } });
    }
    return true;
  } catch {
    return true; // a limiter hiccup must not take the shop down
  }
}
