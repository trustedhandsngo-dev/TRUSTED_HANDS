import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Notice } from '@/components/common/Feedback';
import { imageUrl } from '@/services/files';

function Row({ label, value }) {
  if (!value) return null;
  const copy = () => navigator.clipboard.writeText(value).then(() => toast.success(`${label} copied`), () => toast.error('Copying is not available in this browser'));
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <dt className="text-[0.8125rem] text-muted">{label}</dt>
        <dd className="font-semibold break-all">{value}</dd>
      </div>
      <button type="button" onClick={copy} className="grid size-10 shrink-0 place-items-center rounded-brand text-primary hover:bg-tint" aria-label={`Copy ${label}`}><Copy className="size-4" aria-hidden="true" /></button>
    </div>
  );
}

/** The organisation's own UPI or bank details, exactly as configured by an administrator. */
export function PaymentDetails({ details, method, amount }) {
  const { upi, bank, isSample } = details;
  const link = upi && !isSample ? `upi://pay?pa=${encodeURIComponent(upi.id)}&pn=${encodeURIComponent(upi.name || '')}&cu=INR${Number(amount) > 0 ? `&am=${Number(amount).toFixed(2)}` : ''}` : '';
  return (
    <div className="space-y-4">
      {isSample && <Notice tone="warning" title="Sample payment details">Do not send money to these details. They exist only to show how this page works.</Notice>}
      {method === 'UPI' && upi && (
        <div className="panel flex flex-col items-start gap-5 p-4 sm:flex-row">
          {upi.qr && <img src={imageUrl(upi.qr)} alt={`UPI QR code for ${upi.name || upi.id}`} width="184" height="184" className="size-46 rounded-brand border border-line object-contain" />}
          <div className="w-full min-w-0">
            <dl className="rule-list"><Row label="UPI ID" value={upi.id} /><Row label="Payee name" value={upi.name} /></dl>
            {link && <a href={link} className="btn btn-secondary mt-3 w-full sm:hidden">Open your UPI app</a>}
          </div>
        </div>
      )}
      {method === 'Bank Transfer' && bank && (
        <dl className="panel rule-list px-4">
          <Row label="Account holder" value={bank.accountHolder} />
          <Row label="Bank" value={bank.bankName} />
          <Row label="Account number" value={bank.accountNumber} />
          <Row label="IFSC" value={bank.ifsc} />
          <Row label="Branch" value={bank.branch} />
          <Row label="Account type" value={bank.accountType} />
        </dl>
      )}
      {details.instructions && <p className="text-sm whitespace-pre-line">{details.instructions}</p>}
      <Notice tone="info">We will never ask for your UPI PIN, a one-time password or card details. Do not share them with anyone.</Notice>
    </div>
  );
}
