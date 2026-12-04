import { Link } from 'react-router';
import { useVolunteer } from '@/features/volunteers/useVolunteer';
import { EmptyState } from '@/components/common/Feedback';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ButtonLink } from '@/components/common/Button';
import { dateTime } from '@/utils/format';
import { Section } from './OverviewPage';

const REGISTRATION_COLUMNS = [
  { key: 'event', label: 'Event', render: (r) => (r.event ? <Link className="link" to={`/events/${r.event.slug}`}>{r.event.title}</Link> : 'Removed event') },
  { key: 'date', label: 'Date', render: (r) => dateTime(r.event?.startDate) },
  { key: 'registration', label: 'Registration', render: (r) => <StatusBadge status={r.registrationStatus} /> },
  { key: 'attendance', label: 'Attendance', render: (r) => <StatusBadge status={r.attendanceStatus} /> },
];

export default function VolunteerEventsPage() {
  const { data } = useVolunteer();
  const registered = new Set(data.registrations.filter((r) => r.registrationStatus === 'Confirmed').map((r) => r.event?._id));
  return (
    <>
      <Section title="Upcoming events">
        {data.upcomingEvents.length ? (
          <ul className="rule-list border-y border-line">
            {data.upcomingEvents.map((e) => (
              <li key={e._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="min-w-0"><Link to={`/events/${e.slug}`} className="link">{e.title}</Link><span className="block text-sm text-muted">{dateTime(e.startDate)}, {e.location}</span></span>
                {registered.has(e._id) ? <StatusBadge status="Confirmed">Registered</StatusBadge> : <ButtonLink size="sm" variant="secondary" to={`/events/${e.slug}#register`} aria-label={`Register for ${e.title}`}>Register</ButtonLink>}
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No upcoming events" />}
      </Section>
      <Section title="My registrations">
        {!data.emailVerified && <p className="mb-3 text-sm text-muted">Confirm your email address to see registrations made with it before you signed in.</p>}
        {data.registrations.length ? (
          <DataTable caption="My registrations" rows={data.registrations} columns={REGISTRATION_COLUMNS} />
        ) : <EmptyState title="No registrations yet" />}
      </Section>
    </>
  );
}
