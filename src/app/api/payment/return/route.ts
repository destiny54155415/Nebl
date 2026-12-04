// FOUNDRY PAYMENT KIT: src/app/api/payment/return/route.ts  (copy as-is)
import { NextResponse, type NextRequest } from 'next/server';
import { approveCheckout } from '@/lib/payment';

const originOf = (req: NextRequest) => {
  const host = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').split(',')[0].trim();
  const proto = (req.headers.get('x-forwarded-proto') ?? 'https').split(',')[0].trim();
  return host ? `${proto === 'http' ? 'http' : 'https'}://${host}` : req.nextUrl.origin;
};

// KPN posts the result here as a form. Only the order number leaves this route.
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const field = (k: string) => { const v = form?.get(k); return typeof v === 'string' ? v.slice(0, 2048) : ''; };
  const mxIssueNo = field('mxIssueNo');
  const status = await approveCheckout({ code: field('code'), mxIssueNo, fdTid: field('fdTid'), approvalUrl: field('approvalUrl') }).catch(() => 'pending' as const);
  return NextResponse.redirect(new URL(`/payment/result?status=${status}&order=${encodeURIComponent(mxIssueNo)}`, originOf(req)), 303);
}

export async function GET(req: NextRequest) {
  return NextResponse.redirect(new URL('/', originOf(req)), 303);
}
