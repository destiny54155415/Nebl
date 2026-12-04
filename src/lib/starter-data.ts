import { prisma } from '@/lib/prisma';

const INGREDIENTS = '프래그런스 오일(천연·합성 혼합) 100%. 물·알코올을 쓰지 않는 오일 타입입니다. 전성분은 제품 포장지를 기준으로 합니다.';
const REFILL_USAGE = '1) 본체 하단 캡을 돌려 열어요. 2) 리필 오일 병을 끝까지 끼운 뒤 캡을 닫아요. 3) 버튼을 한 번 눌러 켜고, 세기는 3단계로 바꿀 수 있어요.';
const DEVICE_USAGE = '설치: 컵홀더에 올려 두는 것이 기본이고, 송풍구 근처에도 둘 수 있어요.\n전원: USB-C 케이블로 차량 충전 포트에 연결해요.\n세기: 버튼을 누를 때마다 약하게 → 보통 → 강하게, 3단계로 바뀌고 길게 누르면 꺼져요.\n구성: 본체, 케이블';
const SET_USAGE = '설치: 컵홀더에 올려 두는 것이 기본이고, 송풍구 근처에도 둘 수 있어요.\n전원: USB-C 케이블로 차량 충전 포트에 연결해요.\n세기: 버튼을 누를 때마다 약하게 → 보통 → 강하게, 3단계로 바뀌고 길게 누르면 꺼져요.\n구성: 화이트 본체 1, 케이블, 리필 오일 3종(우디·시트러스·머스크, 각 10ml)';
const CAUTION = '운전 중에는 조작하지 마세요. 오일이 가죽·플라스틱·대시보드에 직접 닿지 않게 해 주세요. 어린이와 반려동물의 손이 닿지 않는 곳에 두고, 향에 민감하다면 환기하며 사용하세요.';

const DEVICE_CAUTION = '운전 중에는 조작하지 마세요. 리필 오일을 넣어 사용할 때 오일이 가죽·플라스틱·대시보드에 직접 닿지 않게 해 주세요. 어린이와 반려동물의 손이 닿지 않는 곳에 두고, 향에 민감하다면 환기하며 사용하세요.';

type Seed = {
  name: string; tagline: string; description: string; scentFamily: string; kind: string; volume: string;
  price: number; stock: number; imageUrl: string; usage: string; featured: boolean; sortOrder: number;
  options: { label: string; additionalPrice: number; stock: number }[];
};

const SEEDS: Seed[] = [
  {
    name: '네블 에어 · 화이트', tagline: '물 없이, 열 없이 퍼지는 한 방울',
    description: '손가락 한 마디 크기의 차량용 네뷸라이저 디퓨저예요. 오일을 미세한 입자로 날려 차 안을 가볍게 채워요. 컵홀더에 두는 것이 기본이고, 송풍구 근처에도 둘 수 있어요.',
    scentFamily: '전 계열', kind: 'device', volume: '본체 1개', price: 49000, stock: 40, imageUrl: '', usage: DEVICE_USAGE, featured: true, sortOrder: 1,
    options: [{ label: '본체만', additionalPrice: 0, stock: 40 }],
  },
  {
    name: '네블 에어 · 매트 블랙', tagline: '어두운 실내에도 조용히 어울리는 블랙',
    description: '무광 블랙 마감의 네블 에어예요. 반사가 적어 운전 시야를 방해하지 않아요. 컵홀더에 두는 것이 기본이고, 송풍구 근처에도 둘 수 있어요.',
    scentFamily: '전 계열', kind: 'device', volume: '본체 1개', price: 52000, stock: 30, imageUrl: '', usage: DEVICE_USAGE, featured: false, sortOrder: 2,
    options: [{ label: '본체만', additionalPrice: 0, stock: 30 }],
  },
  {
    name: '리필 오일 · 우디 시더', tagline: '비 온 뒤 숲길을 달리는 기분',
    description: '시더우드와 따뜻한 나무 향이 중심인 리필 오일이에요. 묵직하지만 답답하지 않아 장거리 운전에 잘 어울려요.',
    scentFamily: '우디', kind: 'refill', volume: '10ml', price: 14000, stock: 80, imageUrl: '', usage: REFILL_USAGE, featured: true, sortOrder: 3,
    options: [{ label: '10ml', additionalPrice: 0, stock: 80 }, { label: '30ml', additionalPrice: 18000, stock: 40 }],
  },
  {
    name: '리필 오일 · 시트러스 로드', tagline: '출근길을 깨우는 상큼한 첫 모금',
    description: '자몽과 레몬 껍질의 산뜻한 향이에요. 졸음이 몰려오는 오후 운전에 환기하듯 기분을 바꿔 줘요.',
    scentFamily: '시트러스', kind: 'refill', volume: '10ml', price: 14000, stock: 80, imageUrl: '', usage: REFILL_USAGE, featured: false, sortOrder: 4,
    options: [{ label: '10ml', additionalPrice: 0, stock: 80 }, { label: '30ml', additionalPrice: 18000, stock: 40 }],
  },
  {
    name: '리필 오일 · 화이트 머스크', tagline: '갓 세탁한 셔츠 같은 포근함',
    description: '비누처럼 깨끗한 머스크에 은은한 파우더리가 섞인 향이에요. 가족과 함께 타는 차에도 부담이 없어요.',
    scentFamily: '머스크', kind: 'refill', volume: '10ml', price: 15000, stock: 70, imageUrl: '', usage: REFILL_USAGE, featured: false, sortOrder: 5,
    options: [{ label: '10ml', additionalPrice: 0, stock: 70 }, { label: '30ml', additionalPrice: 19000, stock: 35 }],
  },
  {
    name: '리필 오일 · 포레스트 허브', tagline: '창문을 연 듯 맑은 초록',
    description: '로즈마리와 유칼립투스, 이끼 향이 어우러진 허브 계열이에요. 머리가 맑아지는 느낌을 좋아하는 분께 추천해요.',
    scentFamily: '허브', kind: 'refill', volume: '10ml', price: 14000, stock: 60, imageUrl: '', usage: REFILL_USAGE, featured: false, sortOrder: 6,
    options: [{ label: '10ml', additionalPrice: 0, stock: 60 }, { label: '30ml', additionalPrice: 18000, stock: 30 }],
  },
  {
    name: '시즌 세트 · 본체 + 향 3종', tagline: '처음 시작하는 분을 위한 한 상자',
    description: '화이트 본체 1 + 리필 3(우디·시트러스·머스크)을 담은 시작 세트예요. 블랙 본체는 포함되어 있지 않아요. 세트 79,000원은 따로 사는 것보다 13,000원 저렴해요.',
    scentFamily: '믹스', kind: 'set', volume: '화이트 본체 1 + 리필 3', price: 79000, stock: 25, imageUrl: '', usage: SET_USAGE, featured: true, sortOrder: 0,
    options: [{ label: '기본 구성', additionalPrice: 0, stock: 25 }],
  },
];

/** Seeds the shop once (decided by the StarterSeed row, never by «the list is empty»). Never breaks the page. */
export async function ensureStarterData(): Promise<void> {
  try {
    const done = await prisma.starterSeed.findUnique({ where: { key: 'v1' } });
    if (done) {
      // Once: the sample products' stock concept photos are cleared (owner adds real product photos in the admin).
      const cleaned = await prisma.starterSeed.findUnique({ where: { key: 'v2' } });
      if (!cleaned) {
        await prisma.$transaction(async (tx) => {
          await tx.starterSeed.create({ data: { key: 'v2' } });
          await tx.product.updateMany({ where: { isSample: true, imageUrl: { startsWith: 'https://images.unsplash.com/' } }, data: { imageUrl: '' } });
        });
      }
      // Once: sample reviews are removed — only real reviews from delivered orders are shown (owner request).
      const noSampleReviews = await prisma.starterSeed.findUnique({ where: { key: 'v3' } });
      if (!noSampleReviews) {
        await prisma.$transaction(async (tx) => {
          await tx.starterSeed.create({ data: { key: 'v3' } });
          await tx.review.deleteMany({ where: { isSample: true } });
        });
      }
      // Once: the «샘플» marks are removed from every product, and the device / set copy is rewritten (owner request).
      const finalCopy = await prisma.starterSeed.findUnique({ where: { key: 'v4' } });
      if (!finalCopy) {
        await prisma.$transaction(async (tx) => {
          await tx.starterSeed.create({ data: { key: 'v4' } });
          for (const s of SEEDS) {
            if (s.kind === 'refill') continue;
            await tx.product.updateMany({
              where: { name: s.name },
              data: { description: s.description, usage: s.usage, volume: s.volume, ingredients: '' },
            });
          }
          await tx.productOption.deleteMany({ where: { label: '본체 + 우디 시더 10ml', product: { name: '네블 에어 · 화이트' } } });
          await tx.product.updateMany({ where: { isSample: true }, data: { isSample: false } });
        });
      }
      // Once: device / set caution says «리필 사용 시 오일이» — only rows still holding the original text (owner edits are kept).
      const cautionFix = await prisma.starterSeed.findUnique({ where: { key: 'v5' } });
      if (!cautionFix) {
        await prisma.$transaction(async (tx) => {
          await tx.starterSeed.create({ data: { key: 'v5' } });
          await tx.product.updateMany({ where: { kind: { in: ['device', 'set'] }, caution: CAUTION }, data: { caution: DEVICE_CAUTION } });
        });
      }
      return;
    }
    await prisma.$transaction(
      async (tx) => {
        await tx.starterSeed.create({ data: { key: 'v1' } });
        await tx.starterSeed.create({ data: { key: 'v2' } });
        await tx.starterSeed.create({ data: { key: 'v3' } });
        await tx.starterSeed.create({ data: { key: 'v4' } });
        await tx.starterSeed.create({ data: { key: 'v5' } });
        const ids: string[] = [];
        for (const s of SEEDS) {
          const p = await tx.product.create({
            data: {
              name: s.name, tagline: s.tagline, description: s.description, scentFamily: s.scentFamily, kind: s.kind,
              volume: s.volume, price: s.price, stock: s.stock, imageUrl: s.imageUrl, ingredients: s.kind === 'refill' ? INGREDIENTS : '',
              usage: s.usage, caution: s.kind === 'refill' ? CAUTION : DEVICE_CAUTION, isFeatured: s.featured, isSample: false, sortOrder: s.sortOrder,
              options: { create: s.options },
            },
          });
          ids.push(p.id);
        }
        void ids;
      },
      { timeout: 15_000 },
    );
  } catch (e) {
    console.error('starter data skipped', e instanceof Error ? e.message : e);
  }
}
