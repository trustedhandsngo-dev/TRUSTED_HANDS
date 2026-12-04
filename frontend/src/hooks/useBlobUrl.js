import { useEffect, useState } from 'react';
import { api, API_BASE } from '@/services/api';
import { fileUrl } from '@/services/files';

/** Fetches a protected file with the user's token and returns a temporary local address for it. */
export function useBlobUrl(path, enabled = true) {
  const [state, setState] = useState({ path: '', url: '', type: '', failed: false });
  useEffect(() => {
    if (!path || !enabled) return undefined;
    const controller = new AbortController();
    let created = '';
    const full = fileUrl(path);
    api.get(full.startsWith(API_BASE) ? full.slice(API_BASE.length) : full, { responseType: 'blob', signal: controller.signal, timeout: 120000 })
      .then((response) => {
        created = URL.createObjectURL(response.data);
        setState({ path, url: created, type: response.data.type, failed: false });
      })
      .catch(() => { if (!controller.signal.aborted) setState({ path, url: '', type: '', failed: true }); });
    return () => {
      controller.abort();
      if (created) URL.revokeObjectURL(created);
    };
  }, [path, enabled]);
  const current = state.path === path;
  return { url: current ? state.url : '', type: current ? state.type : '', failed: current && state.failed };
}
