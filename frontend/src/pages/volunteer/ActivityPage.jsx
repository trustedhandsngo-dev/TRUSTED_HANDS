import { useVolunteer } from '@/features/volunteers/useVolunteer';
import { EmptyState } from '@/components/common/Feedback';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { date, time } from '@/utils/format';
import { Section } from './OverviewPage';

const ATTENDANCE_COLUMNS = [
  { key: 'date', label: 'Date', render: (a) => date(a.date) },
  { key: 'activity', label: 'Activity', render: (a) => a.event?.title ?? a.task?.title ?? 'Volunteer activity' },
  { key: 'in', label: 'In', render: (a) => time(a.checkInTime) || '—' },
  { key: 'out', label: 'Out', render: (a) => time(a.checkOutTime) || '—' },
  { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
];

export default function ActivityPage() {
  const { data } = useVolunteer();
  const completed = data.tasks.filter((t) => t.status === 'Completed');
  return (
    <>
      <Section title="Attendance history">
        {data.attendance.length ? (
          <DataTable caption="Attendance history" rows={data.attendance} columns={ATTENDANCE_COLUMNS} />
        ) : <EmptyState title="No attendance recorded yet" />}
      </Section>
      <Section title="Completed activities">
        {completed.length ? <ul className="rule-list border-y border-line">{completed.map((t) => <li key={t._id} className="py-3"><strong className="block">{t.title}</strong><span className="text-sm text-muted">Completed {date(t.completedAt)}</span></li>)}</ul>
          : <EmptyState title="No completed tasks yet" />}
      </Section>
      <Section title="Participation history">
        {data.history.length ? (
          <ol className="space-y-4 border-l-3 border-secondary/30 pl-4">
            {data.history.map((h, i) => <li key={`${h.type}-${h.title}-${i}`}><p className="font-semibold">{h.title}</p><p className="text-sm text-muted">{h.type}, {date(h.date)}</p></li>)}
          </ol>
        ) : <EmptyState title="Your participation will build up here" />}
      </Section>
    </>
  );
}
