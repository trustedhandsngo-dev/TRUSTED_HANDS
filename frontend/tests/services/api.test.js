import { describe, expect, it, vi } from 'vitest';
import { api, get, getAccessToken, onSessionEvent, readError, refreshSession, setAccessToken } from '@/services/api';
import { toFormData } from '@/utils/forms';
import { mockApi, ok, refused } from '../helpers';

const watch = () => {
  const seen = vi.fn();
  const stop = onSessionEvent(seen);
  return { seen, stop };
};

describe('API client', () => {
  it('sends the access token and the same-site header', async () => {
    const calls = mockApi(() => ok({ value: 1 }));
    setAccessToken('token-1');
    await expect(get('/thing')).resolves.toEqual({ value: 1 });
    expect(calls[0].headers.Authorization).toBe('Bearer token-1');
    expect(calls[0].headers['X-Requested-With']).toBe('XMLHttpRequest');
  });

  it('refreshes an expired access token once and repeats the request', async () => {
    setAccessToken('old');
    const calls = mockApi((call) => {
      if (call.url.endsWith('/auth/refresh')) return ok({ accessToken: 'new' });
      return call.headers.Authorization === 'Bearer new' ? ok({ fine: true }) : refused(401, 'Expired', { code: 'TOKEN_INVALID' });
    });
    await expect(get('/private')).resolves.toEqual({ fine: true });
    expect(calls.map((c) => c.url)).toEqual(['/private', '/api/v1/auth/refresh', '/private']);
    expect(getAccessToken()).toBe('new');
  });

  it('does not loop when the repeated request is refused again', async () => {
    const calls = mockApi((call) => (call.url.endsWith('/auth/refresh') ? ok({ accessToken: 'new' }) : refused(401, 'Expired', { code: 'TOKEN_INVALID' })));
    await expect(get('/private')).rejects.toBeTruthy();
    expect(calls).toHaveLength(3);
  });

  it('shares one refresh between callers, because the refresh token works once', async () => {
    const calls = mockApi(() => ok({ accessToken: 'new' }));
    await Promise.all([refreshSession(), refreshSession(), refreshSession()]);
    expect(calls).toHaveLength(1);
  });

  it('reports the end of a session when the refresh is refused', async () => {
    setAccessToken('old');
    mockApi((call) => (call.url.endsWith('/auth/refresh') ? refused(401, 'Sign in again') : refused(401, 'Expired', { code: 'TOKEN_INVALID' })));
    const { seen, stop } = watch();
    await expect(get('/private')).rejects.toBeTruthy();
    expect(seen).toHaveBeenCalledWith('ended', undefined);
    expect(getAccessToken()).toBeNull();
    stop();
  });

  it('keeps the session when the refresh fails for a passing reason', async () => {
    setAccessToken('old');
    mockApi((call) => (call.url.endsWith('/auth/refresh') ? refused(503, 'Unavailable') : refused(401, 'Expired', { code: 'TOKEN_INVALID' })));
    const { seen, stop } = watch();
    await expect(get('/private')).rejects.toBeTruthy();
    expect(seen).not.toHaveBeenCalledWith('ended', undefined);
    expect(getAccessToken()).toBe('old');
    stop();
  });

  it.each([['SESSION_ENDED', 401, 'ended'], ['PASSWORD_CHANGE_REQUIRED', 403, 'password-change'], ['TWO_FACTOR_REQUIRED', 403, 'two-factor']])('announces %s', async (code, status, event) => {
    mockApi(() => refused(status, 'Stop', { code }));
    const { seen, stop } = watch();
    await expect(get('/private')).rejects.toBeTruthy();
    expect(seen).toHaveBeenCalledWith(event, undefined);
    stop();
  });

  it('reads the error code from a refused file download', async () => {
    const body = new Blob([JSON.stringify({ success: false, message: 'Turn on two-factor first', code: 'TWO_FACTOR_REQUIRED' })], { type: 'application/json' });
    mockApi(() => ({ status: 403, body }));
    const { seen, stop } = watch();
    const error = await api.get('/file', { responseType: 'blob' }).catch((e) => e);
    expect(readError(error).message).toBe('Turn on two-factor first');
    expect(seen).toHaveBeenCalledWith('two-factor', undefined);
    stop();
  });
});

describe('readError', () => {
  const failure = (status, data) => ({ response: { status, data } });

  it('passes on the server message and field errors', () => {
    expect(readError(failure(422, { message: 'Check the form', errors: [{ field: 'email', message: 'Taken' }], code: 'X' })))
      .toEqual({ message: 'Check the form', fields: [{ field: 'email', message: 'Taken' }], status: 422, code: 'X' });
  });

  it('explains failures that carry no message', () => {
    expect(readError(failure(429, '')).message).toMatch(/Too many requests/);
    expect(readError(failure(502, '<html>')).message).toMatch(/could not complete/);
    expect(readError({ request: {} }).message).toMatch(/could not reach the server/);
  });
});

describe('multipart bodies', () => {
  it('skips empty values, encodes objects and attaches files', () => {
    const file = new File(['x'], 'proof.png', { type: 'image/png' });
    const data = toFormData({ name: 'A', empty: '', missing: undefined, nothing: null, flag: false, tags: ['a', 'b'] }, { screenshot: file, none: null });
    expect([...data.keys()]).toEqual(['name', 'flag', 'tags', 'screenshot']);
    expect(data.get('flag')).toBe('false');
    expect(data.get('tags')).toBe('["a","b"]');
    expect(data.get('screenshot').name).toBe('proof.png');
  });
});
