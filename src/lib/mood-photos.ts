// Default mood photos — plain constants (no imports): safe in server and client files.
// Used only where the owner has not uploaded their own photo (an uploaded photo always wins).
const u = (id: string, w: number) => `https://images.unsplash.com/${id}?w=${w}&q=80&auto=format&fit=crop`;

export const MOOD_HOME = {
  hero: [
    u('photo-1779285516366-7277d9830566', 1800),
    u('photo-1693578538512-fc66f318c833', 1800),
    u('photo-1773924093206-9a433a14bb44', 1800),
  ],
  band: u('photo-1630835425197-50feeba99ecd', 1800),
  story: u('photo-1599847987657-881f11b92a75', 1000),
  menu: u('photo-1763908161587-0d36d7169162', 900),
};

const BY_NAME: [string, string][] = [
  ['세트', 'photo-1615108395437-df128ad79e80'],
  ['매트 블랙', 'photo-1760920250029-36af9369a0bb'],
  ['에어', 'photo-1750433101188-8284e112d250'],
  ['우디', 'photo-1671493234071-93f7b9a1f937'],
  ['시트러스', 'photo-1671492245104-bc7bb48ee567'],
  ['머스크', 'photo-1594125311687-3b1b3eafa9f4'],
  ['허브', 'photo-1631730486572-226d1f595b68'],
];
const BY_KIND: Record<string, string[]> = {
  device: ['photo-1750433101188-8284e112d250', 'photo-1760920250029-36af9369a0bb'],
  set: ['photo-1615108395437-df128ad79e80'],
  refill: ['photo-1671493234071-93f7b9a1f937', 'photo-1671492245104-bc7bb48ee567', 'photo-1638295916768-459f6cf440bc'],
};

/** A mood photo for a product that has no photo of its own (stable per product name). */
export function moodProductPhoto(kind: string, name: string): string {
  const hit = BY_NAME.find(([k]) => name.includes(k));
  if (hit) return u(hit[1], 900);
  const list = BY_KIND[kind] ?? BY_KIND.refill;
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return u(list[h % list.length], 900);
}
