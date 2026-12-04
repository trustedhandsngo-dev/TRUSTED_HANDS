import { useState } from 'react';
import { Link } from 'react-router';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { login, verifyTwoFactor } from '@/store/slices/authSlice';
import { PasswordField, TextField } from '@/components/forms/Fields';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { email } from '@/utils/validation';

const credentials = z.object({ email, password: z.string().min(1, 'Enter your password') });
const codeSchema = z.object({ code: z.string().trim().min(6, 'Enter the 6-digit code or a recovery code').max(30) });

function CodeStep({ challenge, onRestart }) {
  const dispatch = useDispatch();
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } });
  const submit = handleSubmit(async ({ code }) => {
    setFailure('');
    const result = await dispatch(verifyTwoFactor({ challenge, code }));
    if (verifyTwoFactor.rejected.match(result)) {
      if (result.payload?.code === 'CHALLENGE_EXPIRED') onRestart(result.payload.message);
      else setFailure(result.payload?.message);
    }
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Authentication code" required inputMode="text" autoComplete="one-time-code" autoFocus registration={register('code')} error={errors.code} hint="From your authenticator app. A recovery code also works." />
      {failure && <Notice tone="danger">{failure}</Notice>}
      <Button type="submit" loading={isSubmitting} className="w-full">Verify code</Button>
      <Button variant="ghost" className="w-full" onClick={() => onRestart('')}>Use a different account</Button>
    </form>
  );
}

/** Signs in to one portal. Redirecting afterwards is handled by the page. */
export function LoginForm({ portal }) {
  const dispatch = useDispatch();
  const [challenge, setChallenge] = useState('');
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(credentials), defaultValues: { email: '', password: '' } });
  const submit = handleSubmit(async (values) => {
    setFailure('');
    const result = await dispatch(login({ ...values, portal }));
    if (login.rejected.match(result)) setFailure(result.payload?.message);
    else if (result.payload.twoFactorRequired) setChallenge(result.payload.challenge);
  });

  if (challenge) return <CodeStep challenge={challenge} onRestart={(message) => { setChallenge(''); setFailure(message); }} />;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Email address" required type="email" autoComplete="username" registration={register('email')} error={errors.email} />
      <PasswordField label="Password" required autoComplete="current-password" registration={register('password')} error={errors.password} />
      {failure && <Notice tone="danger">{failure}</Notice>}
      <Button type="submit" loading={isSubmitting} className="w-full">Sign in</Button>
      <p className="text-sm"><Link to={`/forgot-password?portal=${portal}`} className="link">Forgot your password?</Link></p>
    </form>
  );
}
