import { Link } from 'react-router';
import { useVolunteer } from '@/features/volunteers/useVolunteer';
import { EmptyState } from '@/components/common/Feedback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { date, dateTime, count } from '@/utils/format';

export const Section = ({ title, children, action }) => (
  <section className="mb-10">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl">{title}</h2>{action}</div>
    {children}
  </section>
);

export default function OverviewPage() {
  const { data } = useVolunteer();
  const { volunteer, tasks, attendance, upcomingEvents, announcements, application } = data;
  const open = tasks.filter((t) => !['Completed', 'Cancelled'].includes(t.status));
  const attended = attendance.filter((a) => ['Present', 'Late'].includes(a.status)).length;

  return (
    <>
      <dl className="mb-10 grid grid-cols-2 gap-5 md:grid-cols-4">
        {[['Open tasks', open.length, 'tasks'], ['Completed tasks', tasks.filter((t) => t.status === 'Completed').length, 'activity'], ['Times attended', attended, 'activity'], ['Certificates', volunteer.certificates.length, 'certificates']].map(([label, value, to]) => (
          <div key={label} className="flex flex-col-reverse border-l-3 border-accent pl-3">
            <dt className="text-sm text-muted"><Link to={`/volunteer/dashboard/${to}`} className="underline-offset-4 hover:underline">{label}</Link></dt>
            <dd className="font-display text-3xl font-bold">{count(value)}</dd>
          </div>
        ))}
      </dl>

      <Section title="Application">
        <p className="flex flex-wrap items-center gap-2 text-sm"><StatusBadge status={application?.status ?? 'Approved'} />{application?.approvedAt && <span className="text-muted">Approved on {date(application.approvedAt)}</span>}</p>
      </Section>

      <Section title="Announcements">
        {announcements.length ? (
          <ul className="rule-list border-y border-line">
            {announcements.map((a) => <li key={a._id} className="py-3"><Link to={`/news/${a.slug}`} className="link">{a.title}</Link><span className="block text-sm text-muted">{date(a.publishedAt)}. {a.excerpt}</span></li>)}
          </ul>
        ) : <EmptyState title="No announcements" />}
      </Section>

      <Section title="Tasks to do" action={<Link className="link text-sm" to="/volunteer/dashboard/tasks">All tasks</Link>}>
        {open.length ? (
          <ul className="rule-list border-y border-line">
            {open.slice(0, 5).map((t) => <li key={t._id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><strong className="block">{t.title}</strong><span className="text-sm text-muted">Due {date(t.dueDate, 'not set')}</span></span><StatusBadge status={t.status} /></li>)}
          </ul>
        ) : <EmptyState title="No open tasks" message="New assignments will appear here." />}
      </Section>

      <Section title="Assigned campaigns">
        {volunteer.assignedCampaigns?.length ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {volunteer.assignedCampaigns.map((c) => (
              <li key={c._id} className="panel p-4">
                {['Published', 'Completed'].includes(c.status) ? <Link to={`/campaigns/${c.slug}`} className="link">{c.title}</Link> : <strong>{c.title}</strong>}
                <p className="mt-1 text-sm text-muted">{c.shortDescription}</p>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No campaigns assigned yet" />}
      </Section>

      <Section title="Upcoming events" action={<Link className="link text-sm" to="/volunteer/dashboard/events">My events</Link>}>
        {upcomingEvents.length ? (
          <ul className="rule-list border-y border-line">
            {upcomingEvents.slice(0, 4).map((e) => <li key={e._id} className="py-3"><Link to={`/events/${e.slug}`} className="link">{e.title}</Link><span className="block text-sm text-muted">{dateTime(e.startDate)}, {e.location}</span></li>)}
          </ul>
        ) : <EmptyState title="No upcoming events" />}
      </Section>
    </>
  );
}
