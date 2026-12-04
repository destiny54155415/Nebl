// FOUNDRY PAYMENT KIT: src/lib/payment.ts  (copy as-is)
// KPN checkout. A published Foundry app always uses KPN's development system, so no real money moves. Server only.
import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';

const DEV = 'https://dev.firstpay.co.kr';
const LIVE = 'https://pay.firstpay.co.kr';
type Config = { endpoint: string; mxId: string; passKey: string; test: boolean };

function config(): Config | null {
  if (process.env.FOUNDRY_PLATFORM === '1') {
    const passKey = process.env.FOUNDRY_KPN_TEST_KEY;
    return passKey ? { endpoint: DEV, mxId: 'testcorp', passKey, test: true } : null;
  }
  // After the code is downloaded and hosted elsewhere: the owner's own KPN merchant values.
  const mxId = process.env.KPN_MX_ID;
  const passKey = process.env.KPN_PASS_KEY;
  const endpoint = (process.env.KPN_ENDPOINT || DEV).replace(/\/+$/, '');
  if (!mxId || !passKey || (endpoint !== DEV && endpoint !== LIVE)) return null;
  return { endpoint, mxId, passKey, test: endpoint === DEV };
}
const sha256 = (s: string) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

export const paymentReady = () => config() !== null;
/** Pass this to <TestCheckout test={…}>. Only a downloaded app with a live KPN endpoint is not a test. */
export const paymentIsTest = () => config()?.test !== false;

export type Checkout = { endpoint: string; env: 'develop' | 'product'; test: boolean; mxId: string; mxIssueNo: string; mxIssueDate: string; orderName: string; amount: number; callHash: string };

/** ⛔ `amount` comes from the app's own product or price data on the server — never from the browser. `ref` links the app's own order. */
export async function createCheckout(input: { amount: number; orderName: string; ref?: string }): Promise<Checkout | null> {
  const c = config();
  if (!c) return null;
  if (!Number.isSafeInteger(input.amount) || input.amount < 100 || input.amount > 100_000_000) throw new Error('bad amount');
  const orderName = input.orderName.trim().slice(0, 80);
  if (!orderName) throw new Error('bad order name');
  const mxIssueNo = `o${crypto.randomBytes(15).toString('hex')}`; // KPN allows 32 bytes at most; a longer one never opens the window.
  const mxIssueDate = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
  // One live order per app order: an older window for the same ref can no longer be approved.
  if (input.ref) await prisma.paymentOrder.updateMany({ where: { ref: input.ref, status: 'PENDING' }, data: { status: 'FAILED' } });
  await prisma.paymentOrder.create({ data: { mxIssueNo, mxIssueDate, amount: input.amount, orderName, ref: input.ref ?? null, test: c.test } });
  return {
    endpoint: c.endpoint,
    env: c.endpoint === LIVE ? 'product' : 'develop',
    test: c.test,
    mxId: c.mxId,
    mxIssueNo,
    mxIssueDate,
    orderName,
    amount: input.amount,
    callHash: sha256(`${c.mxId}${mxIssueNo}${input.amount}${c.passKey}`),
  };
}

export type ApproveResult = 'paid' | 'failed' | 'pending';

/** KPN returned to the browser, so every field here may be forged. The order on our side decides the amount. */
export async function approveCheckout(input: { code: string; mxIssueNo: string; fdTid: string; approvalUrl: string }): Promise<ApproveResult> {
  const c = config();
  const order = await prisma.paymentOrder.findUnique({ where: { mxIssueNo: input.mxIssueNo } });
  if (!c || !order) return 'failed';
  if (order.status === 'PAID') return 'paid';
  if (order.status !== 'PENDING') return order.status === 'APPROVING' ? 'pending' : 'failed';
  if (input.code !== '0000' || !input.fdTid) return 'failed'; // Anyone can post here, so this alone never changes the order.
  let url: URL;
  try { url = new URL(input.approvalUrl); } catch { return 'failed'; }
  if (url.protocol !== 'https:' || url.username || url.password || url.origin !== new URL(c.endpoint).origin) return 'failed';

  const claimed = await prisma.paymentOrder.updateMany({ where: { id: order.id, status: 'PENDING' }, data: { status: 'APPROVING', fdTid: input.fdTid.slice(0, 100), approvingAt: new Date() } });
  if (claimed.count !== 1) return 'pending';
  const release = async () => {
    await prisma.paymentOrder.updateMany({ where: { id: order.id, status: 'APPROVING' }, data: { status: 'PENDING', fdTid: null, approvingAt: null } });
    return 'failed' as const;
  };
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mxId: c.mxId, mxIssueNo: order.mxIssueNo, fdTid: input.fdTid, callHash: sha256(`${c.mxId}${order.mxIssueNo}${c.passKey}`) }),
      signal: AbortSignal.timeout(12_000),
      redirect: 'error',
    });
  } catch {
    console.error('payment approval unknown', order.mxIssueNo); // KPN may have approved. Check this order with KPN before charging again.
    return 'pending';
  }
  if (res.status >= 500) {
    console.error('payment approval unknown', order.mxIssueNo);
    return 'pending';
  }
  let reply: { replyCode?: unknown; amount?: unknown; tid?: unknown };
  try {
    const body = (await res.json()) as { data?: typeof reply } & typeof reply;
    reply = body.data && typeof body.data === 'object' ? body.data : body;
  } catch {
    return release(); // A forged address returned a page, not an approval. The real return can still finish this order.
  }
  if (String(reply.replyCode ?? '') !== '0000') return release(); // Refused, so no money moved. A forged return must not lock the order.
  const paid = Number(String(reply.amount ?? '').replace(/,/g, ''));
  if (!paid) console.warn('payment approval has no amount', order.mxIssueNo);
  if (paid && paid !== order.amount) {
    await prisma.paymentOrder.update({ where: { id: order.id }, data: { status: 'FAILED' } });
    return 'failed';
  }
  const tid = reply.tid != null ? String(reply.tid).slice(0, 100) : null;
  try {
    await prisma.paymentOrder.update({ where: { id: order.id }, data: { status: 'PAID', tid, paidAt: new Date() } });
  } catch {
    console.error('payment approved but not saved', order.mxIssueNo);
    return 'pending';
  }
  return 'paid';
}
