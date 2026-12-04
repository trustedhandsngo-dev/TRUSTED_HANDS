import { AdminPage, Tabs } from '@/features/admin/AdminPage';
import { ExportButtons } from '@/features/admin/ExportButtons';
import { ReportHistory } from '@/features/admin/ReportHistory';
import { useCampaignSource, useOptions } from '@/features/admin/options';
import { Async, EmptyState, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Pagination } from '@/components/common/Pagination';
import { DataTable } from '@/components/tables/DataTable';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { count, money } from '@/utils/format';
import {
  APPLICATION_STATUS, ATTENDANCE_STATUS, CAMPAIGN_STATUS, DONATION_STATUS, EVENT_ATTENDANCE, EVENT_STATUS, INQUIRY_STATUS, PAYMENT_METHODS, REGISTRATION_STATUS, SKILLS, VOLUNTEER_STATUS,
} from '@/constants';

const status = (options) => ({ name: 'status', label: 'Status', options });
const DATES = [{ name: 'from', label: 'From', type: 'date' }, { name: 'to', label: 'To', type: 'date' }];

/** Which filters each report understands. */
function filtersFor(type, { campaigns, events, volunteers }) {
  const campaign = { name: 'campaign', label: 'Campaign', options: campaigns };
  const method = { name: 'paymentMethod', label: 'Method', options: PAYMENT_METHODS };
  const event = { name: 'event', label: 'Event', options: events };
  if (type === 'donations') return [status(DONATION_STATUS), campaign, method, ...DATES];
  if (type.startsWith('donations-')) return [campaign, method, ...DATES];
  if (type.startsWith('summary-')) return [campaign, ...DATES];
  return {
    campaigns: [status(CAMPAIGN_STATUS), ...DATES],
    volunteers: [status(VOLUNTEER_STATUS), { name: 'skill', label: 'Skill', options: SKILLS }, ...DATES],
    applications: [status(APPLICATION_STATUS), ...DATES],
    participation: [status(VOLUNTEER_STATUS), ...DATES],
    attendance: [status(ATTENDANCE_STATUS), { name: 'volunteer', label: 'Volunteer', options: volunteers }, event, ...DATES],
    events: [status(EVENT_STATUS), ...DATES],
    registrations: [event, { name: 'registrationStatus', label: 'Registration', options: REGISTRATION_STATUS }, { name: 'attendanceStatus', label: 'Attendance', options: EVENT_ATTENDANCE }, ...DATES],
    inquiries: [status(INQUIRY_STATUS), ...DATES],
    subscribers: [status([{ value: 'subscribed', label: 'Subscribed' }, { value: 'unsubscribed', label: 'Unsubscribed' }]), ...DATES],
  }[type] ?? DATES;
}

function formatCell(type, key, value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value !== 'number') return value;
  const currency = ['amount', 'target', 'raised'].includes(key) || (type.startsWith('summary-') && ['verified', 'pending', 'rejected'].includes(key));
  return currency ? money(value) : key === 'progress' ? `${value}%` : count(value);
}

function Run({ types }) {
  const { can } = useAuth();
  const [values, update] = useQueryState();
  const type = types.some((t) => t.key === values.report) ? values.report : types[0].key;
  const campaigns = useOptions(useCampaignSource());
  const events = useOptions('/events/manage', { enabled: can('events.view') });
  const volunteers = useOptions('/volunteers/manage/options', { enabled: can('tasks.manage', 'attendance.manage', 'volunteers.view') });
  const filters = filtersFor(type, { campaigns, events, volunteers });
  const applied = Object.fromEntries(filters.map((f) => [f.name, values[f.name]]).filter(([, v]) => v));
  const invalid = applied.from && applied.to && applied.from > applied.to;
  const state = useApi(`/reports/${type}`, { params: { ...applied, page: values.page }, enabled: !invalid });
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <label className="w-full max-w-xs text-xs font-semibold text-muted">Report
          <select className="input mt-1 text-ink" value={type} onChange={(e) => update({ report: e.target.value, status: '', campaign: '', paymentMethod: '', event: '', volunteer: '', skill: '', registrationStatus: '', attendanceStatus: '' })}>
            {types.map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}
          </select>
        </label>
        <ExportButtons report={type} filters={applied} force />
      </div>
      <FilterPanel search={false} filters={filters} values={values} onChange={update} onClear={() => update(Object.fromEntries(filters.map((f) => [f.name, ''])))} />
      {invalid ? <Notice tone="warning">The start date is after the end date.</Notice> : (
        <Async state={state} isEmpty={(d) => !d.rows.length} skeleton={<LoadingSkeleton variant="rows" count={6} />} empty={<EmptyState title="No records for these filters" />}>
          {(report) => (
            <>
              <DataTable caption={report.title} scroll={report.columns.length > 5} rows={report.rows.map((row, index) => ({ ...row, rowId: index }))} rowKey={(r) => r.rowId}
                columns={report.columns.map((c) => ({ key: c.key, label: c.label, render: (row) => formatCell(type, c.key, row[c.key]) }))} />
              <Pagination meta={report.meta} onChange={(page) => update({ page })} />
              <p className="hint">Exports include every matching record, not only this page.{report.columns.length > 5 && ' Scroll the table sideways to see every column.'}</p>
            </>
          )}
        </Async>
      )}
    </div>
  );
}

export default function ReportsPage() {
  const [values, update, clear] = useQueryState();
  const types = useApi('/reports/types');
  const tab = values.tab === 'history' ? 'history' : 'run';
  return (
    <AdminPage title="Reports" description="Filter, preview and export as CSV, Excel or PDF. Exports are logged.">
      <Tabs label="Report views" value={tab} tabs={[['run', 'Create a report'], ['history', 'Export history']]} onChange={(next) => { clear(); if (next === 'history') update({ tab: next }); }} />
      {tab === 'history' ? <ReportHistory /> : (
        <Async state={types} empty={<EmptyState title="Your role has no reports" />}>{(list) => <Run types={list} />}</Async>
      )}
    </AdminPage>
  );
}
