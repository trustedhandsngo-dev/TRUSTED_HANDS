import { api, API_BASE } from './api';

/** Media and download paths from the API start with /api/v1; point them at the configured API host. */
export function fileUrl(path) {
  if (!path) return '';
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  return path.startsWith('/api/v1') ? `${API_BASE}${path.slice('/api/v1'.length)}` : path;
}

export function imageUrl(media, width) {
  const url = fileUrl(media?.url);
  if (!url || !width || media.resourceType !== 'image') return url;
  return `${url}${url.includes('?') ? '&' : '?'}w=${width}`;
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

const filenameFrom = (response, fallback) => /filename="?([^";]+)"?/i.exec(response.headers['content-disposition'] ?? '')?.[1] ?? fallback;

/** Downloads a file that needs the signed-in user's token. */
export async function downloadFile(path, fallbackName, params) {
  const relative = path.startsWith('/api/v1') ? path.slice('/api/v1'.length) : path;
  const response = await api.get(relative, { responseType: 'blob', params, timeout: 120000 });
  saveBlob(response.data, filenameFrom(response, fallbackName));
}
