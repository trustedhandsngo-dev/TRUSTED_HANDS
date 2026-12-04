import { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { api, readError } from '@/services/api';
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm';
import { Sessions } from '@/features/auth/Sessions';
import { TwoFactorPanel } from '@/features/auth/TwoFactorPanel';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { Section } from './OverviewPage';

export default function SecurityPage() {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const resend = async () => {
    setBusy(true);
    try {
      toast.info((await api.post('/auth/resend-verification')).data.message);
    } catch (error) {
      toast.error(readError(error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Section title="Email address">
        {user.isEmailVerified ? <p className="text-sm">{user.email} is confirmed.</p> : (
          <Notice tone="warning" title={`${user.email} is not confirmed`}><Button size="sm" variant="secondary" loading={busy} onClick={resend} className="mt-2">Send the confirmation link again</Button></Notice>
        )}
      </Section>
      <Section title="Password"><ChangePasswordForm /></Section>
      <Section title="Two-factor authentication"><TwoFactorPanel /></Section>
      <Section title="Signed-in devices"><Sessions /></Section>
    </>
  );
}
