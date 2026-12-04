import { requireAdminPage } from '@/lib/admin-auth';
import AiSettings from '@/components/admin/AiSettings';

export const dynamic = 'force-dynamic';

export default async function AdminAi() {
  await requireAdminPage();
  return (
    <div className="space-y-5">
      <h1
        className="text-xl font-semibold">AI 설정</h1>
      <p
        className="text-sm text-gray-600 max-w-2xl">AI 향 추천(/ai-recommend)을 켜려면 OpenAI·Claude·Gemini 키를 넣고 «연결 테스트»를 눌러 주세요. `.env`의 GEMINI_API_KEY 등도 폴백으로 인식해요. 키가 없으면 쇼핑몰은 «AI 기능 준비 중»으로 보여요.</p>
      <AiSettings />
    </div>
  );
}
