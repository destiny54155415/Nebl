// plain constants and helpers — no imports, safe in server AND 'use client' files
export const won = (n: number) => '₩' + n.toLocaleString('ko-KR');

export const STATUS_LABEL: Record<string, string> = {
  pending: '결제 대기',
  paid: '결제 완료',
  shipping: '배송 중',
  delivered: '배송 완료',
  cancelled: '취소됨',
};
export const STATUSES = ['pending', 'paid', 'shipping', 'delivered', 'cancelled'] as const;

export const KIND_LABEL: Record<string, string> = { device: '본체', refill: '리필 오일', set: '세트' };

// One wording for the shipping promise, used by the home FAQ, product page, cart, buy box and checkout
export const SHIP_TEXT = '결제 후 영업일 2~3일 내 출고';
export const SHIP_LINE = `배송비 무료 · ${SHIP_TEXT}`;
