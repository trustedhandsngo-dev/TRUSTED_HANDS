import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { AdminPage, Panel } from '@/features/admin/AdminPage';
import { AutoForm } from '@/features/admin/form/AutoForm';
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm';
import { TwoFactorPanel } from '@/features/auth/TwoFactorPanel';
import { Sessions } from '@/features/auth/Sessions';
import { useAuth } from '@/hooks/useAuth';
import { request } from '@/services/api';
import { userUpdated } from '@/store/slices/authSlice';

const fields = [
  { name: 'name', label: 'Your name', required: true, maxLength: 120 },
  { name: 'phone', label: 'Phone', type: 'phone' },
  { name: 'notifications', label: 'Email me about', type: 'group', fields: [
    { name: 'inquiries', label: 'New inquiries', type: 'checkbox', default: true },
    { name: 'donations', label: 'Donations to verify', type: 'checkbox', default: true },
    { name: 'volunteers', label: 'Volunteer applications', type: 'checkbox', default: true },
  ] },
];

export default function AccountPage() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const save = async (payload) => {
    const response = await request({ method: 'patch', url: '/auth/me', data: payload });
    toast.success(response.message);
    dispatch(userUpdated(response.data.user));
  };
  return (
    <AdminPage title="Account and security" description={`${user.email} · ${user.role?.name ?? 'Staff'}`}>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title="Your details"><AutoForm fields={fields} record={user} onSubmit={save} submitLabel="Save details" /></Panel>
        <Panel title="Password"><ChangePasswordForm /></Panel>
        <Panel title="Two-factor authentication"><TwoFactorPanel /></Panel>
        <Panel title="Signed-in devices"><Sessions /></Panel>
      </div>
    </AdminPage>
  );
}
