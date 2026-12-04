import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';

export { won, STATUS_LABEL, STATUSES, KIND_LABEL } from '@/lib/format';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function orderNo(): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const bytes = crypto.randomBytes(6);
  let s = '';
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return `NB-${ymd}-${s}`;
}

/** Give the stock of an order back once (cancel / expired). Safe to call twice. */
export async function releaseOrderStock(orderId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({ where: { id: orderId, stockReleased: false }, data: { stockReleased: true } });
    if (claimed.count !== 1) return false;
    const items = await tx.orderItem.findMany({ where: { orderId }, orderBy: { id: 'asc' } });
    for (const it of items) {
      await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } });
      if (it.optionId) await tx.productOption.updateMany({ where: { id: it.optionId }, data: { stock: { increment: it.quantity } } });
    }
    return true;
  });
}

const HOLD_MS = 2 * 3600_000;
/** Unpaid orders lapse after 2 hours so stock does not stay locked. */
export async function expireStalePending(): Promise<void> {
  try {
    const stale = await prisma.order.findMany({
      where: { status: 'pending', createdAt: { lt: new Date(Date.now() - HOLD_MS) } },
      select: { id: true },
      take: 50,
    });
    for (const o of stale) {
      const c = await prisma.order.updateMany({ where: { id: o.id, status: 'pending' }, data: { status: 'cancelled' } });
      if (c.count === 1) await releaseOrderStock(o.id);
    }
  } catch (e) {
    console.error('expire pending failed', e instanceof Error ? e.message : e);
  }
}

/** Mark an order paid only after our own PaymentOrder row says PAID for exactly this order. */
export async function syncPaid(orderId: string): Promise<void> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { id: true, status: true, total: true } });
  if (!order || order.status !== 'pending') return;
  const pay = await prisma.paymentOrder.findFirst({ where: { ref: orderId, status: 'PAID', amount: order.total } });
  if (!pay) return;
  await prisma.order.updateMany({ where: { id: orderId, status: 'pending' }, data: { status: 'paid', paidAt: pay.paidAt ?? new Date() } });
}

export const unitPrice = (base: number, extra: number) => base + extra;

export function strip(s: unknown, max: number): string {
  if (typeof s !== 'string') return '';
  // Control characters and anything that looks like an HTML tag never get stored (a script cannot be saved).
  return s
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/<[^>]*>?/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, max);
}
