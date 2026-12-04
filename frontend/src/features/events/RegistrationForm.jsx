import { useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/services/api';
import { applyServerError } from '@/utils/forms';
import { email, phone, text } from '@/utils/validation';
import { CheckboxField, Honeypot, TextField } from '@/components/forms/Fields';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';

export const registrationSchema = z.object({
  participantName: text('your name', 2, 120),
  email,
  phone,
  consent: z.literal(true, { error: 'Accept the privacy notice to register' }),
  website: z.string().optional(),
});

export function RegistrationForm({ event, user, onRegistered }) {
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: { participantName: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', consent: false, website: '' },
  });
  const submit = handleSubmit(async (values) => {
    setFailure('');
    try {
      const response = await api.post(`/events/${event.slug}/register`, values);
      setResult({ ...response.data.data, email: values.email });
      onRegistered?.();
    } catch (error) {
      setFailure(applyServerError(error, setError).message);
    }
  });

  if (result) {
    return (
      <Notice tone="success" title="You are registered" role="status">
        {result.emailStatus === 'sent' ? `A confirmation has been sent to ${result.email}.` : 'Your place is saved. We could not confirm that an email was delivered, so please keep a note of the date.'}
      </Notice>
    );
  }
  // Checked after the confirmation, so taking the last seat still shows "You are registered".
  if (!event.registrationOpen) return <Notice className="mt-3">{event.closedReason || 'Registration is not open.'}</Notice>;
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <TextField label="Full name" required autoComplete="name" registration={register('participantName')} error={errors.participantName} />
      <TextField label="Email address" required type="email" autoComplete="email" registration={register('email')} error={errors.email} />
      <TextField label="Phone number" required type="tel" autoComplete="tel" registration={register('phone')} error={errors.phone} />
      <CheckboxField label={<>I agree that these details are used to organise this event, as set out in the <Link to="/privacy-policy" target="_blank" className="link">privacy policy</Link>.</>} registration={register('consent')} error={errors.consent} />
      <Honeypot registration={register('website')} />
      {failure && <Notice tone="danger" title="Registration was not completed">{failure}</Notice>}
      <Button type="submit" loading={isSubmitting}>Register</Button>
    </form>
  );
}
