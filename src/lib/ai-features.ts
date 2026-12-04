// constants only (no imports): safe in server AND client files
export type Provider = 'openai' | 'anthropic';
export const DEFAULT_MODEL: Record<Provider, string> = {
  openai: 'gpt-6-luna',
  anthropic: 'claude-haiku-5-5',
};
export const MODEL_CHOICES: Record<Provider, { id: string; label: string }[]> = {
  openai: [
    { id: 'gpt-6-luna', label: 'GPT-6 Luna — 빠르고 저렴 (기본)' },
    { id: 'gpt-6.1-sol', label: 'GPT-6.1 Sol — 더 정확, 더 비쌈' },
  ],
  anthropic: [
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 — 빠르고 저렴 (기본)' },
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 — 더 정확, 더 비쌈' },
  ],
};
export const modelFits = (provider: Provider, id: string) => (provider === 'anthropic') === /^claude/i.test(id.trim());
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
    name: '향 조합 추천',
    help: '손님이 취향 설문을 보내면 어울리는 상품과 이유를 골라 줘요 (/ai-recommend)',
    defaultSystem:
      '당신은 차량용 네뷸라이저 디퓨저 브랜드 «네블»의 향 큐레이터입니다. 손님이 쓰는 장면·좋아하는 향 계열·원하는 세기를 듣고, 주어진 상품 목록 안에서만 가장 어울리는 상품 하나를 고릅니다. 말투는 따뜻하고 간결하게, 한국어로 답하세요. 목록에 없는 상품이나 효능을 지어내지 마세요.',
    ownerEditable: true,
    defaultInput: 8000,
  },
} satisfies Record<string, AiFeature>;
export type FeatureKey = keyof typeof AI_FEATURES;
export const isFeature = (k: unknown): k is FeatureKey => typeof k === 'string' && Object.hasOwn(AI_FEATURES, k);
