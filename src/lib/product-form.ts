// plain types and defaults for the admin product form — no 'use client', so server pages may import it
export type ProductOptInput = { label: string; additionalPrice: string; stock: string };
export type ProductFormValue = {
  id?: string; name: string; tagline: string; description: string; scentFamily: string; kind: string; volume: string;
  price: string; stock: string; imageUrl: string; ingredients: string; usage: string; caution: string;
  isPublished: boolean; isFeatured: boolean; sortOrder: string; options: ProductOptInput[];
};

export const EMPTY_PRODUCT: ProductFormValue = {
  name: '', tagline: '', description: '', scentFamily: '', kind: 'refill', volume: '', price: '', stock: '0', imageUrl: '',
  ingredients: '', usage: '', caution: '', isPublished: true, isFeatured: false, sortOrder: '10', options: [],
};
