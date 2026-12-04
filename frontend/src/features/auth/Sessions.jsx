import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { useApi } from '@/hooks/useApi';
import { api, readError } from '@/services/api';
import { logout } from '@/store/slices/authSlice';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Async } from '@/components/common/Feedback';
import { dateTime } from '@/utils/format';

const describe = (agent = '') => {
  const browser = /Edg\//.test(agent) ? 'Edge' : /Firefox\//.test(agent) ? 'Firefox' : /Chrome\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : 'Unknown browser';
  const system = /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Windows/.test(agent) ? 'Windows' : /Mac OS/.test(agent) ? 'macOS' : /Linux/.test(agent) ? 'Linux' : '';
  return [browser, system].filter(Boolean).join(' on ');
};

/** Devices currently signed in to this account. */
export function Sessions() {
  const dispatch = useDispatch();
  const state = useApi('/auth/sessions');
  const [confirm, setConfirm] = useState(false);
  const revoke = async (id) => {
    try {
      await api.delete(`/auth/sessions/${id}`);
      toast.success('Session ended');
      state.reload();
    } catch (error) {
      toast.error(readError(error).message);
    }
  };
  return (
    <div className="max-w-2xl">
      <Async state={state}>
        {(rows) => (
          <ul className="rule-list border-y border-line">
            {rows.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="min-w-0 text-sm"><strong className="block">{describe(s.userAgent)}{s.current ? ' (this device)' : ''}</strong><span className="text-muted">{s.ip}, last active {dateTime(s.lastActive)}</span></span>
                {!s.current && <Button variant="secondary" size="sm" onClick={() => revoke(s.id)} aria-label={`End session on ${describe(s.userAgent)}`}>End session</Button>}
              </li>
            ))}
          </ul>
        )}
      </Async>
      <Button variant="secondary" className="mt-4" onClick={() => setConfirm(true)}>Sign out on all devices</Button>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Sign out everywhere?" message="Every device, including this one, will need to sign in again." confirmLabel="Sign out everywhere"
        onConfirm={() => dispatch(logout({ everywhere: true })).unwrap()} />
    </div>
  );
}
