import axios from 'axios';

export const API_BASE = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');

export const api = axios.create({ baseURL: API_BASE, withCredentials: true, timeout: 30000 });

let accessToken = null;
let refreshing = null;
const listeners = new Set();

export const setAccessToken = (token) => { accessToken = token || null; };
export const getAccessToken = () => accessToken;
/** Subscribe to session events: refreshed, ended, password-change, two-factor. */
export const onSessionEvent = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
const emit = (type, payload) => listeners.forEach((listener) => listener(type, payload));

/** Exchanges the HTTP-only refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession() {
  refreshing ??= axios
    .post(`${API_BASE}/auth/refresh`, {}, { withCredentials: true, timeout: 20000, headers: { 'X-Requested-With': 'XMLHttpRequest' } })
    .then((response) => {
      setAccessToken(response.data.data.accessToken);
      emit('refreshed', response.data.data);
      return response.data.data;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  config.headers['X-Requested-With'] = 'XMLHttpRequest';
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    if (!response || !config) return Promise.reject(error);
    let code = response.data?.code;
    // Blob downloads receive JSON errors as blobs; read the code so session handling still works.
    if (!code && response.data instanceof Blob && response.data.type.includes('json')) {
      try { response.data = JSON.parse(await response.data.text()); code = response.data.code; } catch { /* not JSON */ }
    }
    if (response.status === 401 && code === 'TOKEN_INVALID' && !config.retried) {
      try {
        await refreshSession();
      } catch (refreshError) {
        if (refreshError.response?.status === 401) { setAccessToken(null); emit('ended'); }
        return Promise.reject(error);
      }
      return api({ ...config, retried: true });
    }
    if (response.status === 401 && code === 'SESSION_ENDED') { setAccessToken(null); emit('ended'); }
    if (code === 'PASSWORD_CHANGE_REQUIRED') emit('password-change');
    if (code === 'TWO_FACTOR_REQUIRED') emit('two-factor');
    return Promise.reject(error);
  },
);

/** Resolves with the `data` field of the standard response envelope. */
export const get = (url, config) => api.get(url, config).then((r) => r.data.data);
/** Resolves with { data, meta, message }. */
export const request = (config) => api(config).then((r) => r.data);

/** Turns any request failure into a message plus field errors that a form can show. */
export function readError(error) {
  if (axios.isCancel(error)) return { message: 'Request cancelled', fields: [], status: 0, cancelled: true };
  const response = error?.response;
  if (!response) {
    return {
      message: error?.request ? 'We could not reach the server. Check your connection and try again.' : error?.message || 'Something went wrong. Please try again.',
      fields: [],
      status: 0,
    };
  }
  const body = response.data ?? {};
  const fallback = response.status === 429 ? 'Too many requests. Wait a few minutes and try again.' : response.status >= 500 ? 'The server could not complete this. Please try again.' : 'The request was not accepted.';
  return { message: typeof body.message === 'string' ? body.message : fallback, fields: body.errors ?? [], status: response.status, code: body.code };
}
