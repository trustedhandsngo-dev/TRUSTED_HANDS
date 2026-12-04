import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/services/api';
import { AuthShell } from '@/features/auth/AuthShell';
import { passwordPair, samePassword } from '@/features/auth/ChangePasswordForm';
import { PasswordField, TextField } from '@/components/forms/Fields';
import { Button, ButtonLink } from '@/components/common/Button';
import { ErrorDisplay, Notice, Spinner } from '@/components/common/Feedback';
import { useApi } from '@/hooks/useApi';
import { applyServerError } from '@/utils/forms';
import { email, text } from '@/utils/validation';

const schema = z.object({ setupSecret: z.string().min(1, 'Enter the setup secret'), name: text('your name', 2, 120), email, ...passwordPair }).refine(...samePassword);

function SetupForm({ onDone }) {
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { setupSecret: '', name: '', email: '', password: '', confirmPassword: '' } });
  const submit = handleSubmit(async ({ confirmPassword: _c, ...values }) => {
    setFailure('');
    try {
      await api.post('/auth/setup', values);
      onDone();
    } catch (error) {
      setFailure(applyServerError(error, setError, { silent: true }).message);
    }
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <PasswordField label="Setup secret" required autoComplete="off" registration={register('setupSecret')} error={errors.setupSecret} hint="The ADMIN_SETUP_SECRET value configured on the server." />
      <TextField label="Your name" required autoComplete="name" registration={register('name')} error={errors.name} />
      <TextField label="Email address" required type="email" autoComplete="email" registration={register('email')} error={errors.email} />
      <PasswordField label="Password" required autoComplete="new-password" registration={register('password')} error={errors.password} hint="10 or more characters with upper case, lower case and a number." />
      <PasswordField label="Repeat the password" required autoComplete="new-password" registration={register('confirmPassword')} error={errors.confirmPassword} />
      {failure && <Notice tone="danger">{failure}</Notice>}
      <Button type="submit" loading={isSubmitting} className="w-full">Create Super Admin</Button>
    </form>
  );
}

/** One-time creation of the first administrator, for hosts without shell access. */
export default function AdminSetupPage() {
  const { data, error, reload } = useApi('/auth/setup-status');
  const [done, setDone] = useState(false);
  return (
    <AuthShell title="First-time setup" description="Create the first Super Admin. This works only once.">
      {error ? <ErrorDisplay error={error} onRetry={reload} /> : !data ? <Spinner />
        : done ? <Notice tone="success" role="status" title="Super Admin created"><p>Now remove ADMIN_SETUP_SECRET from the server settings.</p><ButtonLink to="/admin/login" size="sm" className="mt-2">Sign in</ButtonLink></Notice>
          : !data.needsSetup ? <Notice title="Setup is already complete"><ButtonLink to="/admin/login" size="sm" className="mt-2">Sign in</ButtonLink></Notice>
            : !data.webSetupEnabled ? <Notice tone="warning" title="Web setup is turned off">Run the create-admin script on the server, or set an ADMIN_SETUP_SECRET of at least 16 characters and restart the API.</Notice>
              : <SetupForm onDone={() => setDone(true)} />}
    </AuthShell>
  );
}
