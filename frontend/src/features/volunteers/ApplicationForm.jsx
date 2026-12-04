import { useState } from 'react';
import { Link } from 'react-router';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/services/api';
import { applyServerError, toFormData } from '@/utils/forms';
import { email, password, text, IMAGE_TYPES, RESUME_TYPES, MB } from '@/utils/validation';
import { CheckboxField, FileField, Honeypot, PasswordField, TextAreaField, TextField } from '@/components/forms/Fields';
import { useFileInput } from '@/components/forms/useFileInput';
import { Button, ButtonLink } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { fetchVolunteer } from '@/store/slices/volunteerSlice';
import { ProfileFields, profileDefaults, profileShape } from './profileFields';

const resumeRules = { types: RESUME_TYPES, maxBytes: 5 * MB };
const photoRules = { types: IMAGE_TYPES, maxBytes: 5 * MB };

export const applicationSchema = (signedIn) => z.object({
  ...profileShape,
  email,
  motivation: text('why you want to volunteer', 20, 3000),
  password: signedIn ? z.string() : password,
  confirmPassword: z.string(),
  terms: z.literal(true, { error: 'Accept the guidelines and privacy policy to apply' }),
  website: z.string().optional(),
}).refine((v) => signedIn || v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'The passwords do not match' });

export function ApplicationForm({ user, previous }) {
  const dispatch = useDispatch();
  const signedIn = Boolean(user);
  const resume = useFileInput(resumeRules);
  const photo = useFileInput(photoRules);
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState('');
  const form = useForm({
    resolver: zodResolver(applicationSchema(signedIn)),
    defaultValues: { ...profileDefaults(previous ?? user ?? {}), email: user?.email ?? '', motivation: '', password: '', confirmPassword: '', terms: false, website: '' },
  });
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = form;

  const submit = handleSubmit(async ({ confirmPassword: _c, ...values }) => {
    setFailure('');
    if (resume.error || photo.error) return;
    try {
      const body = toFormData({ ...values, password: signedIn ? '' : values.password }, { resume: resume.file, photo: photo.file });
      const response = await api.post('/volunteer-applications', body, { timeout: 90000 });
      setResult({ ...response.data.data, email: values.email });
      window.scrollTo({ top: 0 });
      if (signedIn) dispatch(fetchVolunteer());
    } catch (error) {
      setFailure(applyServerError(error, setError).message);
    }
  });

  if (result) {
    return (
      <Notice tone="success" title="Application received" role="status">
        <p>Your application is <strong>{result.status}</strong>. A team member will review it.</p>
        {result.accountCreated && <p className="mt-1">We created your account for {result.email}. Sign in to follow the status, and use the link in our email to confirm your address.</p>}
        <ButtonLink to={signedIn ? '/volunteer/dashboard' : '/volunteer/login'} size="sm" className="mt-3">{signedIn ? 'Go to my dashboard' : 'Sign in'}</ButtonLink>
      </Notice>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <ProfileFields form={form} emailField={<TextField label="Email address" required type="email" autoComplete="email" readOnly={signedIn} registration={register('email')} error={errors.email} />} />
      <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <TextAreaField label="Why do you want to volunteer?" required rows={5} className="sm:col-span-2" registration={register('motivation')} error={errors.motivation} hint="At least 20 characters." />
        <FileField label="Resume" accept=".pdf,.docx" inputKey={resume.key} onSelect={resume.select} error={resume.error} hint="Optional. PDF or Word (.docx), up to 5 MB." />
        <FileField label="Profile photo" accept=".jpg,.jpeg,.png,.webp" inputKey={photo.key} onSelect={photo.select} error={photo.error} hint="Optional. JPG, PNG or WebP, up to 5 MB." />
      </div>
      {!signedIn && (
        <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          <h2 className="text-lg sm:col-span-2">Create your sign-in</h2>
          <PasswordField label="Password" required autoComplete="new-password" registration={register('password')} error={errors.password} hint="10 or more characters with upper case, lower case and a number." />
          <PasswordField label="Repeat the password" required autoComplete="new-password" registration={register('confirmPassword')} error={errors.confirmPassword} />
        </div>
      )}
      <CheckboxField label={<>I have read and accept the <Link className="link" to="/volunteer-guidelines" target="_blank">volunteer guidelines</Link> and <Link className="link" to="/privacy-policy" target="_blank">privacy policy</Link>.</>} registration={register('terms')} error={errors.terms} />
      <Honeypot registration={register('website')} />
      {failure && <Notice tone="danger" title="Your application was not sent">{failure} Your entries are still here.</Notice>}
      <Button type="submit" loading={isSubmitting}>Send application</Button>
    </form>
  );
}
