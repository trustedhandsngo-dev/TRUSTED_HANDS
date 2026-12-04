import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { api, readError } from '@/services/api';
import { userUpdated } from '@/store/slices/authSlice';
import { useAuth } from '@/hooks/useAuth';
import { PasswordField, TextField } from '@/components/forms/Fields';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { saveBlob } from '@/services/files';

function RecoveryCodes({ codes, onDone }) {
  const download = () => saveBlob(new Blob([`${codes.join('\n')}\n`], { type: 'text/plain' }), 'recovery-codes.txt');
  return (
    <div className="space-y-3">
      <Notice tone="warning" title="Save these recovery codes now">Each code works once if you lose your authenticator. They are not shown again.</Notice>
      <ul className="grid grid-cols-2 gap-2 rounded-brand bg-tint p-3 font-mono text-sm">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={download}>Download codes</Button>
        <Button size="sm" onClick={onDone}>I have saved them</Button>
      </div>
    </div>
  );
}

/** Turns two-factor authentication on or off and renews recovery codes. */
export function TwoFactorPanel() {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState(null);
  const [pendingUser, setPendingUser] = useState(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const run = async (name, url, body, after) => {
    setBusy(name);
    setError('');
    try {
      const response = await api.post(url, body);
      setPassword('');
      setCode('');
      after(response.data);
    } catch (failure) {
      const parsed = readError(failure);
      setError(parsed.fields[0]?.message ?? parsed.message);
    } finally {
      setBusy('');
    }
  };
  // The account is updated only after the codes are acknowledged, so a required-setup screen cannot hide them.
  const finish = () => { if (pendingUser) dispatch(userUpdated(pendingUser)); setCodes(null); setPendingUser(null); };

  if (codes) return <RecoveryCodes codes={codes} onDone={finish} />;

  return (
    <div className="max-w-md space-y-4">
      <p className="flex items-center gap-2 text-sm font-semibold">Two-factor authentication <StatusBadge status={user.twoFactorEnabled ? 'Active' : 'Inactive'}>{user.twoFactorEnabled ? 'On' : 'Off'}</StatusBadge></p>
      {error && <Notice tone="danger">{error}</Notice>}
      {!user.twoFactorEnabled && !setup && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run('setup', '/auth/2fa/setup', { password }, (r) => setSetup(r.data)); }}>
          <p className="text-sm text-muted">Adds a code from an authenticator app to your sign-in.</p>
          <PasswordField label="Your password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={busy === 'setup'} disabled={!password}>Set up two-factor</Button>
        </form>
      )}
      {!user.twoFactorEnabled && setup && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run('enable', '/auth/2fa/enable', { code: code.trim() }, (r) => { setSetup(null); setPendingUser(r.data.user); setCodes(r.data.recoveryCodes); }); }}>
          <p className="text-sm">Scan this code with your authenticator app, then enter the 6-digit code it shows.</p>
          <img src={setup.qr} alt="QR code for your authenticator app" width="200" height="200" className="rounded-brand border border-line bg-white" />
          <p className="text-sm text-muted">Cannot scan? Enter this key: <code className="font-semibold break-all text-ink">{setup.secret}</code></p>
          <TextField label="6-digit code" required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" loading={busy === 'enable'} disabled={code.trim().length !== 6}>Turn on</Button>
            <Button variant="ghost" onClick={() => setSetup(null)}>Cancel</Button>
          </div>
        </form>
      )}
      {user.twoFactorEnabled && (
        <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
          <p className="text-sm text-muted">To make a change, confirm your password and a current code.</p>
          <PasswordField label="Your password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <TextField label="Code or recovery code" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" loading={busy === 'codes'} disabled={!password || !code} onClick={() => run('codes', '/auth/2fa/recovery-codes', { password, code: code.trim() }, (r) => setCodes(r.data.recoveryCodes))}>New recovery codes</Button>
            <Button variant="danger" loading={busy === 'disable'} disabled={!password || !code} onClick={() => run('disable', '/auth/2fa/disable', { password, code: code.trim() }, (r) => { toast.success(r.message); dispatch(userUpdated(r.data.user)); })}>Turn off</Button>
          </div>
        </form>
      )}
    </div>
  );
}
