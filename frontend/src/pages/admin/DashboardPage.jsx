import { Link, Navigate } from 'react-router';
import { AdminPage, Panel } from '@/features/admin/AdminPage';
import { ColumnChart, RankChart, SERIES } from '@/features/admin/charts/Charts';
import { Async, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Denied } from '@/routes/RoleRoute';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { ADMIN_ITEMS } from '@/routes/adminNav';
import { count, date, dateTime, money, plural, auditPhrase } from '@/utils/format';

const RANGES = [['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['year', 'This year'], ['custom', 'Custom']];

function Figure({ label, value, detail, to }) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold break-words tabular-nums">{value}</p>
      {detail && <p className="mt-1 text-[0.8125rem] text-muted">{detail}</p>}
    </>
  );
  return to
    ? <Link to={to} className="panel block min-w-0 border-l-3 !border-l-accent p-4 hover:bg-tint">{body}</Link>
    : <div className="panel min-w-0 border-l-3 !border-l-accent p-4">{body}</div>;
}

/** Verified and pending amounts as two parts of everything submitted and not rejected. */
function Split({ donations }) {
  const parts = [
    ['Verified', donations.verified, SERIES.confirmed, '/admin/donations?status=Verified'],
    ['Pending verification', donations.pending, SERIES.waiting, '/admin/donations?status=Pending%20Verification'],
  ];
  const total = parts.reduce((sum, p) => sum + p[1].amount, 0);
  return (
    <div>
      {total > 0
        ? <div className="flex h-5 gap-0.5 overflow-hidden rounded-sm" role="img" aria-label={parts.map(([name, p]) => `${name}: ${money(p.amount)}`).join('. ')}>{parts.map(([name, p, colour]) => p.amount > 0 && <span key={name} style={{ width: `${(p.amount / total) * 100}%`, background: colour }} />)}</div>
        : <p className="text-sm text-muted">No verified or pending donations in this period.</p>}
      <dl className="rule-list mt-3 text-sm">
        {parts.map(([name, p, colour, to]) => (
          <div key={name} className="flex flex-wrap items-center gap-x-3 py-2.5">
            <dt className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: colour }} aria-hidden="true" /><Link to={to} className="link">{name}</Link></dt>
            <dd className="ml-auto font-semibold tabular-nums">{money(p.amount)}</dd>
            <dd className="w-full text-muted">{plural(p.count, 'donation')}{total > 0 && ` · ${Math.round((p.amount / total) * 100)}%`}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted">Rejected: {money(donations.rejected.amount)} across {plural(donations.rejected.count, 'donation')}. Pending and rejected money never counts towards campaign totals.</p>
    </div>
  );
}

function Overview({ data }) {
  const { cards, charts, activity } = data;
  const { donations, campaigns, volunteers, events, inquiries } = cards;
  return (
    <div className="space-y-6">
      {data.containsSampleData && <Notice tone="warning" title="Sample data is included">Some donation figures come from demonstration records. Remove sample data before relying on these numbers.</Notice>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {donations && <>
          <Figure label="Verified donations" value={money(donations.verified.amount)} detail={`${plural(donations.verified.count, 'donation')} of ${count(donations.submitted)} submitted`} to="/admin/donations?status=Verified" />
          <Figure label="Waiting for verification" value={count(donations.awaitingAllTime)} detail={`${money(donations.pending.amount)} submitted in this period`} to="/admin/donations?status=Pending%20Verification" />
        </>}
        {campaigns && <Figure label="Active campaigns" value={count(campaigns.active)} detail={`${count(campaigns.completed)} completed, ${count(campaigns.draft)} in draft`} />}
        {volunteers && <Figure label="Active volunteers" value={count(volunteers.active)} detail={`${plural(volunteers.pendingApplications, 'application')} open, ${count(volunteers.total)} registered`} />}
        {events && <Figure label="Upcoming events" value={count(events.upcoming)} detail={`${plural(events.registrations, 'registration')} in this period`} />}
        {inquiries && <Figure label="New inquiries" value={count(inquiries.new)} detail={`${count(inquiries.total)} received in this period`} />}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        {donations && <>
          <Panel title="Donations over time" className="min-w-0 xl:col-span-2">
            <ColumnChart data={charts.donations} format={money} series={[{ key: 'verified', label: 'Verified', color: SERIES.confirmed }, { key: 'pending', label: 'Pending', color: SERIES.waiting }]} />
          </Panel>
          <Panel title="Verified and pending" className="min-w-0"><Split donations={donations} /></Panel>
          <Panel title="Campaign performance" className="min-w-0 xl:col-span-3">
            <p className="mb-3 text-sm text-muted">Verified donations per campaign in this period, top eight.</p>
            <RankChart data={charts.campaigns} format={money} series={[{ key: 'amount', label: 'Verified' }]} empty="No verified campaign donations in this period." />
          </Panel>
        </>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {charts.volunteers && (
          <Panel title="Volunteer participation" className="min-w-0">
            <ColumnChart data={charts.volunteers} series={[{ key: 'applications', label: 'Applications', color: SERIES.submitted }, { key: 'approved', label: 'Approved', color: SERIES.confirmed }]} empty="No applications in this period." />
          </Panel>
        )}
        {charts.events && (
          <Panel title="Event registrations" className="min-w-0">
            <ColumnChart data={charts.events} series={[{ key: 'registrations', label: 'Registered', color: SERIES.submitted }, { key: 'attended', label: 'Attended', color: SERIES.confirmed }]} empty="No registrations in this period." />
          </Panel>
        )}
      </div>

      <Panel title="Recent activity">
        {activity.length ? (
          <ul className="rule-list text-sm">
            {activity.map((entry) => (
              <li key={entry._id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span className="min-w-0 break-words"><strong className="block">{entry.actorName || 'System'}</strong>{auditPhrase(entry)}</span>
                <span className="text-muted">{dateTime(entry.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">No activity recorded yet.</p>}
      </Panel>
    </div>
  );
}

export default function DashboardPage() {
  const { can } = useAuth();
  const [values, update] = useQueryState();
  const range = RANGES.some(([k]) => k === values.range) ? values.range : '30d';
  const custom = range === 'custom';
  const ready = !custom || Boolean(values.from && values.to && values.from <= values.to);
  const allowed = can('overview.view');
  const state = useApi('/admin/overview', { params: { range, ...(custom && { from: values.from, to: values.to }) }, enabled: allowed && ready });

  if (!allowed) {
    const first = ADMIN_ITEMS.find((entry) => entry.path !== 'dashboard' && can(...entry.any));
    return first ? <Navigate to={`/admin/${first.path}`} replace /> : <Denied />;
  }
  return (
    <AdminPage title="Dashboard" description={ready && state.data ? `${date(state.data.range.from)} to ${date(state.data.range.to)}` : 'Choose a period'}>
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <fieldset>
          <legend className="sr-only">Period</legend>
          <div className="flex flex-wrap overflow-hidden rounded-brand border border-line bg-white">
            {RANGES.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={range === key} onClick={() => update({ range: key })} className={`min-h-11 px-3.5 text-sm font-semibold ${range === key ? 'bg-primary text-white' : 'hover:bg-tint'}`}>{label}</button>
            ))}
          </div>
        </fieldset>
        {custom && [['from', 'From'], ['to', 'To']].map(([name, label]) => (
          <label key={name} className="text-xs font-semibold text-muted">{label}
            <input type="date" className="input mt-1 block text-ink" value={values[name] ?? ''} onChange={(e) => update({ range: 'custom', [name]: e.target.value })} />
          </label>
        ))}
      </div>
      {!ready ? <Notice>{values.from && values.to ? 'The start date must be on or before the end date.' : 'Choose both dates to see this period.'}</Notice>
        : <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={6} />}>{(data) => <Overview data={data} />}</Async>}
    </AdminPage>
  );
}
