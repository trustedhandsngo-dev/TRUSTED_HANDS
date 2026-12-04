import { useState } from 'react';
import { Eye } from 'lucide-react';
import { toast } from 'sonner';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { Details } from '@/features/admin/AdminPage';
import { ExportButtons } from '@/features/admin/ExportButtons';
import { useOptions, yesNo } from '@/features/admin/options';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { useAction } from '@/hooks/useAction';
import { useQueryState } from '@/hooks/useQueryState';
import { request } from '@/services/api';
import { date, dateTime, plural } from '@/utils/format';
import { EVENT_ATTENDANCE, REGISTRATION_STATUS } from '@/constants';

const columns = [
  { key: 'participantName', label: 'Participant', sort: 'participantName', render: (r) => <Title title={r.participantName} detail={[r.email, r.phone].filter(Boolean).join(' · ')} sample={r.isSample} /> },
  { key: 'event', label: 'Event', render: (r) => r.event?.title ?? 'Removed event' },
  { key: 'registrationDate', label: 'Registered', sort: 'registrationDate', render: (r) => date(r.registrationDate) },
  { key: 'registrationStatus', label: 'Registration', render: (r) => <StatusBadge status={r.registrationStatus} /> },
  { key: 'attendanceStatus', label: 'Attendance', render: (r) => <StatusBadge status={r.attendanceStatus} /> },
  { key: 'feedback', label: 'Feedback', render: (r) => (r.feedback?.rating ? `${r.feedback.rating} of 5${r.feedback.published ? ', shown publicly' : ''}` : '—') },
];

export default function RegistrationsPage() {
  const { can } = useAuth();
  const manage = can('registrations.manage');
  const events = useOptions('/events/manage', { enabled: can('events.view') });
  const [values] = useQueryState();
  const [ids, setIds] = useState([]);
  const [viewing, setViewing] = useState(null);
  const [changing, setChanging] = useState(null);
  const [version, setVersion] = useState(0);
  const { busy, run } = useAction();
  const done = () => { setVersion((v) => v + 1); setIds([]); };

  const mark = (attendanceStatus) => run(attendanceStatus, { method: 'post', url: '/event-registrations/manage/attendance', data: { ids, attendanceStatus } }, { onDone: done });
  const publish = (row, feedbackPublished) => run('feedback', { method: 'patch', url: `/event-registrations/manage/${row._id}`, data: { feedbackPublished } }, { onDone: () => { done(); setViewing(null); } });

  return (
    <>
      <ResourcePage refreshToken={version} title="Event registrations" description="Check people in, manage cancellations and read feedback." endpoint="/event-registrations/manage" noun="registration" columns={columns} dated={false}
        canDelete={false} defaultSort="-registrationDate" rowName={(r) => r.participantName}
        filters={[
          { name: 'event', label: 'Event', options: events },
          { name: 'registrationStatus', label: 'Registration', options: REGISTRATION_STATUS },
          { name: 'attendanceStatus', label: 'Attendance', options: EVENT_ATTENDANCE },
          { name: 'hasFeedback', label: 'Feedback', options: yesNo('With feedback', 'Without feedback') },
        ]}
        actions={<ExportButtons report="registrations" filters={values} />}
        selection={manage ? { ids, onChange: setIds, label: (r) => r.participantName } : undefined}
        toolbar={manage && ids.length > 0 && (
          <>
            <span className="self-center text-sm font-semibold" aria-live="polite">{plural(ids.length, 'person', 'people')} selected</span>
            {EVENT_ATTENDANCE.map((status) => <Button key={status} variant="secondary" size="sm" loading={busy === status} onClick={() => mark(status)}>Mark {status.toLowerCase()}</Button>)}
          </>
        )}
        rowActions={(row) => (
          <>
            <Button variant="secondary" size="sm" icon={Eye} onClick={() => setViewing(row)} aria-label={`Details for ${row.participantName}`}>Details</Button>
            {manage && <Button variant="ghost" size="sm" className={row.registrationStatus === 'Confirmed' ? 'text-danger' : ''} onClick={() => setChanging(row)}>{row.registrationStatus === 'Confirmed' ? 'Cancel' : 'Restore'}</Button>}
          </>
        )} />
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.participantName ?? ''} description={viewing?.event?.title}>
        {viewing && (
          <div className="space-y-4">
            <Details rows={[
              ['Email', viewing.email], ['Phone', viewing.phone], ['Registered', dateTime(viewing.registrationDate)], ['Registration', viewing.registrationStatus],
              ['Attendance', viewing.attendanceStatus], ['Notes', viewing.notes], ['Rating', viewing.feedback?.rating && `${viewing.feedback.rating} of 5`], ['Comment', viewing.feedback?.comment],
            ]} />
            {manage && viewing.feedback?.rating && (
              <Button variant="secondary" size="sm" loading={busy === 'feedback'} onClick={() => publish(viewing, !viewing.feedback.published)}>{viewing.feedback.published ? 'Hide this feedback from the website' : 'Show this feedback on the website'}</Button>
            )}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(changing)} onClose={() => setChanging(null)}
        title={changing?.registrationStatus === 'Confirmed' ? 'Cancel registration?' : 'Restore registration?'} confirmLabel={changing?.registrationStatus === 'Confirmed' ? 'Cancel registration' : 'Restore'} danger={changing?.registrationStatus === 'Confirmed'}
        message={changing?.registrationStatus === 'Confirmed' ? <>The place held by <strong>{changing?.participantName}</strong> will be released.</> : <><strong>{changing?.participantName}</strong> will be confirmed again if a place is free.</>}
        onConfirm={async () => {
          const response = await request({ method: 'patch', url: `/event-registrations/manage/${changing._id}`, data: { registrationStatus: changing.registrationStatus === 'Confirmed' ? 'Cancelled' : 'Confirmed' } });
          toast.success(response.message);
          done();
        }} />
    </>
  );
}
