import { z } from 'zod';
import { isValidObjectId } from 'mongoose';

export const objectId = z.string().refine((v) => isValidObjectId(v) && v.length === 24, 'Invalid identifier');
export const optionalId = z.preprocess((v) => (v === '' || v === undefined ? (v === '' ? null : v) : v), objectId.nullable().optional());
export const idList = (max = 200) => z.array(objectId).max(max);
export const text = (max = 200, min = 1) => z.string().trim().min(min, min > 1 ? `Enter at least ${min} characters` : 'This field is required').max(max);
export const optionalText = (max = 200) => z.string().trim().max(max).optional();
export const email = z.string().trim().toLowerCase().max(160).email('Enter a valid email address');
export const phone = z.string().trim().regex(/^\+?[0-9][0-9\s-]{7,16}$/, 'Enter a valid phone number');
export const optionalPhone = z.union([z.literal(''), phone]).optional();
/** Only web, mail, phone and same-site links are accepted, which rules out javascript: URLs. */
export const link = z.string().trim().max(1000).refine((v) => v === '' || /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(v), 'Use a https:// address or a path beginning with /');
export const httpUrl = z.string().trim().max(1000).refine((v) => v === '' || /^https?:\/\//i.test(v), 'Use a full https:// address');
export const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour such as #174D3C');
export const date = z.coerce.date({ error: 'Enter a valid date' });
export const optionalDate = z.preprocess((v) => (v === '' ? null : v), z.union([z.null(), z.coerce.date()]).optional());
export const bool = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());
export const int = (min = 0, max = 1e9) => z.coerce.number().int().min(min).max(max);
export const money = z.coerce.number({ error: 'Enter an amount' }).positive('Amount must be greater than zero').max(1e9).multipleOf(0.01, 'Use at most two decimals');
export const password = z.string().min(10, 'Use at least 10 characters').max(72, 'Use at most 72 characters')
  .regex(/[a-z]/, 'Add a lowercase letter').regex(/[A-Z]/, 'Add an uppercase letter').regex(/[0-9]/, 'Add a number');
/** Multipart forms send arrays and objects as JSON strings. */
export const jsonField = (schema) => z.preprocess((v) => {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
}, schema);
export const idParam = z.object({ id: objectId });
