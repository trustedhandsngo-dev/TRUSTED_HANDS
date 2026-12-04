import { useState } from 'react';
import { Download, Eye, Mail, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { Details } from '@/features/admin/AdminPage';
import { yesNo } from '@/features/admin/options';
import { Button, ButtonLink } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Async } from '@/components/common/Feedback';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useAction } from '@/hooks/useAction';
import { downloadFile } from '@/services/files';
import { readError, request } from '@/services/api';
import { date, dateTime, money, titleCase } from '@/utils/format';

const PDF_STORED = 'PDF generated';
const PDF_WAITING = 'PDF not generated yet';
const EMAIL = { pending: 'Waiting', sent: 'Sent', logged: 'Preview only', failed: 'Failed', 'not-sent': 'Not sent', 'not-applicable': 'No email address' };

function History({ id }) {
  const { can } = useAuth();
  const state = useApi(`/receipts/manage/${id}`);
  return (
    <Async state={state}>
      {(r) => (
        <div className="space-y-5">
          <Details rows={[
            ['Donor', r.donorName], ['Email', r.donorEmail], ['Amount', money(r.amount)], ['Campaign', r.campaign?.title], ['Method', r.paymentMethod], ['Transaction reference', r.transactionReference],
            ['Verified', dateTime(r.verifiedAt)], ['PDF', r.pdf ? PDF_STORED : PDF_WAITING], ['Email status', EMAIL[r.emailStatus]], ['Emailed', r.emailedAt && dateTime(r.emailedAt)], ['Email problem', r.emailError], ['Cancellation reason', r.cancelReason],
          ]} />
          {can('donations.view') && <ButtonLink variant="secondary" size="sm" to={`/admin/donations/${r.donation?._id ?? r.donation}`}>Open the donation</ButtonLink>}
          <section>
            <h3 className="mb-2 text-base">History</h3>
            <ul className="rule-list text-sm">
              {r.history.map((entry, index) => (
                <li key={entry._id ?? index} className="py-2"><p className="font-semibold">{titleCase(entry.action)}</p><p className="text-muted">{dateTime(entry.at)}{entry.by?.name && ` · ${entry.by.name}`}{entry.detail && ` · ${entry.detail}`}</p></li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Async>
  );
}

const columns = [
  { key: 'receiptNumber', label: 'Receipt', render: (r) => <Title title={r.receiptNumber} detail={dateTime(r.generatedAt)} /> },
  { key: 'donorName', label: 'Donor', sort: 'donorName', render: (r) => <><p className="font-semibold">{r.donorName}</p><p className="text-xs break-all text-muted">{r.donorEmail}</p></> },
  { key: 'amount', label: 'Amount', sort: 'amount', render: (r) => money(r.amount) },
  { key: 'generatedAt', label: 'Issued', sort: 'generatedAt', render: (r) => date(r.generatedAt) },
  { key: 'emailStatus', label: 'Email', render: (r) => <StatusBadge status={r.emailStatus}>{EMAIL[r.emailStatus]}</StatusBadge> },
  { key: 'active', label: 'State', render: (r) => <><StatusBadge status={r.active ? 'Valid' : 'Cancelled'} /><p className="mt-1 text-xs text-muted">{r.pdf ? PDF_STORED : PDF_WAITING}</p></> },
];

export default function ReceiptsPage() {
  const { can } = useAuth();
  const manage = can('receipts.manage');
  const { busy, run } = useAction();
  const [viewing, setViewing] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [version, setVersion] = useState(0);
  const changed = () => setVersion((v) => v + 1);
  return (
    <>
      <ResourcePage title="Receipts" description="Receipts are created only for verified donations." endpoint="/receipts/manage" noun="receipt" columns={columns} dated defaultSort="-generatedAt" canDelete={false} refreshToken={version}
        filters={[{ name: 'active', label: 'State', options: yesNo('Valid', 'Cancelled') }, { name: 'emailStatus', label: 'Email', options: Object.entries(EMAIL).map(([value, label]) => ({ value, label })) }]}
        rowName={(r) => r.receiptNumber}
        rowActions={(row) => (
          <>
            <Button variant="secondary" size="sm" icon={Eye} onClick={() => setViewing(row)} aria-label={`Details of ${row.receiptNumber}`}>Details</Button>
            <Button variant="ghost" size="sm" icon={Download} aria-label={`Download ${row.receiptNumber}`} onClick={() => downloadFile(`/receipts/${row._id}/download`, `${row.receiptNumber}.pdf`).catch((e) => toast.error(readError(e).message))}>PDF</Button>
            {manage && row.active && <>
              <Button variant="ghost" size="sm" icon={Mail} loading={busy === `send-${row._id}`} disabled={Boolean(busy) || !row.donorEmail} onClick={() => run(`send-${row._id}`, { method: 'post', url: `/receipts/manage/${row._id}/resend` }, { onDone: changed })} aria-label={`Email ${row.receiptNumber} again`}>Resend</Button>
              <Button variant="ghost" size="sm" icon={RefreshCw} loading={busy === `pdf-${row._id}`} disabled={Boolean(busy)} onClick={() => run(`pdf-${row._id}`, { method: 'post', url: `/receipts/manage/${row._id}/regenerate` }, { onDone: changed })} aria-label={`Rebuild the PDF of ${row.receiptNumber}`}>Rebuild PDF</Button>
              <Button variant="ghost" size="sm" className="text-danger" onClick={() => setCancelling(row)} aria-label={`Cancel ${row.receiptNumber}`}>Cancel</Button>
            </>}
            {manage && !row.active && <Button variant="ghost" size="sm" disabled={Boolean(busy)} onClick={() => run(`re-${row._id}`, { method: 'post', url: '/receipts/manage/reissue', data: { donationId: row.donation?._id ?? row.donation } }, { onDone: changed })} aria-label={`Issue a replacement for ${row.receiptNumber}`}>Reissue</Button>}
          </>
        )} />
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.receiptNumber ?? ''} side="right">{viewing && <History id={viewing._id} />}</Modal>
      <ConfirmDialog open={Boolean(cancelling)} onClose={() => setCancelling(null)} title="Cancel this receipt?" confirmLabel="Cancel receipt" danger
        reason={{ label: 'Reason', required: true, minLength: 10 }} acknowledge="I understand this receipt number will show as cancelled when verified."
        message={<><strong>{cancelling?.receiptNumber}</strong> for {money(cancelling?.amount)} will no longer be valid. You can issue a replacement afterwards.</>}
        onConfirm={async ({ reason }) => { const response = await request({ method: 'post', url: `/receipts/manage/${cancelling._id}/cancel`, data: { confirm: true, reason } }); toast.success(response.message); changed(); }} />
    </>
  );
}
