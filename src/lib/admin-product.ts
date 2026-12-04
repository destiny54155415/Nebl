import { strip } from '@/lib/shop';

const KINDS = ['device', 'refill', 'set'];

function int(v: unknown, min: number, max: number): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** Validates an admin product form. Returns the product columns and the option rows, or an error message. */
export function cleanProduct(b: unknown):
  | { error: string }
  | {
      data: { name: string; tagline: string; description: string; scentFamily: string; kind: string; volume: string; price: number; stock: number; imageUrl: string; ingredients: string; usage: string; caution: string; isPublished: boolean; isFeatured: boolean; sortOrder: number };
      options: { label: string; additionalPrice: number; stock: number }[];
    } {
  const o = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>;
  const name = strip(o.name, 80);
  if (!name) return { error: '상품 이름을 입력해 주세요.' };
  const price = int(o.price, 100, 10_000_000);
  if (price === null) return { error: '가격은 100원 이상 숫자로 입력해 주세요.' };
  const stock = int(o.stock, 0, 100000);
  if (stock === null) return { error: '재고는 0 이상 숫자로 입력해 주세요.' };
  const sortOrder = int(o.sortOrder ?? 0, -1000, 100000) ?? 0;
  const kind = typeof o.kind === 'string' && KINDS.includes(o.kind) ? o.kind : 'refill';
  const imageUrl = typeof o.imageUrl === 'string' ? o.imageUrl.trim().slice(0, 500) : '';
  if (imageUrl && !/^https:\/\//.test(imageUrl)) return { error: '사진 주소는 https:// 로 시작해야 해요.' };
  const options: { label: string; additionalPrice: number; stock: number }[] = [];
  for (const raw of Array.isArray(o.options) ? o.options.slice(0, 10) : []) {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const label = strip(r.label, 40);
    if (!label) continue;
    const add = int(r.additionalPrice ?? 0, 0, 10_000_000);
    const st = int(r.stock ?? 0, 0, 100000);
    if (add === null || st === null) return { error: '옵션의 추가금액·재고는 0 이상 숫자로 입력해 주세요.' };
    options.push({ label, additionalPrice: add, stock: st });
  }
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, max) : '');
  return {
    data: {
      name, tagline: strip(o.tagline, 120), description: text(o.description, 3000), scentFamily: strip(o.scentFamily, 20), kind,
      volume: strip(o.volume, 30), price, stock, imageUrl, ingredients: text(o.ingredients, 2000), usage: text(o.usage, 2000),
      caution: text(o.caution, 2000), isPublished: o.isPublished !== false, isFeatured: o.isFeatured === true, sortOrder,
    },
    options,
  };
}
