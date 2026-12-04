import { AdminPage } from '@/features/admin/AdminPage';
import { ButtonLink } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';

export default function AdminNotFoundPage() {
  return (
    <AdminPage title="Page not found">
      <EmptyState title="There is no admin screen at this address" action={<ButtonLink to="/admin/dashboard" size="sm">Go to the dashboard</ButtonLink>} />
    </AdminPage>
  );
}
