import { useState } from 'react';
import { History, ListChecks } from 'lucide-react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { ExportButtons } from '@/features/admin/ExportButtons';
import { BulkAttendance } from '@/features/admin/volunteers/BulkAttendance';
import { useOptions } from '@/features/admin/options';
import { Button, ButtonLink } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { date, time } from '@/utils/format';
import { ATTENDANCE_STATUS } from '@/constants';

const columns = [
  { key: 'date', label: 'Date', sort: 'date', render: (r) => date(r.date) },
  { key: 'volunteer', label: 'Volunteer', render: (r) => <span className="font-semibold">{r.volunteer?.fullName ?? 'Removed'}</span> },
  { key: 'activity', label: 'Event or task', render: (r) => r.event?.title ?? r.task?.title ?? '—' },
  { key: 'times', label: 'Check-in and out', render: (r) => [time(r.checkInTime), time(r.checkOutTime)].filter(Boolean).join(' to ') || '—' },
  { key: 'status', label: 'Status', sort: 'status', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'markedBy', label: 'Last changed by', render: (r) => <>{r.markedBy?.name ?? '—'}<span className="block text-xs text-muted">{date(r.updatedAt)}</span></> },
];

export default function AttendancePage() {
  const { can } = useAuth();
  const [values] = useQueryState();
  const volunteers = useOptions('/volunteers/manage/options', { enabled: can('tasks.manage', 'attendance.manage', 'volunteers.view') });
  const events = useOptions('/events/manage', { enabled: can('events.view') });
  const [bulk, setBulk] = useState(false);
  const [version, setVersion] = useState(0);
  const fields = [
    { name: 'volunteer', label: 'Volunteer', type: 'relation', source: '/volunteers/manage/options', required: true },
    { name: 'date', label: 'Date', type: 'date', required: true },
    ...(can('events.view') ? [{ name: 'event', label: 'Event', type: 'relation', source: '/events/manage' }] : []),
    ...(can('tasks.view') ? [{ name: 'task', label: 'Task', type: 'relation', source: '/volunteer-tasks/manage' }] : []),
    { name: 'checkInTime', label: 'Check-in', type: 'datetime' },
    { name: 'checkOutTime', label: 'Check-out', type: 'datetime' },
    { name: 'status', label: 'Status', type: 'select', options: ATTENDANCE_STATUS, required: true, default: 'Present' },
    { name: 'notes', label: 'Notes', type: 'textarea', rows: 2, maxLength: 1000 },
  ];
  return (
    <>
      <ResourcePage title="Attendance" description="Every change is recorded in the audit log." endpoint="/attendance/manage" noun="attendance record" permission="attendance.manage" columns={columns} fields={fields}
        search={false} dated defaultSort="-date" refreshToken={version} createLabel="Add record" rowName={(r) => `${r.volunteer?.fullName ?? 'record'} on ${date(r.date)}`}
        filters={[{ name: 'volunteer', label: 'Volunteer', options: volunteers }, { name: 'event', label: 'Event', options: events }, { name: 'status', label: 'Status', options: ATTENDANCE_STATUS }]}
        actions={<>
          <ExportButtons report="attendance" filters={values} />
          {can('audit.view') && <ButtonLink size="sm" variant="ghost" icon={History} to="/admin/audit-logs?resource=attendance">Change history</ButtonLink>}
        </>}
        toolbar={can('attendance.manage') && <Button variant="secondary" icon={ListChecks} onClick={() => setBulk(true)}>Mark a group</Button>} />
      <Modal open={bulk} onClose={() => setBulk(false)} title="Mark attendance for a group" description="Saving again for the same day and activity updates the earlier entries." side="right" size="lg" dismissible={false}>
        {bulk && <BulkAttendance initialEvent={values.event ?? ''} onCancel={() => setBulk(false)} onSaved={() => { setBulk(false); setVersion((v) => v + 1); }} />}
      </Modal>
    </>
  );
}
