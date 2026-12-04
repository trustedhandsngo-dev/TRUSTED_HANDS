import { toast } from 'sonner';
import { readError } from '@/services/api';

/** Shows server-side field errors beside their inputs and reports anything left over. */
export function applyServerError(error, setError, { silent } = {}) {
  const parsed = readError(error);
  let focused = false;
  for (const item of parsed.fields) {
    if (!item.field || !setError) continue;
    setError(item.field, { type: 'server', message: item.message }, { shouldFocus: !focused });
    focused = true;
  }
  if (!silent) {
    const detail = parsed.fields.length ? parsed.fields.slice(0, 3).map((f) => (f.field ? `${f.field}: ${f.message}` : f.message)).join('. ') : undefined;
    toast.error(parsed.message, { description: detail });
  }
  return parsed;
}

/** Builds multipart data, skipping empty values. Arrays and objects are sent as JSON. */
export function toFormData(values, files = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === '') continue;
    data.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
  }
  for (const [key, file] of Object.entries(files)) {
    if (Array.isArray(file)) file.forEach((f) => data.append(key, f));
    else if (file) data.append(key, file);
  }
  return data;
}
