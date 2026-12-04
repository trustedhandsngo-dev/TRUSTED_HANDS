import { useId, useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Notice } from './Feedback';
import { readError } from '@/services/api';

function Body({ message, confirmLabel, danger, reason, acknowledge, onConfirm, onClose, busy, setBusy }) {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');
  const id = useId();
  const minimum = reason?.minLength ?? (reason?.required ? 1 : 0);
  const ready = (!acknowledge || checked) && text.trim().length >= minimum;

  const submit = async (event) => {
    event.preventDefault();
    if (busy || !ready) return;
    setBusy(true);
    setError('');
    try {
      await onConfirm({ reason: text.trim() });
      setBusy(false);
      onClose();
    } catch (failure) {
      setBusy(false);
      const parsed = readError(failure);
      setError(parsed.fields[0]?.message ?? parsed.message);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="text-sm">{message}</div>
      {reason && (
        <div>
          <label htmlFor={id} className="label">{reason.label ?? 'Reason'}{minimum > 0 && <span className="text-danger" aria-hidden="true"> *</span>}</label>
          <textarea id={id} className="input" rows={3} value={text} onChange={(e) => setText(e.target.value)} required={minimum > 0} maxLength={1000} />
          {minimum > 1 && <p className="hint">At least {minimum} characters.</p>}
        </div>
      )}
      {acknowledge && (
        <label className="flex gap-3 text-sm">
          <input type="checkbox" className="check" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          <span>{acknowledge}</span>
        </label>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <Button variant="secondary" onClick={onClose} disabled={busy}>Keep as it is</Button>
        <Button type="submit" variant={danger ? 'danger' : 'primary'} loading={busy} disabled={!ready}>{confirmLabel}</Button>
      </div>
    </form>
  );
}

/** Asks before an action that matters. Optionally collects a reason or an explicit acknowledgement. */
export function ConfirmDialog({ open, onClose, title, message, confirmLabel = 'Confirm', danger = false, reason, acknowledge, onConfirm }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={title} size="sm" dismissible={!busy}>
      {open && <Body {...{ message, confirmLabel, danger, reason, acknowledge, onConfirm, onClose, busy, setBusy }} />}
    </Modal>
  );
}
