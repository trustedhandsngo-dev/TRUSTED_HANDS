import { z } from 'zod';
import { fromDateTimeInput, toDateInput, toDateTimeInput } from '@/utils/format';

/*
 * A field definition describes one input of a managed record:
 * { name, label, type, required, hint, options, source, fields, minLength, maxLength, min, max, span, default, show }
 * These helpers turn definitions into form values, validation rules and API payloads.
 */
export const idOf = (value) => (value && typeof value === 'object' ? value._id : value) ?? '';
const read = (source, name) => name.split('.').reduce((value, key) => value?.[key], source);

function formValue(field, value) {
  const v = value ?? field.default;
  switch (field.type) {
    case 'number': return v === undefined || v === null ? '' : String(v);
    case 'date': return toDateInput(v);
    case 'datetime': return toDateTimeInput(v);
    case 'checkbox': return Boolean(v);
    case 'relation': return idOf(v);
    case 'multirelation': return (v ?? []).map(idOf).filter(Boolean);
    case 'multiselect': return v ?? [];
    case 'tags': return (v ?? []).join(', ');
    case 'lines': return (v ?? []).join('\n');
    case 'media': return v && typeof v === 'object' ? v : null;
    case 'medialist': return (v ?? []).filter((m) => m && typeof m === 'object');
    case 'repeater': return (v ?? []).map((item) => toForm(item, field.fields));
    case 'group': return toForm(v ?? {}, field.fields);
    default: return v === undefined || v === null ? '' : String(v);
  }
}

const inputs = (fields) => fields.filter((f) => f.type !== 'section');

export function toForm(record, fields) {
  return Object.fromEntries(inputs(fields).map((field) => [field.name, formValue(field, read(record, field.name))]));
}

const patterns = {
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
  phone: [/^\+?[0-9][0-9\s-]{7,16}$/, 'Enter a valid phone number'],
  url: [/^https?:\/\/\S+$/i, 'Enter a full address starting with https://'],
  link: [/^(https?:\/\/\S+|mailto:\S+|tel:\S+|\/(?!\/)\S*|#\S*)$/i, 'Use a path such as /donate or a full https:// address'],
  slug: [/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens'],
  color: [/^#[0-9a-fA-F]{6}$/, 'Use a colour such as #174D3C'],
};

function rule(field) {
  const label = field.label ?? field.name;
  const needed = `${label} is required`;
  switch (field.type) {
    case 'checkbox': return z.boolean();
    case 'media': return field.required ? z.any().refine((v) => Boolean(v?._id), needed) : z.any();
    case 'medialist': return field.required ? z.array(z.any()).min(1, needed) : z.array(z.any());
    case 'multirelation':
    case 'multiselect': return field.required ? z.array(z.string()).min(1, 'Choose at least one') : z.array(z.string());
    case 'repeater': return z.array(schemaFor(field.fields)).max(field.max ?? 100, `At most ${field.max} entries`);
    case 'group': return schemaFor(field.fields);
    case 'number': {
      let s = z.string().trim();
      if (field.required) s = s.min(1, needed);
      return s.refine((v) => v === '' || Number.isFinite(Number(v)), 'Enter a number')
        .refine((v) => v === '' || Number(v) >= (field.min ?? 0), `Use ${field.min ?? 0} or more`)
        .refine((v) => v === '' || field.max === undefined || Number(v) <= field.max, `Use ${field.max} or less`);
    }
    default: {
      let s = z.string();
      if (field.type !== 'password') s = s.trim();
      if (field.required) s = s.min(1, needed);
      if (field.maxLength) s = s.max(field.maxLength, `Use ${field.maxLength} characters or fewer`);
      let out = s;
      if (field.minLength) out = out.refine((v) => (!field.required && v === '') || v.length >= field.minLength, `Use at least ${field.minLength} characters`);
      const pattern = patterns[field.type];
      if (pattern) out = out.refine((v) => v === '' || pattern[0].test(v), pattern[1]);
      return out;
    }
  }
}

export function schemaFor(fields) {
  return z.object(Object.fromEntries(inputs(fields).map((field) => [field.name, rule(field)])));
}

function payloadValue(field, value) {
  switch (field.type) {
    case 'number': return value === '' ? undefined : Number(value);
    case 'date': return value === '' && field.omitEmpty ? undefined : value;
    case 'datetime': return value ? fromDateTimeInput(value) : field.omitEmpty ? undefined : '';
    case 'relation': return value === '' && field.omitEmpty ? undefined : value;
    case 'tags': return value.split(',').map((v) => v.trim()).filter(Boolean);
    case 'lines': return value.split('\n').map((v) => v.trim()).filter(Boolean);
    case 'media': return value?._id ?? (field.omitEmpty ? undefined : '');
    case 'medialist': return value.map((m) => m._id);
    case 'repeater': return value.map((item) => fromForm(item, field.fields));
    case 'group': return fromForm(value, field.fields);
    case 'select': return value === '' && field.omitEmpty ? undefined : value;
    default: return typeof value === 'string' && field.type !== 'password' ? value.trim() : value;
  }
}

export function fromForm(values, fields) {
  const payload = {};
  for (const field of inputs(fields)) {
    const value = payloadValue(field, values[field.name]);
    if (value !== undefined) payload[field.name] = value;
  }
  return payload;
}
