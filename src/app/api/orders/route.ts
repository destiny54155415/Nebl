import { NextResponse } from 'next/server';
import { clientIp, getSessionUser, sameSite } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { allow } from '@/lib/ratelimit';
import { expireStalePending, orderNo, strip } from '@/lib/shop';

class Soldout extends Error {}
class Empty extends Error {}

export async function POST(req: Request) {
  try {
    if (!sameSite(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '로그인이 필요해요.' }, { status: 401 });
    if (!(await allow(`order:${user.id}`, 20, 3600_000)) || !(await allow(`order-ip:${clientIp(req)}`, 40, 3600_000))) {
      return NextResponse.json({ error: '주문 시도가 너무 많아요. 잠시 후 다시 시도해 주세요.' }, { status: 429 });
    }
    const body = await req.json().catch(() => null);
    const shipName = strip(body?.name, 40);
    const shipPhone = strip(body?.phone, 20);
    // 가입 때 적은 주소를 그대로 쓴다. 주소가 없는 옛 회원만 이번에 받은 주소를 쓰고 회원 정보에 저장한다.
    const shipAddress = user.address?.trim() || strip(body?.address, 200);
    const shipMemo = strip(body?.memo, 100);
    const giftMessage = strip(body?.gift, 120);
    if (!shipName || !/^[0-9+\- ]{8,20}$/.test(shipPhone) || shipAddress.length < 5) {
      return NextResponse.json({ error: '받는 분, 연락처, 주소를 확인해 주세요.' }, { status: 400 });
    }

    await expireStalePending();

    const order = await prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${'order:' + user.id}))`;
        const pending = await tx.order.count({ where: { userId: user.id, status: 'pending' } });
        if (pending >= 3) throw new Error('PENDING_LIMIT');
        const rows = await tx.cartItem.findMany({
          where: { userId: user.id },
          include: { product: { include: { options: true } } },
          orderBy: [{ productId: 'asc' }, { optionId: 'asc' }],
        });
        if (rows.length === 0) throw new Empty();
        let total = 0;
        const items: { productId: string; optionId: string | null; name: string; optionLabel: string; imageUrl: string; unitPrice: number; quantity: number }[] = [];
        for (const r of rows) {
          const p = r.product;
          const opt = r.optionId ? p.options.find((o) => o.id === r.optionId) : undefined;
          if (!p.isPublished || (r.optionId && !opt)) throw new Soldout(p.name);
          // conditional atomic updates — a 0-row result means someone else bought the last ones
          const a = await tx.product.updateMany({ where: { id: p.id, stock: { gte: r.quantity } }, data: { stock: { decrement: r.quantity } } });
          if (a.count !== 1) throw new Soldout(p.name);
          if (opt) {
            const b = await tx.productOption.updateMany({ where: { id: opt.id, stock: { gte: r.quantity } }, data: { stock: { decrement: r.quantity } } });
            if (b.count !== 1) throw new Soldout(p.name);
          }
          const unit = p.price + (opt?.additionalPrice ?? 0);
          total += unit * r.quantity;
          items.push({ productId: p.id, optionId: opt?.id ?? null, name: p.name, optionLabel: opt?.label ?? '', imageUrl: p.imageUrl, unitPrice: unit, quantity: r.quantity });
        }
        if (total < 100) throw new Empty();
        const first = items[0];
        const title = items.length > 1 ? `${first.name} 외 ${items.length - 1}건` : first.name;
        const created = await tx.order.create({
          data: { no: orderNo(), userId: user.id, title: title.slice(0, 80), total, shipName, shipPhone, shipAddress, shipMemo, giftMessage, items: { create: items } },
        });
        await tx.cartItem.deleteMany({ where: { userId: user.id } });
        if (!user.address?.trim()) await tx.user.update({ where: { id: user.id }, data: { address: shipAddress } });
        return created;
      },
      { timeout: 15_000 },
    );
    return NextResponse.json({ id: order.id, no: order.no });
  } catch (e) {
    if (e instanceof Soldout) return NextResponse.json({ error: `${e.message} 상품의 재고가 부족해요. 장바구니를 확인해 주세요.` }, { status: 409 });
    if (e instanceof Empty) return NextResponse.json({ error: '장바구니가 비어 있어요.' }, { status: 400 });
    if (e instanceof Error && e.message === 'PENDING_LIMIT') {
      return NextResponse.json({ error: '결제 대기 중인 주문이 있어요. 주문 내역에서 먼저 결제하거나 취소해 주세요.' }, { status: 409 });
    }
    console.error('order error', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: '주문을 만들지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
