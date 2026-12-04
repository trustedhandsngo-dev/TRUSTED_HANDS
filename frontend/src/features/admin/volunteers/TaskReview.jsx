import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { Details } from '@/features/admin/AdminPage';
import { SecureFile } from '@/features/admin/SecureFile';
import { Async, LoadingSkeleton } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { fetchNotifications } from '@/store/slices/notificationSlice';
import { request } from '@/services/api';
import { date, dateTime } from '@/utils/format';

const DECISIONS = {
  Completed: { title: 'Mark as completed?', label: 'Mark completed', note: { label: 'Note to the volunteers', required: false }, message: 'The task counts as completed work for everyone assigned.' },
  'In Progress': { title: 'Send back for more work?', label: 'Send back', note: { label: 'What still needs doing?', required: true, minLength: 5 }, message: 'The volunteers see your note and can submit again.' },
};

export function TaskReview({ id, onChanged }) {
  const state = useApi(`/volunteer-tasks/manage/${id}`);
  const { can } = useAuth();
  const dispatch = useDispatch();
  const [decision, setDecision] = useState(null);
  const config = decision && DECISIONS[decision];
  return (
    <Async state={state} skeleton={<LoadingSkeleton count={8} />}>
      {(task) => (
        <div className="space-y-5">
          <StatusBadge status={task.status} />
          <Details rows={[
            ['Description', task.description], ['Assigned to', task.assignedVolunteers.map((v) => v.fullName).join(', ')], ['Campaign', task.campaign?.title], ['Event', task.event?.title],
            ['Location', task.location], ['Starts', task.startDate && date(task.startDate)], ['Due', task.dueDate && date(task.dueDate)], ['Review notes', task.reviewNotes],
          ]} />
          <section>
            <h3 className="mb-2 text-base">Submitted work</h3>
            {task.submissions.length ? (
              <ul className="rule-list">
                {[...task.submissions].reverse().map((s, index) => (
                  <li key={s._id ?? index} className="space-y-2 py-3 text-sm">
                    <p><strong>{s.volunteer?.fullName ?? 'Volunteer'}</strong> <span className="text-muted">{dateTime(s.submittedAt)}</span></p>
                    <p className="break-words whitespace-pre-line">{s.notes}</p>
                    {s.proof && <SecureFile media={s.proof} label="task proof" />}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">Nothing has been submitted yet.</p>}
          </section>
          {can('tasks.manage') && task.status === 'Submitted' && (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setDecision('Completed')}>Mark completed</Button>
              <Button variant="secondary" onClick={() => setDecision('In Progress')}>Send back</Button>
            </div>
          )}
          <section>
            <h3 className="mb-2 text-base">History</h3>
            <ul className="rule-list text-sm">
              {task.history.map((h, index) => <li key={h._id ?? index} className="py-2"><strong>{h.status}</strong> <span className="text-muted">{dateTime(h.at)}{h.by?.name && ` · ${h.by.name}`}</span>{h.note && <p>{h.note}</p>}</li>)}
            </ul>
          </section>
          <ConfirmDialog open={Boolean(decision)} onClose={() => setDecision(null)} title={config?.title ?? ''} confirmLabel={config?.label} reason={config?.note} message={config?.message}
            onConfirm={async ({ reason }) => {
              const response = await request({ method: 'patch', url: `/volunteer-tasks/manage/${id}`, data: { status: decision, reviewNotes: reason } });
              toast.success(response.message);
              state.reload();
              onChanged();
              dispatch(fetchNotifications());
            }} />
        </div>
      )}
    </Async>
  );
}
