import { prisma } from '@/lib/prisma';

export type CartLine = {
  id: string;
  productId: string;
  name: string;
  imageUrl: string;
  kind: string;
  optionId: string | null;
  optionLabel: string;
  unit: number;
  quantity: number;
  stock: number; // how many can be bought right now
  ok: boolean; // published and in stock for this quantity
};

/** A visitor's browser-kept cart, priced and checked against the shop's own data (nothing is stored). */
export async function priceGuestItems(items: { productId: string; optionId: string | null; quantity: number }[]): Promise<CartLine[]> {
  const ids = Array.from(new Set(items.map((i) => i.productId)));
  const products = await prisma.product.findMany({ where: { id: { in: ids }, isPublished: true }, include: { options: true } });
  return items.flatMap((it) => {
    const p = products.find((x) => x.id === it.productId);
    if (!p) return [];
    const opt = it.optionId ? p.options.find((o) => o.id === it.optionId) : undefined;
    const stock = opt ? Math.min(opt.stock, p.stock) : p.stock;
    return [{
      id: `${it.productId}:${it.optionId ?? ''}`,
      productId: p.id,
      name: p.name,
      imageUrl: p.imageUrl,
      kind: p.kind,
      optionId: it.optionId,
      optionLabel: opt?.label ?? '',
      unit: p.price + (opt?.additionalPrice ?? 0),
      quantity: it.quantity,
      stock,
      ok: (p.options.length === 0 || !!opt) && (!it.optionId || !!opt) && stock >= it.quantity && it.quantity > 0,
    }];
  });
}

/** The member's cart with prices computed from the shop's own data (never from the browser). */
export async function loadCart(userId: string): Promise<CartLine[]> {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    include: { product: { include: { options: true } } },
  });
  return rows.map((r) => {
    const opt = r.optionId ? r.product.options.find((o) => o.id === r.optionId) : undefined;
    const stock = opt ? Math.min(opt.stock, r.product.stock) : r.product.stock;
    return {
      id: r.id,
      productId: r.productId,
      name: r.product.name,
      imageUrl: r.product.imageUrl,
      kind: r.product.kind,
      optionId: r.optionId,
      optionLabel: opt?.label ?? '',
      unit: r.product.price + (opt?.additionalPrice ?? 0),
      quantity: r.quantity,
      stock,
      ok: r.product.isPublished && (!r.optionId || !!opt) && stock >= r.quantity && r.quantity > 0,
    };
  });
}
