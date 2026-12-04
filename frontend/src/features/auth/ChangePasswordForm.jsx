import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { api } from '@/services/api';
import { userUpdated } from '@/store/slices/authSlice';
import { PasswordField } from '@/components/forms/Fields';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { password } from '@/utils/validation';
import { applyServerError } from '@/utils/forms';

export const passwordPair = { password, confirmPassword: z.string().min(1, 'Repeat the new password') };
export const samePassword = [(v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'The passwords do not match' }];
const schema = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), ...passwordPair }).refine(...samePassword);

export function ChangePasswordForm({ onDone, currentLabel = 'Current password' }) {
  const dispatch = useDispatch();
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', password: '', confirmPassword: '' } });
  const submit = handleSubmit(async ({ confirmPassword: _c, ...values }) => {
    setFailure('');
    try {
      const response = await api.post('/auth/change-password', values);
      reset();
      toast.success(response.data.message);
      dispatch(userUpdated(response.data.data.user));
      onDone?.();
    } catch (error) {
      setFailure(applyServerError(error, setError, { silent: true }).message);
    }
  });
  return (
    <form onSubmit={submit} noValidate className="max-w-md space-y-4">
      <PasswordField label={currentLabel} required autoComplete="current-password" registration={register('currentPassword')} error={errors.currentPassword} />
      <PasswordField label="New password" required autoComplete="new-password" registration={register('password')} error={errors.password} hint="10 or more characters with upper case, lower case and a number." />
      <PasswordField label="Repeat the new password" required autoComplete="new-password" registration={register('confirmPassword')} error={errors.confirmPassword} />
      {failure && <Notice tone="danger">{failure}</Notice>}
      <Button type="submit" loading={isSubmitting}>Change password</Button>
    </form>
  );
}
