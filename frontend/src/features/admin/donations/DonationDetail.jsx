import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Check, Download, EyeOff, X } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPage, Details, Panel } from '@/features/admin/AdminPage';
import { SecureFile } from '@/features/admin/SecureFile';
import { NoteForm, Notes } from '@/features/admin/Notes';
import { Async, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Button, ButtonLink } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { fetchNotifications } from '@/store/slices/notificationSlice';
import { downloadFile, fileUrl } from '@/services/files';
import { get, readError, request } from '@/services/api';
import { date, dateTime, money } from '@/utils/format';

function Pan({ donation }) {
  const { can } = useAuth();
  const [pan, setPan] = useState('');
  if (!donation.panMasked) return null;
  const reveal = async () => {
    if (pan) { setPan(''); return; }
    try { setPan((await get(`/donations/manage/${donation._id}/pan`)).pan); } catch (error) { toast.error(readError(error).message); }
  };
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="font-mono">{pan || donation.panMasked}</span>
      {can('donations.verify') && <button type="button" className="link inline-flex items-center gap-1 text-xs" onClick={reveal}>{pan ? <><EyeOff className="size-3.5" aria-hidden="true" />Hide</> : 'Show full PAN (recorded in the audit log)'}</button>}
    </span>
  );
}

function ReceiptList({ receipts }) {
  const { can } = useAuth();
  if (!receipts.length) return <p className="text-sm text-muted">A receipt is created when the donation is verified.</p>;
  return (
    <ul className="rule-list text-sm">
      {receipts.map((receipt) => (
        <li key={receipt._id} className="flex flex-wrap items-center gap-2 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{receipt.receiptNumber}</p>
            <p className="text-xs text-muted">{dateTime(receipt.generatedAt)} · email {receipt.emailStatus === 'logged' ? 'saved as preview, not delivered' : receipt.emailStatus}{receipt.cancelReason && ` · cancelled: ${receipt.cancelReason}`}</p>
          </div>
          <StatusBadge status={receipt.active ? 'Valid' : 'Cancelled'} />
          {can('receipts.view') && <Button variant="secondary" size="sm" icon={Download} aria-label={`Download receipt ${receipt.receiptNumber}`} onClick={() => downloadFile(`/receipts/${receipt._id}/download`, `${receipt.receiptNumber}.pdf`).catch((e) => toast.error(readError(e).message))}>PDF</Button>}
          {can('receipts.view') && <ButtonLink variant="ghost" size="sm" to={`/admin/receipts?search=${encodeURIComponent(receipt.receiptNumber)}`} aria-label={`Manage receipt ${receipt.receiptNumber}`}>Manage</ButtonLink>}
        </li>
      ))}
    </ul>
  );
}

const ACTIONS = {
  verify: {
    title: 'Verify this donation?', confirmLabel: 'Verify donation', reason: { label: 'Internal note', required: false },
    acknowledge: 'I have matched this amount and transaction reference in the bank or UPI statement.',
    body: (r) => ({ confirm: true, note: r }),
    message: (d) => <>Verifying <strong>{money(d.amount)}</strong> from <strong>{d.donorName}</strong> adds it to campaign totals, issues a receipt and emails the donor.</>,
  },
  reject: {
    title: 'Reject this donation?', confirmLabel: 'Reject donation', danger: true, reason: { label: 'Reason shown to the donor', required: true, minLength: 5 },
    body: (reason) => ({ confirm: true, reason }),
    message: (d) => <><strong>{d.donationReferenceId}</strong> will be marked rejected and will not count towards any total. The donor is told why.</>,
  },
  reverse: {
    title: 'Reverse this verification?', confirmLabel: 'Reverse verification', danger: true, reason: { label: 'Reason', required: true, minLength: 10 },
    acknowledge: 'I understand the receipt will be cancelled and this amount removed from all totals.',
    body: (reason) => ({ confirm: true, reason }),
    message: (d) => <>Use this only when <strong>{d.donationReferenceId}</strong> was verified in error. The correction is recorded in the audit log.</>,
  },
};

function Content({ data, reload }) {
  const { donation: d, receipts } = data;
  const { can } = useAuth();
  const dispatch = useDispatch();
  const [action, setAction] = useState(null);
  const config = action && ACTIONS[action];
  const pending = d.status === 'Pending Verification';

  const confirm = async ({ reason }) => {
    const response = await request({ method: 'post', url: `/donations/manage/${d._id}/${action}`, data: config.body(reason), timeout: 120000 });
    toast.success(response.message);
    reload();
    dispatch(fetchNotifications());
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <div className="min-w-0 space-y-5">
        <Panel title="Payment to check" actions={<span className="flex gap-2"><SampleBadge show={d.isSample} /><StatusBadge status={d.status} /></span>}>
          <p className="font-display text-3xl font-bold tabular-nums">{money(d.amount)}</p>
          <Details className="mt-3" rows={[
            ['Method', d.paymentMethod], ['Transaction reference', <span key="t" className="font-mono">{d.transactionReference}</span>], ['Payment date', date(d.transactionDate)],
            ['Submitted', dateTime(d.submittedAt)], ['Source', d.source === 'offline' ? `Recorded offline${d.createdBy ? ` by ${d.createdBy.name}` : ''}` : 'Website'],
            ['Verified', d.verifiedAt && `${dateTime(d.verifiedAt)}${d.verifiedBy ? ` by ${d.verifiedBy.name}` : ''}`],
            ['Rejected', d.rejectedAt && `${dateTime(d.rejectedAt)}${d.rejectedBy ? ` by ${d.rejectedBy.name}` : ''}`], ['Rejection reason', d.rejectionReason],
            ['Reversed', d.reversal?.at && `${dateTime(d.reversal.at)}${d.reversal.by ? ` by ${d.reversal.by.name}` : ''}: ${d.reversal.reason}`],
          ]} />
          <h3 className="mt-5 mb-2 text-base">Proof of payment</h3>
          <SecureFile media={d.paymentScreenshot} label="payment proof" startOpen />
          {d.donorPhoto && (
            <>
              <h3 className="mt-5 mb-2 text-base">Photo for the supporters wall</h3>
              <div className="flex flex-wrap items-center gap-4">
                <img src={fileUrl(d.donorPhoto.url)} alt="Photo supplied by the donor" className="size-28 rounded-full object-cover ring-1 ring-line" />
                <div className="min-w-0 flex-1">
                  <p className="hint">Shown publicly only after you verify, and only if the donor did not choose privacy. Remove it if it is unsuitable.</p>
                  {can('donations.manage', 'donations.verify') && (
                    <Button variant="secondary" size="sm" className="mt-2 text-danger"
                      onClick={async () => { try { toast.success((await request({ method: 'delete', url: `/donations/manage/${d._id}/photo` })).message); reload(); } catch (error) { toast.error(readError(error).message); } }}>Remove photo</Button>
                  )}
                </div>
              </div>
            </>
          )}
          {pending && <p className="hint mt-2">A screenshot is not evidence that money arrived. Confirm the transfer in your statement.</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            {pending && can('donations.verify') && <>
              <Button icon={Check} onClick={() => setAction('verify')}>Verify</Button>
              <Button variant="danger" icon={X} onClick={() => setAction('reject')}>Reject</Button>
            </>}
            {d.status === 'Verified' && can('donations.reverse') && <Button variant="secondary" className="text-danger" onClick={() => setAction('reverse')}>Reverse verification</Button>}
          </div>
          {pending && !can('donations.verify') && <Notice className="mt-4">Your role can view donations but cannot verify them.</Notice>}
        </Panel>
        <Panel title="Receipts"><ReceiptList receipts={receipts} /></Panel>
      </div>
      <div className="min-w-0 space-y-5">
        <Panel title="Donor">
          <Details rows={[
            ['Name', `${d.donorName}${d.isAnonymous ? ' (anonymous in public)' : ''}`], ['Email', d.donorEmail && <a key="e" className="link break-all" href={`mailto:${d.donorEmail}`}>{d.donorEmail}</a>],
            ['Phone', d.donorPhone], ['Address', d.address], ['PAN', d.panMasked && <Pan key="p" donation={d} />], ['Message', d.donorMessage],
          ]} />
        </Panel>
        <Panel title="Purpose">
          <Details rows={[
            ['Campaign', d.campaign && <ButtonLink key="c" variant="secondary" size="sm" to={`/campaigns/${d.campaign.slug}`}>{d.campaign.title}</ButtonLink>], ['Purpose', d.donationPurpose],
            ['Package', d.package?.name && `${d.package.name} × ${d.package.quantity ?? 1}`], ['Occasion', d.specialOccasion?.type], ['In honour of', d.specialOccasion?.honoree], ['Occasion date', d.specialOccasion?.date && date(d.specialOccasion.date)],
          ]} />
        </Panel>
        <Panel title="Internal notes">
          <Notes notes={d.internalNotes} />
          {can('donations.manage', 'donations.verify') && <NoteForm url={`/donations/manage/${d._id}/notes`} onSaved={reload} />}
        </Panel>
      </div>
      <ConfirmDialog open={Boolean(action)} onClose={() => setAction(null)} onConfirm={confirm} title={config?.title ?? ''} confirmLabel={config?.confirmLabel} danger={config?.danger}
        reason={config?.reason} acknowledge={config?.acknowledge} message={config?.message(d)} />
    </div>
  );
}

export function DonationDetail({ id }) {
  const state = useApi(`/donations/manage/${id}`);
  return (
    <AdminPage title={state.data ? `Donation ${state.data.donation.donationReferenceId}` : 'Donation'} actions={<ButtonLink to="/admin/donations" variant="secondary" size="sm">All donations</ButtonLink>}>
      <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={6} />}>{(data) => <Content data={data} reload={state.reload} />}</Async>
    </AdminPage>
  );
}
