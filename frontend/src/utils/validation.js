import { z } from 'zod';

export const MB = 1048576;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const DOCUMENT_TYPES = ['application/pdf', ...IMAGE_TYPES];
export const RESUME_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

export const text = (label, min = 1, max = 200) =>
  z.string().trim()
    .min(min, min <= 1 ? `Enter ${label}` : `${label[0].toUpperCase()}${label.slice(1)} must be at least ${min} characters`)
    .max(max, `Use ${max} characters or fewer`);
export const optionalText = (max = 200) => z.string().trim().max(max, `Use ${max} characters or fewer`).optional().or(z.literal(''));
export const email = z.string().trim().min(1, 'Enter an email address').max(254).pipe(z.email('Enter a valid email address'));
export const optionalEmail = z.union([z.literal(''), email]).optional();
export const phone = z.string().trim().regex(/^\+?[0-9][0-9\s()-]{6,18}$/, 'Enter a valid phone number with at least 7 digits');
export const optionalPhone = z.union([z.literal(''), phone]).optional();
export const url = z.union([z.literal(''), z.string().trim().regex(/^https?:\/\/\S+$/i, 'Enter a full address starting with https://')]).optional();
export const linkTarget = z.union([z.literal(''), z.string().trim().regex(/^(\/(?!\/)\S*|https?:\/\/\S+|mailto:\S+|tel:\S+|#\S*)$/i, 'Use a path such as /donate or a full https:// address')]).optional();
export const slug = z.union([z.literal(''), z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens')]).optional();
export const password = z.string()
  .min(10, 'Use at least 10 characters')
  .max(72, 'Use 72 characters or fewer')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/\d/, 'Add a number');
export const pan = z.union([z.literal(''), z.string().trim().regex(/^[A-Za-z]{5}\d{4}[A-Za-z]$/, 'PAN has 5 letters, 4 digits and 1 letter')]).optional();
export const pastOrToday = (label) => z.string().min(1, `Choose the ${label}`).refine((v) => new Date(v) <= new Date(Date.now() + 86400000), `The ${label} cannot be in the future`);

/** Returns a message when a chosen file is not acceptable, otherwise null. */
export function fileProblem(file, { types, maxBytes }) {
  if (!file) return null;
  if (types && !types.includes(file.type)) return 'That file type is not accepted';
  if (maxBytes && file.size > maxBytes) return `The file is larger than ${Math.round(maxBytes / MB)} MB`;
  return null;
}
