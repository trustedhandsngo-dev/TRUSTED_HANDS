import { useState } from 'react';
import { Eye } from 'lucide-react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { TaskReview } from '@/features/admin/volunteers/TaskReview';
import { useCampaignSource, useOptions } from '@/features/admin/options';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { date } from '@/utils/format';
import { TASK_STATUS } from '@/constants';

const overdue = (t) => t.dueDate && !['Completed', 'Cancelled'].includes(t.status) && new Date(t.dueDate).getTime() + 86400000 < Date.now();

const columns = [
  { key: 'title', label: 'Task', sort: 'title', render: (r) => <Title title={r.title} detail={r.campaign?.title ?? r.event?.title ?? r.location} sample={r.isSample} /> },
  { key: 'assignedVolunteers', label: 'Assigned to', render: (r) => r.assignedVolunteers.map((v) => v.fullName).join(', ') || '—' },
  { key: 'dueDate', label: 'Due', sort: 'dueDate', render: (r) => <>{date(r.dueDate)}{overdue(r) && <span className="block text-xs font-semibold text-danger">Overdue</span>}</> },
  { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
];

export default function TasksAdminPage() {
  const { can } = useAuth();
  const campaignSource = useCampaignSource();
  const campaigns = useOptions(campaignSource);
  const volunteers = useOptions('/volunteers/manage/options', { enabled: can('tasks.manage', 'attendance.manage', 'volunteers.view') });
  const [reviewing, setReviewing] = useState(null);
  const [version, setVersion] = useState(0);
  const fields = [
    { name: 'title', label: 'Title', required: true, minLength: 3, maxLength: 180, span: 2 },
    { name: 'description', label: 'What needs doing', type: 'textarea', maxLength: 5000 },
    { name: 'assignedVolunteers', label: 'Volunteers', type: 'multirelation', source: '/volunteers/manage/options', required: true },
    { name: 'startDate', label: 'Start date', type: 'date' },
    { name: 'dueDate', label: 'Due date', type: 'date' },
    { name: 'location', label: 'Location', maxLength: 250, span: 2 },
    { name: 'campaign', label: 'Campaign', type: 'relation', source: campaignSource },
    ...(can('events.view') ? [{ name: 'event', label: 'Event', type: 'relation', source: '/events/manage' }] : []),
    { name: 'status', label: 'Status', type: 'select', options: TASK_STATUS, default: 'Assigned' },
    { name: 'reviewNotes', label: 'Review notes', type: 'textarea', rows: 2, maxLength: 2000, hint: 'Volunteers can read these.' },
  ];
  return (
    <>
      <ResourcePage title="Volunteer tasks" description="Assign work and review what volunteers submit." endpoint="/volunteer-tasks/manage" noun="task" permission="tasks.manage" columns={columns} fields={fields}
        dated defaultSort="-createdAt" refreshToken={version} deleteMessage={(r) => <><strong>{r.title}</strong> will be deleted. Tasks with submitted work cannot be deleted; cancel them instead.</>}
        filters={[{ name: 'status', label: 'Status', options: TASK_STATUS }, { name: 'campaign', label: 'Campaign', options: campaigns }, { name: 'assignedVolunteers', label: 'Volunteer', options: volunteers }]}
        rowActions={(row) => <Button variant={row.status === 'Submitted' ? 'primary' : 'ghost'} size="sm" icon={Eye} onClick={() => setReviewing(row)} aria-label={`${row.status === 'Submitted' ? 'Review' : 'Open'} ${row.title}`}>{row.status === 'Submitted' ? 'Review' : 'Open'}</Button>} />
      <Modal open={Boolean(reviewing)} onClose={() => setReviewing(null)} title={reviewing?.title ?? ''} side="right" size="lg">
        {reviewing && <TaskReview id={reviewing._id} onChanged={() => setVersion((v) => v + 1)} />}
      </Modal>
    </>
  );
}
