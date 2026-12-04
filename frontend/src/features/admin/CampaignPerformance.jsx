import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Async, LoadingSkeleton } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { Ledger } from '@/components/common/Ledger';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { request, readError } from '@/services/api';
import { count, date, money } from '@/utils/format';
import { DONATION_STATUS } from '@/constants';
import { ColumnChart } from './charts/Charts';
import { ChoiceList } from './form/ChoiceList';

function Volunteers({ campaign, assigned, onSaved }) {
  const options = useApi('/campaigns/manage/volunteer-options');
  const [ids, setIds] = useState(() => assigned.map((v) => v._id));
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const response = await request({ method: 'put', url: `/campaigns/manage/${campaign._id}/volunteers`, data: { ids } });
      toast.success(response.message);
      onSaved();
    } catch (error) {
      toast.error(readError(error).message);
    } finally {
      setBusy(false);
    }
  };
  const list = options.data ?? [];
  // Inactive volunteers who are already assigned stay listed so they can be removed.
  const extra = assigned.filter((v) => !list.some((o) => o._id === v._id));
  return (
    <div className="space-y-3">
      <ChoiceList label="Volunteers on this campaign" value={ids} onChange={setIds} loading={options.loading} options={[...list, ...extra].map((v) => ({ value: v._id, label: v.fullName }))} />
      <Button size="sm" loading={busy} onClick={save}>Save assignments</Button>
    </div>
  );
}

export function CampaignPerformance({ campaign }) {
  const { can } = useAuth();
  const state = useApi(`/campaigns/manage/${campaign._id}/performance`);
  const assign = can('campaigns.manage', 'volunteers.manage');
  return (
    <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={4} />}>
      {(data) => (
        <div className="space-y-7">
          <Ledger raised={data.summary.raisedAmount} target={data.summary.targetAmount ?? campaign.targetAmount} progress={data.summary.progress} donors={data.summary.donorCount} />
          <dl className="grid gap-3 sm:grid-cols-3">
            {DONATION_STATUS.map((status) => {
              const row = data.byStatus.find((s) => s._id === status);
              return (
                <div key={status} className="rounded-brand border border-line p-3">
                  <dt><StatusBadge status={status} /></dt>
                  <dd className="mt-1.5 font-display text-xl font-bold tabular-nums">{money(row?.amount ?? 0)}</dd>
                  <dd className="text-xs text-muted">{count(row?.count ?? 0)} donations</dd>
                </div>
              );
            })}
          </dl>
          <section>
            <h3 className="mb-3 text-base">Verified donations by month</h3>
            <ColumnChart data={data.monthly.map((m) => ({ period: m._id, amount: m.amount }))} series={[{ key: 'amount', label: 'Verified' }]} format={money} empty="No verified donations yet." />
          </section>
          <section>
            <h3 className="mb-3 text-base">Latest donations</h3>
            {data.donations.length ? (
              <DataTable caption="Latest donations" rows={data.donations} columns={[
                { key: 'donationReferenceId', label: 'Reference', render: (d) => (can('donations.view') ? <Link className="link" to={`/admin/donations/${d._id}`}>{d.donationReferenceId}</Link> : d.donationReferenceId) },
                { key: 'donorName', label: 'Donor', render: (d) => d.donorName ?? 'Restricted' },
                { key: 'amount', label: 'Amount', render: (d) => money(d.amount) },
                { key: 'createdAt', label: 'Date', render: (d) => date(d.createdAt) },
                { key: 'status', label: 'Status', render: (d) => <StatusBadge status={d.status} /> },
              ]} />
            ) : <p className="text-sm text-muted">No donations have been submitted for this campaign.</p>}
          </section>
          {assign ? <Volunteers key={data.volunteers.map((v) => v._id).join()} campaign={campaign} assigned={data.volunteers} onSaved={state.reload} /> : (
            <section><h3 className="mb-2 text-base">Assigned volunteers</h3><p className="text-sm">{data.volunteers.map((v) => v.fullName).join(', ') || 'None assigned.'}</p></section>
          )}
        </div>
      )}
    </Async>
  );
}
