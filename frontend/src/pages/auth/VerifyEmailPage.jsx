import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { api, readError, refreshSession } from '@/services/api';
import { AuthShell } from '@/features/auth/AuthShell';
import { Button, ButtonLink } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { useAuth } from '@/hooks/useAuth';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { user } = useAuth();
  const [state, setState] = useState({ busy: false, done: '', error: '' });
  // Confirmation needs a click, so that mail scanners opening links cannot use up the token.
  const confirm = async () => {
    setState({ busy: true, done: '', error: '' });
    try {
      const response = await api.post('/auth/verify-email', { token });
      setState({ busy: false, done: response.data.message, error: '' });
      if (user) refreshSession().catch(() => {});
    } catch (error) {
      setState({ busy: false, done: '', error: readError(error).message });
    }
  };
  return (
    <AuthShell title="Confirm your email">
      {!token ? <Notice tone="danger" title="This link is incomplete">Open the link from your email again.</Notice>
        : state.done ? <Notice tone="success" role="status" title={state.done}><ButtonLink size="sm" className="mt-2" to={user?.userType === 'staff' ? '/admin/dashboard' : '/volunteer/dashboard'}>Continue</ButtonLink></Notice>
          : (
            <div className="space-y-4">
              <p>Confirm that this email address belongs to you.</p>
              {state.error && <Notice tone="danger">{state.error}</Notice>}
              <Button onClick={confirm} loading={state.busy} className="w-full">Confirm email</Button>
            </div>
          )}
    </AuthShell>
  );
}
