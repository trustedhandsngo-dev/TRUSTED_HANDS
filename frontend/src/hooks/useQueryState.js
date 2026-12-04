import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

/** Keeps list filters in the address bar so they survive refresh, sharing and the back button. */
export function useQueryState() {
  const [searchParams, setSearchParams] = useSearchParams();
  const values = useMemo(() => Object.fromEntries(searchParams), [searchParams]);
  const update = useCallback((changes) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value === '' || value === null || value === undefined) next.delete(key);
        else next.set(key, value);
      }
      if (!('page' in changes)) next.delete('page');
      return next;
    }, { replace: true, preventScrollReset: true });
  }, [setSearchParams]);
  const clear = useCallback(() => setSearchParams({}, { replace: true, preventScrollReset: true }), [setSearchParams]);
  return [values, update, clear];
}
