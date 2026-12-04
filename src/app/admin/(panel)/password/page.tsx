import { requireAdminPage } from '@/lib/admin-auth';
import PasswordForm from '@/components/admin/PasswordForm';

export const dynamic = 'force-dynamic';

export default async function AdminPassword() {
  await requireAdminPage();
  return (
    <div
      className="space-y-5">
      <h1
        className="text-xl font-semibold">비밀번호 변경</h1>
      <PasswordForm />
    </div>
  );
}
