import { useState } from 'react';
import { toast } from 'sonner';
import { Download, Play, Send } from 'lucide-react';
import { useVolunteer } from '@/features/volunteers/useVolunteer';
import { api, readError } from '@/services/api';
import { downloadFile } from '@/services/files';
import { EmptyState, Notice } from '@/components/common/Feedback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { FileField, TextAreaField } from '@/components/forms/Fields';
import { useFileInput } from '@/components/forms/useFileInput';
import { date, dateTime } from '@/utils/format';
import { DOCUMENT_TYPES, MB } from '@/utils/validation';
import { toFormData } from '@/utils/forms';

const proofRules = { types: DOCUMENT_TYPES, maxBytes: 5 * MB };

function SubmitForm({ task, onDone }) {
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const proof = useFileInput(proofRules);
  const send = async (event) => {
    event.preventDefault();
    if (notes.trim().length < 5) { setError('Describe what you did, in at least 5 characters'); return; }
    if (proof.error) return;
    setBusy(true);
    setError('');
    try {
      const response = await api.post(`/volunteers/me/tasks/${task._id}/submit`, toFormData({ notes: notes.trim() }, { proof: proof.file }), { timeout: 90000 });
      toast.success(response.data.message);
      onDone();
    } catch (failure) {
      const parsed = readError(failure);
      setError(parsed.fields[0]?.message ?? parsed.message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={send} noValidate className="space-y-4">
      <TextAreaField label="What did you complete?" required rows={5} maxLength={3000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <FileField label="Proof" accept=".jpg,.jpeg,.png,.webp,.pdf" inputKey={proof.key} onSelect={proof.select} error={proof.error} hint="Optional. A photo or PDF up to 5 MB." />
      {error && <Notice tone="danger">{error}</Notice>}
      <Button type="submit" loading={busy}>Submit task</Button>
    </form>
  );
}

export default function TasksPage() {
  const { data, reload } = useVolunteer();
  const [submitting, setSubmitting] = useState(null);
  const [busy, setBusy] = useState('');
  const start = async (task) => {
    setBusy(task._id);
    try {
      toast.success((await api.post(`/volunteers/me/tasks/${task._id}/start`)).data.message);
      await reload();
    } catch (error) {
      toast.error(readError(error).message);
    } finally {
      setBusy('');
    }
  };
  const download = (media) => downloadFile(media.url, media.originalName).catch((e) => toast.error(readError(e).message));

  return (
    <>
      <h2 className="mb-4 text-xl">My tasks</h2>
      {data.tasks.length === 0 ? <EmptyState title="No tasks yet" message="Tasks assigned to you will appear here." /> : (
        <ul className="space-y-4">
          {data.tasks.map((task) => {
            const open = !['Completed', 'Cancelled'].includes(task.status);
            return (
              <li key={task._id} className="panel p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2"><h3>{task.title}</h3><StatusBadge status={task.status} /></div>
                {task.description && <p className="mt-2 text-sm whitespace-pre-line">{task.description}</p>}
                <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                  <span>Start: {date(task.startDate, 'not set')}</span><span>Due: {date(task.dueDate, 'not set')}</span>
                  {task.location && <span>Place: {task.location}</span>}
                  {task.campaign && <span>Campaign: {task.campaign.title}</span>}
                  {task.event && <span>Event: {task.event.title}</span>}
                </p>
                {task.reviewNotes && <Notice className="mt-3" title="Note from the coordinator">{task.reviewNotes}</Notice>}
                {task.submissions?.length > 0 && (
                  <ul className="mt-3 rule-list border-y border-line text-sm">
                    {task.submissions.map((s) => (
                      <li key={s._id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className="min-w-0"><span className="block text-[0.8125rem] text-muted">Submitted {dateTime(s.submittedAt)}</span><span className="whitespace-pre-line">{s.notes}</span></span>
                        {s.proof && <Button variant="secondary" size="sm" icon={Download} onClick={() => download(s.proof)}>Proof</Button>}
                      </li>
                    ))}
                  </ul>
                )}
                {open && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {task.status === 'Assigned' && <Button variant="secondary" size="sm" icon={Play} loading={busy === task._id} onClick={() => start(task)} aria-label={`Start ${task.title}`}>Start task</Button>}
                    <Button size="sm" icon={Send} onClick={() => setSubmitting(task)} aria-label={`Submit ${task.title}`}>{task.status === 'Submitted' ? 'Submit again' : 'Submit work'}</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Modal open={Boolean(submitting)} onClose={() => setSubmitting(null)} title={`Submit: ${submitting?.title ?? ''}`}>
        {submitting && <SubmitForm key={submitting._id} task={submitting} onDone={() => { setSubmitting(null); reload(); }} />}
      </Modal>
    </>
  );
}
