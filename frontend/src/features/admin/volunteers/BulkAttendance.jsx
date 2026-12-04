import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/common/Button';
import { Async, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { SelectField, TextField } from '@/components/forms/Fields';
import { useOptions } from '@/features/admin/options';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { readError, request } from '@/services/api';
import { toDateInput } from '@/utils/format';
import { ATTENDANCE_STATUS } from '@/constants';

/** One date and activity, many volunteers. Only people given a status are saved. */
export function BulkAttendance({ initialEvent = '', onSaved, onCancel }) {
  const { can } = useAuth();
  const [event, setEvent] = useState(initialEvent);
  const [task, setTask] = useState('');
  const [day, setDay] = useState(() => toDateInput(new Date()));
  const [marks, setMarks] = useState({});
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const events = useOptions('/events/manage', { enabled: can('events.view') });
  const tasks = useOptions('/volunteer-tasks/manage', { enabled: can('tasks.view') });
  const volunteers = useApi('/volunteers/manage/options');
  const chosen = Object.entries(marks).filter(([, status]) => status);

  const markAll = (list, status) => setMarks((old) => ({ ...old, ...Object.fromEntries(list.map((v) => [v._id, status])) }));
  const save = async (submit) => {
    submit.preventDefault();
    if (busy) return;
    if (!day) { setError('Choose the date'); return; }
    if (!chosen.length) { setError('Give at least one volunteer a status'); return; }
    setBusy(true);
    setError('');
    try {
      const response = await request({ method: 'post', url: '/attendance/manage/bulk', data: { date: day, ...(event && { event }), ...(task && { task }), entries: chosen.map(([volunteer, status]) => ({ volunteer, status })) } });
      toast.success(response.message);
      onSaved();
    } catch (failure) {
      const parsed = readError(failure);
      setError(parsed.fields[0]?.message ?? parsed.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Date" type="date" required registration={{ value: day, onChange: (e) => setDay(e.target.value) }} />
        {can('events.view') && <SelectField label="Event" placeholder="None" options={events} registration={{ value: event, onChange: (e) => setEvent(e.target.value) }} />}
        {can('tasks.view') && <SelectField label="Task" placeholder="None" options={tasks} registration={{ value: task, onChange: (e) => setTask(e.target.value) }} />}
      </div>
      <Async state={volunteers} skeleton={<LoadingSkeleton variant="rows" />} empty={<Notice>There are no active volunteers.</Notice>}>
        {(list) => {
          const shown = list.filter((v) => v.fullName.toLowerCase().includes(filter.toLowerCase()));
          return (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <input type="search" className="input max-w-xs" aria-label="Filter volunteers" placeholder="Filter by name" value={filter} onChange={(e) => setFilter(e.target.value)} />
                <Button variant="secondary" size="sm" onClick={() => markAll(shown, 'Present')}>Mark shown as present</Button>
                <Button variant="ghost" size="sm" onClick={() => setMarks({})}>Clear</Button>
              </div>
              <ul className="rule-list max-h-[45vh] overflow-y-auto rounded-brand border border-line px-3">
                {shown.map((v) => (
                  <li key={v._id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0 break-words">{v.fullName}</span>
                    <select className="input !w-36" aria-label={`Status for ${v.fullName}`} value={marks[v._id] ?? ''} onChange={(e) => setMarks((old) => ({ ...old, [v._id]: e.target.value }))}>
                      <option value="">Not marked</option>
                      {ATTENDANCE_STATUS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </li>
                ))}
              </ul>
            </>
          );
        }}
      </Async>
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="submit" loading={busy}>Save attendance ({chosen.length})</Button>
      </div>
    </form>
  );
}
