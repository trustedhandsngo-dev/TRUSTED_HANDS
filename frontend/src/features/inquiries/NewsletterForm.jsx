import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/services/api';
import { email } from '@/utils/validation';
import { applyServerError } from '@/utils/forms';
import { Button } from '@/components/common/Button';
import { Honeypot } from '@/components/forms/Fields';

const schema = z.object({ email, consent: z.literal(true, { error: 'Tick the box to agree to receive emails' }), website: z.string().optional() });

export function NewsletterForm() {
  const id = useId();
  const [done, setDone] = useState('');
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', consent: false, website: '' } });
  const submit = handleSubmit(async (values) => {
    setDone('');
    try {
      const response = await api.post('/subscribers', values);
      setDone(response.data.message);
      reset();
    } catch (error) {
      applyServerError(error, setError);
    }
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div>
        <label htmlFor={`${id}-email`} className="label">Email address</label>
        <div className="flex flex-wrap gap-2">
          <input id={`${id}-email`} type="email" autoComplete="email" className="input min-w-0 flex-1 basis-40" aria-invalid={Boolean(errors.email) || undefined} aria-describedby={errors.email ? `${id}-error` : undefined} {...register('email')} />
          <Button type="submit" variant="accent" loading={isSubmitting}>Subscribe</Button>
        </div>
        {errors.email && <p id={`${id}-error`} className="mt-1.5 text-[0.8125rem] font-medium text-accent" role="alert">{errors.email.message}</p>}
      </div>
      <label className="flex gap-3 text-[0.8125rem] text-white/85">
        <input type="checkbox" className="check !accent-(--brand-accent)" {...register('consent')} />
        <span>I agree to receive email updates.</span>
      </label>
      {errors.consent && <p className="text-[0.8125rem] font-medium text-accent" role="alert">{errors.consent.message}</p>}
      <Honeypot registration={register('website')} />
      <p aria-live="polite" className="text-sm font-semibold text-accent">{done}</p>
    </form>
  );
}
