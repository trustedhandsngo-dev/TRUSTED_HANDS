import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/services/api';
import { AuthShell } from '@/features/auth/AuthShell';
import { TextField } from '@/components/forms/Fields';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { applyServerError } from '@/utils/forms';
import { email } from '@/utils/validation';

export default function ForgotPasswordPage() {
  const [params] = useSearchParams();
  const [done, setDone] = useState('');
  const admin = params.get('portal') === 'admin';
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(z.object({ email })), defaultValues: { email: '' } });
  const submit = handleSubmit(async (values) => {
    try {
      setDone((await api.post('/auth/forgot-password', values)).data.message);
    } catch (error) {
      applyServerError(error, setError);
    }
  });
  return (
    <AuthShell title="Reset your password" description="We email a link that works once and expires after 30 minutes."
      footer={<p><Link className="link" to={admin ? '/admin/login' : '/volunteer/login'}>Back to sign in</Link></p>}>
      {done ? <Notice tone="success" role="status">{done}</Notice> : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <TextField label="Email address" required type="email" autoComplete="email" registration={register('email')} error={errors.email} />
          <Button type="submit" loading={isSubmitting} className="w-full">Send reset link</Button>
        </form>
      )}
    </AuthShell>
  );
}
