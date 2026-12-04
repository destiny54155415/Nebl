// constants only (no imports): safe in server AND client files
export type Provider = 'openai' | 'anthropic' | 'gemini';
export const DEFAULT_MODEL: Record<Provider, string> = {
  openai: 'gpt-6-luna',
  anthropic: 'claude-haiku-5-5',
  // Google AI Studio: gemini-2.5-flash is 404 for many new keys; 3.5 Flash works.
  gemini: 'gemini-3.5-flash',
};
/** Gemini ids that return HTTP 404 for typical new AI Studio keys — remapped to DEFAULT_MODEL.gemini. */
export const RETIRED_GEMINI_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-pro',
  'gemini-1.5-pro-latest',
]);
export const MODEL_CHOICES: Record<Provider, { id: string; label: string }[]> = {
  openai: [
    { id: 'gpt-6-luna', label: 'GPT-6 Luna — 빠르고 저렴 (기본)' },
    { id: 'gpt-6.1-sol', label: 'GPT-6.1 Sol — 더 정확, 더 비쌈' },
  ],
  anthropic: [
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 — 빠르고 저렴 (기본)' },
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 — 더 정확, 더 비쌈' },
  ],
  gemini: [
    { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash — 빠르고 안정 (기본)' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite — 더 빠르고 저렴' },
    { id: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest — 최신 라이트' },
  ],
};
export const modelFits = (provider: Provider, id: string) => {
  const m = id.trim();
  if (provider === 'anthropic') return /^claude/i.test(m);
  if (provider === 'gemini') return /^gemini/i.test(m);
  return !/^claude/i.test(m) && !/^gemini/i.test(m);
};
export const INPUT_CHOICES = [
  { chars: 8000, label: '기본 (약 8천 자) — 짧은 질문·대화' },
  { chars: 30000, label: '넉넉하게 (약 3만 자) — 긴 글·자료 몇 개' },
  { chars: 100000, label: '최대 (약 10만 자) — 긴 자료, 답변당 비용이 크고 계정 한도에 걸릴 수 있어요' },
] as const;
export const MAX_SYSTEM_CHARS = 4000;
export const HISTORY_KEEP = 5;

export type AiFeature = {
  name: string;
  help: string;
  defaultSystem: string;
  ownerEditable: boolean;
  defaultInput: number;
  legacy?: true;
};

export const AI_FEATURES = {
  recommend: {
    name: 'AI 향 추천',
    help: '손님이 장면·향 계열·세기를 고르면 네블 상품 SKU 중 어울리는 향을 골라 줘요 (/ai-recommend)',
    defaultSystem:
      '당신은 차량용 네뷸라이저 디퓨저 브랜드 «네블(NEBL)»의 향 큐레이터입니다. ' +
      '손님의 쓰는 장면·좋아하는 향 계열·원하는 세기를 듣고, 주어진 상품 목록(id) 안에서만 가장 어울리는 상품을 고릅니다. ' +
      '우선순위: 1) 손님 선호 향 계열과 scentFamily가 맞는 리필·세트 2) 장면(출퇴근=상쾌·시트러스/허브, 장거리=차분·우디/머스크, 함께=부담 적은 은은한 향, 휴식=편안한 우디·플로럴·스위트) 3) 세기(은은하게→라이트 계열·세트보다 단일 리필, 진하게→존재감 있는 우디·머스크·세트). ' +
      '본체(device)만 단독 추천하지 마세요. 향이 없는 본체보다 리필·세트를 고르세요. ' +
      '말투는 따뜻하고 간결한 한국어. 목록에 없는 id·의학적 효능·과장 광고는 금지. 반드시 JSON만 출력하세요.',
    ownerEditable: true,
    defaultInput: 8000,
  },
} satisfies Record<string, AiFeature>;
export type FeatureKey = keyof typeof AI_FEATURES;
export const isFeature = (k: unknown): k is FeatureKey => typeof k === 'string' && Object.hasOwn(AI_FEATURES, k);
