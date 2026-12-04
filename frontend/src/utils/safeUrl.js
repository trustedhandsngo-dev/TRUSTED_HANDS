/** Only these link forms are rendered from managed content, so `javascript:` and similar never reach the page. */
export function safeLink(value) {
  const url = String(value ?? '').trim();
  if (/^\/(?!\/)/.test(url) || url.startsWith('#')) return url;
  return /^(https?:\/\/|mailto:|tel:)/i.test(url) ? url : '';
}
export const isInternal = (url) => url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/api/');
