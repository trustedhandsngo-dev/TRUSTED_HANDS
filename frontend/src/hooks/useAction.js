import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api, readError } from '@/services/api';

/**
 * Runs one change at a time: reports the server's message, refreshes on success and ignores repeat
 * clicks while a request is in flight.
 */
export function useAction() {
  const [busy, setBusy] = useState('');
  const lock = useRef(false);
  const run = useCallback(async (key, config, { onDone, success } = {}) => {
    if (lock.current) return null;
    lock.current = true;
    setBusy(key);
    try {
      const response = await api({ timeout: 120000, ...config });
      toast.success(success ?? response.data.message);
      await onDone?.(response.data.data);
      return response.data;
    } catch (error) {
      const parsed = readError(error);
      toast.error(parsed.message, { description: parsed.fields[0]?.message });
      return null;
    } finally {
      lock.current = false;
      setBusy('');
    }
  }, []);
  return { busy, run };
}
