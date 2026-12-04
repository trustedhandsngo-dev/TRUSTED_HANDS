import { useCallback, useEffect, useState } from 'react';
import { readError, request } from '@/services/api';

/**
 * Loads one API resource and cancels the request if the screen changes. Previous results stay
 * visible while new parameters load, so filtering does not flash the page.
 */
export function useApi(url, { params, enabled = true } = {}) {
  const active = Boolean(url) && enabled;
  const [version, setVersion] = useState(0);
  const key = active ? `${url}|${JSON.stringify(params ?? {})}` : '';
  const [state, setState] = useState({ key: '', version: -1, data: null, meta: null, error: null });

  useEffect(() => {
    if (!key) return undefined;
    const controller = new AbortController();
    const separator = key.indexOf('|');
    request({ url: key.slice(0, separator), params: JSON.parse(key.slice(separator + 1)), signal: controller.signal })
      .then((body) => setState({ key, version, data: body.data, meta: body.meta ?? null, error: null }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState((old) => ({ key, version, data: old.key === key ? old.data : null, meta: old.key === key ? old.meta : null, error: readError(error) }));
      });
    return () => controller.abort();
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((update) => setState((old) => ({ ...old, data: typeof update === 'function' ? update(old.data) : update })), []);
  const settled = state.key === key && state.version === version;
  // Results from a different endpoint are never shown under the current one.
  const sameEndpoint = state.key.split('|')[0] === key.split('|')[0];

  return {
    data: active && sameEndpoint ? state.data : null,
    meta: active && sameEndpoint ? state.meta : null,
    error: active && settled ? state.error : null,
    loading: active && !settled,
    reload,
    setData,
  };
}
