import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Download } from 'lucide-react';
import { api } from '@/services/api';
import { fileUrl } from '@/services/files';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { TextField } from '@/components/forms/Fields';
import { Button, ButtonLink } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { submissionCleared } from '@/store/slices/donationSlice';
import { applyServerError } from '@/utils/forms';
import { email, text } from '@/utils/validation';
import { date, money } from '@/utils/format';

const schema = z.object({ reference: text('your reference number', 4, 40), email });

export function DonationRecord({ record }) {
  return (
    <div className="panel p-5">
      <p className="flex flex-wrap items-center justify-between gap-2">
        <strong className="font-display text-xl">{money(record.amount)}</strong>
        <StatusBadge status={record.status} />
      </p>
      <dl className="mt-3 rule-list border-t border-line text-sm">
        {[
          ['Reference', record.reference],
          ['Purpose', record.purpose],
          ['Campaign', record.campaign],
          ['Paid by', record.paymentMethod],
          ['Submitted', date(record.submittedAt)],
          record.verifiedAt && ['Verified', date(record.verifiedAt)],
          record.receipt && ['Receipt number', record.receipt.number],
        ].filter((row) => row && row[1]).map(([term, value]) => <div key={term} className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{term}</dt><dd className="text-right font-semibold break-all">{value}</dd></div>)}
      </dl>
      {record.status === 'Pending Verification' && <Notice className="mt-3">We have your submission. It will count once a team member confirms the payment.</Notice>}
      {record.status === 'Rejected' && <Notice tone="danger" className="mt-3" title="We could not verify this payment">{record.rejectionReason || 'Please contact us with your transaction details.'}</Notice>}
      {record.receipt && (
        <div className="mt-4 flex flex-wrap gap-2">
          <a className="btn btn-primary" href={fileUrl(record.receipt.downloadUrl)}><Download className="size-4" aria-hidden="true" />Download receipt (PDF)</a>
          <ButtonLink variant="secondary" to={`/donate/receipt/${encodeURIComponent(record.receipt.number)}`}>Verify this receipt</ButtonLink>
        </div>
      )}
    </div>
  );
}

export default function DonationStatusPage() {
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const submission = useSelector((s) => s.donation.lastSubmission);
  const reference = params.get('reference') ?? '';
  const justSubmitted = submission && submission.reference === reference;
  const [record, setRecord] = useState(null);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), values: { reference, email: justSubmitted ? submission.email : '' } });

  const submit = handleSubmit(async (values) => {
    setRecord(null);
    try {
      const response = await api.post('/donations/lookup', values);
      setRecord(response.data.data);
    } catch (error) {
      applyServerError(error, setError);
    }
  });

  return (
    <>
      <PageHeader title={justSubmitted ? 'Donation submitted' : 'Check your donation'} seo={{ noindex: true, path: '/donate/confirmation' }}
        crumbs={[{ label: 'Donate', to: '/donate' }, { label: 'Status' }]} />
      <PageContainer narrow>
        {justSubmitted && (
          <Notice tone="success" className="mb-8" title="Thank you. Your donation is pending verification.">
            <p>Your reference number is <strong className="font-display text-base break-all">{submission.reference}</strong>. Keep it safe.</p>
            <p className="mt-1">Amount: {money(submission.amount)}. No receipt is issued until the payment is verified.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <ButtonLink to="/campaigns" size="sm" variant="secondary">See other campaigns</ButtonLink>
              <Button size="sm" variant="ghost" onClick={() => dispatch(submissionCleared())}>Hide this message</Button>
            </div>
          </Notice>
        )}
        <h2 className="mb-2 text-xl">Look up the status</h2>
        <p className="mb-5 text-sm text-muted">Enter the reference number and the email address used for the donation.</p>
        <form onSubmit={submit} noValidate className="grid items-start gap-4 sm:grid-cols-2">
          <TextField label="Reference number" required autoCapitalize="characters" registration={register('reference')} error={errors.reference} />
          <TextField label="Email address" required type="email" autoComplete="email" registration={register('email')} error={errors.email} />
          <div><Button type="submit" loading={isSubmitting}>Show status</Button></div>
        </form>
        <div aria-live="polite" className="mt-8">{record && <DonationRecord record={record} />}</div>
      </PageContainer>
    </>
  );
}
