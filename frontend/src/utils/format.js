const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const number = new Intl.NumberFormat('en-IN');
const TZ = 'Asia/Kolkata';
const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: TZ });

const valid = (value) => value !== null && value !== undefined && value !== '' && !Number.isNaN(new Date(value).getTime());

export const money = (value) => inr.format(Number(value) || 0);
export const count = (value) => number.format(Number(value) || 0);
export const date = (value, fallback = '—') => (valid(value) ? dateFmt.format(new Date(value)) : fallback);
export const time = (value) => (valid(value) ? timeFmt.format(new Date(value)) : '');
export const dateTime = (value, fallback = '—') => (valid(value) ? `${date(value)}, ${time(value)}` : fallback);
export const dateRange = (start, end) => {
  if (!valid(start)) return '';
  if (!valid(end)) return dateTime(start);
  return date(start) === date(end) ? `${date(start)}, ${time(start)} to ${time(end)}` : `${date(start)} to ${date(end)}`;
};
export const fileSize = (bytes) => {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
};
export const plural = (n, one, many = `${one}s`) => `${count(n)} ${Number(n) === 1 ? one : many}`;
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
export const titleCase = (value = '') => String(value).replace(/[-_.]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/*
 * Date and time inputs always show and accept India time, matching how dates are displayed,
 * so editing a record never moves it when the browser is set to another time zone.
 */
const wallClock = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const partsOf = (value) => Object.fromEntries(wallClock.formatToParts(new Date(value)).map((p) => [p.type, p.value]));
export const toDateInput = (value) => {
  if (!valid(value)) return '';
  const p = partsOf(value);
  return `${p.year}-${p.month}-${p.day}`;
};
export const toDateTimeInput = (value) => {
  if (!valid(value)) return '';
  const p = partsOf(value);
  return `${toDateInput(value)}T${p.hour}:${p.minute}`;
};
export const fromDateTimeInput = (value) => new Date(`${value}:00+05:30`).toISOString();

const AUDIT_PHRASES = {
  'login:auth': 'Signed in',
  'password-changed:user': 'Changed their password',
  'password-reset:user': 'Reset their password',
  '2fa-enabled:user': 'Turned on two-factor authentication',
  '2fa-disabled:user': 'Turned off two-factor authentication',
  'recover:user': 'Recovered administrator access',
  'first-admin-created:user': 'Created the first administrator',
};

/** A readable line for an audit entry, such as "Verify: donation". */
export function auditPhrase({ action = '', resource = '' }) {
  return AUDIT_PHRASES[`${action}:${resource}`] ?? `${titleCase(action)}: ${resource.replace(/[:_-]+/g, ' ')}`;
}
