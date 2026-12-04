import { Controller } from 'react-hook-form';
import { z } from 'zod';
import { useSelector } from 'react-redux';
import { SelectField, TextAreaField, TextField } from '@/components/forms/Fields';
import { optionalPhone, optionalText, phone, text } from '@/utils/validation';
import { SKILLS } from '@/constants';
import { toDateInput } from '@/utils/format';
import { ChipGroup } from './ChipGroup';

export const profileShape = {
  fullName: text('your full name', 2, 120),
  phone,
  dateOfBirth: z.string().refine((v) => !v || (new Date(v) <= new Date() && new Date(v) >= new Date('1900-01-01')), 'Enter a real date of birth'),
  address: optionalText(500),
  city: text('your city', 2, 100),
  education: optionalText(300),
  skills: z.array(z.string()).min(1, 'Choose at least one skill'),
  interests: z.array(z.string()),
  workingArea: z.string(),
  availability: optionalText(150),
  experience: optionalText(3000),
  emergencyContact: z.object({ name: optionalText(120), phone: optionalPhone }),
};

export const profileDefaults = (source = {}) => ({
  fullName: source.fullName ?? source.name ?? '', phone: source.phone ?? '', dateOfBirth: toDateInput(source.dateOfBirth), address: source.address ?? '', city: source.city ?? '',
  education: source.education ?? '', skills: source.skills ?? [], interests: source.interests ?? [], workingArea: source.workingArea ?? '', availability: source.availability ?? '',
  experience: source.experience ?? '', emergencyContact: { name: source.emergencyContact?.name ?? '', phone: source.emergencyContact?.phone ?? '' },
});

const Group = ({ title, children }) => (
  <fieldset className="border-t border-line pt-5">
    <legend className="float-left mb-4 w-full font-display text-lg font-bold">{title}</legend>
    <div className="clear-left grid gap-4 sm:grid-cols-2">{children}</div>
  </fieldset>
);

/** The fields shared by the application form and the volunteer profile. `emailField` is slotted in. */
export function ProfileFields({ form, emailField }) {
  const { register, control, formState: { errors } } = form;
  const taxonomies = useSelector((s) => s.settings.data?.taxonomies);
  const areas = taxonomies?.workingAreas ?? [];
  const interests = (taxonomies?.donationPurposes ?? []).filter((p) => !['General Donation', 'Other Campaigns'].includes(p));
  const list = (name, legend, options, extra) => (
    <div className="sm:col-span-2">
      <Controller name={name} control={control} render={({ field }) => (
        <ChipGroup legend={legend} options={[...new Set([...options, ...(field.value ?? [])])]} value={field.value} onChange={field.onChange} error={errors[name]?.message} {...extra} />
      )} />
    </div>
  );
  return (
    <>
      <Group title="About you">
        <TextField label="Full name" required autoComplete="name" registration={register('fullName')} error={errors.fullName} />
        {emailField}
        <TextField label="Phone number" required type="tel" autoComplete="tel" registration={register('phone')} error={errors.phone} />
        <TextField label="Date of birth" type="date" autoComplete="bday" registration={register('dateOfBirth')} error={errors.dateOfBirth} />
        <TextField label="City" required autoComplete="address-level2" registration={register('city')} error={errors.city} />
        <TextField label="Education" registration={register('education')} error={errors.education} />
        <TextAreaField label="Address" rows={2} className="sm:col-span-2" autoComplete="street-address" registration={register('address')} error={errors.address} />
      </Group>
      <Group title="How you would like to help">
        {list('skills', 'Skills', SKILLS, { required: true })}
        {interests.length > 0 && list('interests', 'Areas of interest', interests)}
        <SelectField label="Preferred way of working" placeholder="No preference" options={areas} registration={register('workingArea')} error={errors.workingArea} />
        <TextField label="Availability" placeholder="For example: weekends, 4 hours" registration={register('availability')} error={errors.availability} />
        <TextAreaField label="Previous experience" className="sm:col-span-2" registration={register('experience')} error={errors.experience} />
      </Group>
      <Group title="Emergency contact">
        <TextField label="Contact name" registration={register('emergencyContact.name')} error={errors.emergencyContact?.name} />
        <TextField label="Contact phone" type="tel" registration={register('emergencyContact.phone')} error={errors.emergencyContact?.phone} />
      </Group>
    </>
  );
}
