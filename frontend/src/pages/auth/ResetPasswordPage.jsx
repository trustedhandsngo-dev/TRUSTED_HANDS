import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, setAccessToken } from '@/services/api';
import { sessionEnded } from '@/store/slices/authSlice';
import { AuthShell } from '@/features/auth/AuthShell';
import { passwordPair, samePassword } from '@/features/auth/ChangePasswordForm';
import { PasswordField } from '@/components/forms/Fields';
import { Button, ButtonLink } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { applyServerError } from '@/utils/forms';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const dispatch = useDispatch();
  const [portal, setPortal] = useState('');
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(z.object(passwordPair).refine(...samePassword)), defaultValues: { password: '', confirmPassword: '' } });
  const submit = handleSubmit(async ({ password }) => {
    setFailure('');
    try {
      const response = await api.post('/auth/reset-password', { token, password });
      // Resetting ends every session, including any in this browser.
      setAccessToken(null);
      dispatch(sessionEnded());
      setPortal(response.data.data.portal);
    } catch (error) {
      setFailure(applyServerError(error, setError, { silent: true }).message);
    }
  });
  return (
    <AuthShell title="Choose a new password" footer={<p><Link className="link" to="/forgot-password">Request a new link</Link></p>}>
      {!token ? <Notice tone="danger" title="This link is incomplete">Open the link from your email again, or request a new one.</Notice>
        : portal ? (
          <Notice tone="success" role="status" title="Password updated"><ButtonLink size="sm" className="mt-2" to={portal === 'admin' ? '/admin/login' : '/volunteer/login'}>Sign in</ButtonLink></Notice>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <PasswordField label="New password" required autoComplete="new-password" registration={register('password')} error={errors.password} hint="10 or more characters with upper case, lower case and a number." />
            <PasswordField label="Repeat the new password" required autoComplete="new-password" registration={register('confirmPassword')} error={errors.confirmPassword} />
            {failure && <Notice tone="danger">{failure}</Notice>}
            <Button type="submit" loading={isSubmitting} className="w-full">Save new password</Button>
          </form>
        )}
    </AuthShell>
  );
}
