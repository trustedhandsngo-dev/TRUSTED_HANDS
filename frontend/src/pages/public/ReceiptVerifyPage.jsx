import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { TextField } from '@/components/forms/Fields';
import { useApi } from '@/hooks/useApi';
import { date, money } from '@/utils/format';

export default function ReceiptVerifyPage() {
  const { receiptNumber = '' } = useParams();
  const navigate = useNavigate();
  const [value, setValue] = useState(receiptNumber);
  const { data, error, loading, reload } = useApi(receiptNumber ? `/receipts/verify/${encodeURIComponent(receiptNumber)}` : null);

  return (
    <>
      <PageHeader title="Verify a receipt" description="Check whether a donation receipt was issued by us and is still valid." seo={{ noindex: true }} />
      <PageContainer narrow>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (value.trim()) navigate(`/donate/receipt/${encodeURIComponent(value.trim())}`); }}>
          <TextField label="Receipt number" className="min-w-0 flex-1 basis-64" value={value} onChange={(e) => setValue(e.target.value)} required />
          <Button type="submit">Verify</Button>
        </form>
        <div aria-live="polite" className="mt-8">
          {error ? (error.status === 404 ? <Notice tone="danger" title="No matching receipt">We have no receipt with this number. Check the number, or contact us.</Notice> : <ErrorDisplay error={error} onRetry={reload} />)
            : loading ? <LoadingSkeleton count={4} /> : data && (
              <div className="panel p-5">
                <p className="flex flex-wrap items-center justify-between gap-2"><strong className="font-display text-lg break-all">{data.receiptNumber}</strong><StatusBadge status={data.valid ? 'Valid' : 'Not valid'}>{data.status}</StatusBadge></p>
                <p className="mt-1"><SampleBadge show={data.isSample} /></p>
                <dl className="mt-3 rule-list border-t border-line text-sm">
                  {[['Issued by', data.organisation], ['Donor', data.donorName], ['Amount', money(data.amount)], ['Donated on', date(data.donatedOn)], ['Issued on', date(data.issuedOn)]]
                    .map(([term, v]) => <div key={term} className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{term}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
                </dl>
                {data.valid && <img src="/brand/seal.png" alt="Official seal of Trusted Hands, Agartala, Tripura" width="96" height="96" className="mt-4 ml-auto size-24 object-contain" />}
                {!data.valid && <Notice tone="danger" className="mt-3">This receipt is no longer valid. Do not rely on it.</Notice>}
              </div>
            )}
        </div>
      </PageContainer>
    </>
  );
}
