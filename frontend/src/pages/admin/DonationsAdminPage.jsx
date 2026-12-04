import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Eye, Plus } from 'lucide-react';
import { AdminPage, Tabs } from '@/features/admin/AdminPage';
import { ResourceList } from '@/features/admin/ResourcePage';
import { ExportButtons } from '@/features/admin/ExportButtons';
import { DonationDetail } from '@/features/admin/donations/DonationDetail';
import { OfflineDonation } from '@/features/admin/donations/OfflineDonation';
import { useCampaignSource, useOptions } from '@/features/admin/options';
import { Button, ButtonLink } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { date, money, plural } from '@/utils/format';
import { DONATION_STATUS, PAYMENT_METHODS } from '@/constants';

const columns = [
  { key: 'donationReferenceId', label: 'Reference and date', sort: 'submittedAt', render: (r) => <><Link className="link font-semibold whitespace-nowrap" to={`/admin/donations/${r._id}`}>{r.donationReferenceId}</Link><span className="block text-xs whitespace-nowrap text-muted">{date(r.submittedAt)}</span><SampleBadge show={r.isSample} /></> },
  { key: 'donorName', label: 'Donor', sort: 'donorName', render: (r) => <><p className="font-semibold">{r.donorName}</p><p className="text-xs text-muted [overflow-wrap:anywhere]">{r.donorEmail}</p></> },
  { key: 'amount', label: 'Amount', sort: 'amount', render: (r) => <span className="font-semibold tabular-nums">{money(r.amount)}</span> },
  { key: 'campaign', label: 'Campaign', render: (r) => r.campaign?.title ?? r.donationPurpose },
  { key: 'payment', label: 'Payment', render: (r) => <>{r.paymentMethod}<span className="block font-mono text-xs text-muted [overflow-wrap:anywhere]">{r.transactionReference}</span>{r.source === 'offline' && <span className="block text-xs text-muted">Recorded offline</span>}</> },
  { key: 'status', label: 'Status', sort: 'status', render: (r) => <StatusBadge status={r.status} /> },
];

function Totals({ meta }) {
  return (
    <dl className="mb-4 grid gap-3 sm:grid-cols-3">
      {DONATION_STATUS.map((status) => {
        const row = meta.totals?.find((t) => t._id === status);
        return (
          <div key={status} className="panel p-3">
            <dt><StatusBadge status={status} /></dt>
            <dd className="mt-1 font-display text-xl font-bold tabular-nums">{money(row?.amount ?? 0)}</dd>
            <dd className="text-xs text-muted">{plural(row?.count ?? 0, 'donation')} matching these filters</dd>
          </div>
        );
      })}
    </dl>
  );
}

const donorColumns = [
  { key: 'name', label: 'Donor', render: (r) => <><p className="font-semibold">{r.name}</p><p className="text-xs break-all text-muted">{[r.email, r.phone].filter(Boolean).join(' · ')}</p></> },
  { key: 'donations', label: 'Submissions' },
  { key: 'verifiedAmount', label: 'Verified total', render: (r) => money(r.verifiedAmount) },
  { key: 'lastAt', label: 'Latest', render: (r) => date(r.lastAt) },
];

function List() {
  const { can } = useAuth();
  const [values, setValues] = useQueryState();
  const campaigns = useOptions(useCampaignSource());
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const tab = values.tab === 'donors' ? 'donors' : 'donations';
  return (
    <AdminPage title="Donations" description="Check each transfer against the bank or UPI statement before verifying it."
      actions={<>
        {tab === 'donations' && <ExportButtons report="donations" filters={values} />}
        {can('donations.manage') && <Button icon={Plus} size="sm" onClick={() => setAdding(true)}>Record offline donation</Button>}
      </>}>
      <Tabs label="Donation views" value={tab} onChange={(next) => setValues({ tab: next === 'donors' ? 'donors' : '', search: '', status: '', campaign: '', paymentMethod: '', source: '', min: '', max: '', from: '', to: '', sort: '' })} tabs={[['donations', 'Donations'], ['donors', 'Donors']]} />
      {tab === 'donors' ? (
        <ResourceList key="donors" endpoint="/donations/manage/donors" noun="donor" columns={donorColumns} canDelete={false}
          rowActions={(row) => row.email && <ButtonLink variant="secondary" size="sm" to={`/admin/donations?search=${encodeURIComponent(row.email)}`} aria-label={`Donations from ${row.name}`}>Donations</ButtonLink>} />
      ) : (
        <ResourceList key="donations" endpoint="/donations/manage" noun="donation" columns={columns} dated defaultSort="-submittedAt" canDelete={false}
          summary={(meta) => <Totals meta={meta} />}
          filters={[
            { name: 'status', label: 'Status', options: DONATION_STATUS },
            { name: 'campaign', label: 'Campaign', options: campaigns },
            { name: 'paymentMethod', label: 'Method', options: PAYMENT_METHODS },
            { name: 'source', label: 'Source', options: [{ value: 'online', label: 'Website' }, { value: 'offline', label: 'Offline' }] },
            { name: 'min', label: 'Minimum ₹', type: 'number', min: 0 },
            { name: 'max', label: 'Maximum ₹', type: 'number', min: 0 },
          ]}
          rowActions={(row) => <ButtonLink to={`/admin/donations/${row._id}`} variant="secondary" size="sm" icon={Eye} aria-label={`${row.status === 'Pending Verification' ? 'Review' : 'View'} ${row.donationReferenceId}`}>{row.status === 'Pending Verification' ? 'Review' : 'View'}</ButtonLink>} />
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="Record an offline donation" side="right" size="lg" dismissible={false}>
        {adding && <OfflineDonation onCancel={() => setAdding(false)} onSaved={(data) => { setAdding(false); navigate(`/admin/donations/${data.donation._id}`); }} />}
      </Modal>
    </AdminPage>
  );
}

export default function DonationsAdminPage() {
  const { id } = useParams();
  return id ? <DonationDetail key={id} id={id} /> : <List />;
}
