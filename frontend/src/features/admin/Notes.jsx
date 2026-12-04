import { useId, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { readError, request } from '@/services/api';
import { dateTime } from '@/utils/format';

export function Notes({ notes = [] }) {
  if (!notes.length) return <p className="mb-3 text-sm text-muted">No notes yet.</p>;
  return (
    <ul className="rule-list mb-3 text-sm">
      {notes.map((note, index) => (
        <li key={note._id ?? index} className="py-2">
          <p className="break-words whitespace-pre-line">{note.note}</p>
          <p className="text-xs text-muted">{note.by?.name ?? 'Staff'} · {dateTime(note.at ?? note.createdAt)}</p>
        </li>
      ))}
    </ul>
  );
}

export function NoteForm({ url, onSaved, label = 'Add a note', field = 'note', button = 'Add note', minLength = 1, hint }) {
  const id = useId();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (text.trim().length < minLength) { setError(minLength > 1 ? `Write at least ${minLength} characters` : 'Write something first'); return; }
    setBusy(true);
    setError('');
    try {
      const response = await request({ method: 'post', url, data: { [field]: text.trim() } });
      toast.success(response.message);
      setText('');
      onSaved?.();
    } catch (failure) {
      const parsed = readError(failure);
      setError(parsed.fields[0]?.message ?? parsed.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <label htmlFor={id} className="label">{label}</label>
      <textarea id={id} className="input" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
      {hint && <p className="hint">{hint}</p>}
      {error && <Notice tone="danger">{error}</Notice>}
      <Button type="submit" variant="secondary" size="sm" loading={busy}>{button}</Button>
    </form>
  );
}
