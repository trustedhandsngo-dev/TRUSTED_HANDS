import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Download } from 'lucide-react';
import { useVolunteer } from '@/features/volunteers/useVolunteer';
import { ProfileFields, profileDefaults, profileShape } from '@/features/volunteers/profileFields';
import { api, readError } from '@/services/api';
import { downloadFile } from '@/services/files';
import { useBlobUrl } from '@/hooks/useBlobUrl';
import { FileField, TextField } from '@/components/forms/Fields';
import { useFileInput } from '@/components/forms/useFileInput';
import { Button } from '@/components/common/Button';
import { applyServerError, toFormData } from '@/utils/forms';
import { IMAGE_TYPES, RESUME_TYPES, MB } from '@/utils/validation';
import { initials } from '@/utils/format';

const photoRules = { types: IMAGE_TYPES, maxBytes: 5 * MB };
const resumeRules = { types: RESUME_TYPES, maxBytes: 5 * MB };

function Upload({ label, path, rules, accept, hint, onDone }) {
  const input = useFileInput(rules);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      toast.success((await api.post(`/volunteers/me/${path}`, toFormData({}, { file: input.file }), { timeout: 90000 })).data.message);
      input.reset();
      onDone();
    } catch (error) {
      input.fail(readError(error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <FileField label={label} accept={accept} hint={hint} inputKey={input.key} onSelect={input.select} error={input.error} className="min-w-0 flex-1 basis-60" />
      <Button variant="secondary" onClick={send} loading={busy} disabled={!input.file} aria-label={`Upload ${label.toLowerCase()}`}>Upload</Button>
    </div>
  );
}

export default function ProfilePage() {
  const { data, reload } = useVolunteer();
  const volunteer = data.volunteer;
  const photo = useBlobUrl(volunteer.profileImage?.url);
  const form = useForm({ resolver: zodResolver(z.object(profileShape)), defaultValues: profileDefaults(volunteer) });
  const { handleSubmit, setError, formState: { isSubmitting, isDirty }, reset } = form;
  const save = handleSubmit(async (values) => {
    try {
      const response = await api.patch('/volunteers/me', values);
      toast.success(response.data.message);
      reset(values);
      reload();
    } catch (error) {
      applyServerError(error, setError);
    }
  });

  return (
    <>
      <h2 className="mb-4 text-xl">My profile</h2>
      <div className="panel mb-8 grid gap-5 p-5 sm:grid-cols-[7rem_1fr]">
        {photo.url ? <img src={photo.url} alt="Your profile photo" className="size-28 rounded-brand object-cover" />
          : <span className="grid size-28 place-items-center rounded-brand bg-tint font-display text-3xl text-primary" aria-hidden="true">{initials(volunteer.fullName)}</span>}
        <div className="min-w-0 space-y-4">
          <Upload label="Profile photo" path="photo" rules={photoRules} accept=".jpg,.jpeg,.png,.webp" hint="JPG, PNG or WebP up to 5 MB." onDone={reload} />
          <Upload label="Resume" path="resume" rules={resumeRules} accept=".pdf,.docx" hint="PDF or Word (.docx) up to 5 MB." onDone={reload} />
          {volunteer.resume && <Button variant="ghost" size="sm" icon={Download} onClick={() => downloadFile(volunteer.resume.url, volunteer.resume.originalName).catch((e) => toast.error(readError(e).message))}>Current resume: {volunteer.resume.originalName}</Button>}
        </div>
      </div>
      <form onSubmit={save} noValidate className="space-y-8">
        <ProfileFields form={form} emailField={<TextField label="Email address" value={volunteer.email} readOnly hint="Ask the organisation if this needs to change." />} />
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save profile</Button>
      </form>
    </>
  );
}
