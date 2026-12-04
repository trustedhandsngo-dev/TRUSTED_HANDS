import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { ButtonLink } from '@/components/common/Button';
import { DonationForm } from '@/features/donations/DonationForm';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { fetchCampaignOptions } from '@/store/slices/campaignSlice';
import { OCCASIONS } from '@/constants';

export default function DonatePage() {
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const { user, status } = useAuth();
  const details = useApi('/donations/payment-details');
  const packages = useApi('/packages');
  const options = useSelector((s) => s.campaign);
  useEffect(() => { dispatch(fetchCampaignOptions({ force: true })); }, [dispatch]);

  const error = details.error || packages.error || (options.status === 'failed' && { message: options.error });
  const ready = details.data && packages.data && options.data && status !== 'loading';
  const campaign = options.data?.find((c) => c.slug === params.get('campaign') || c._id === params.get('campaign'));
  const requested = params.get('campaign');
  const amount = Number(params.get('amount'));

  return (
    <>
      <PageHeader title="Donate" description="Pay by UPI or bank transfer, then send us the transaction details. Your receipt follows once the payment is verified." />
      <PageContainer>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0">
            {error ? <ErrorDisplay error={error} onRetry={() => { details.reload(); packages.reload(); dispatch(fetchCampaignOptions({ force: true })); }} />
              : !ready ? <LoadingSkeleton variant="rows" count={6} /> : (
                <>
                  {requested && !campaign && <Notice tone="warning" className="mb-6">That campaign is not accepting donations. You can choose another one below.</Notice>}
                  <DonationForm key={params.toString()} details={details.data} campaigns={options.data} packages={packages.data} user={user?.userType === 'volunteer' ? user : null}
                    initial={{
                      campaign: campaign?._id ?? '',
                      amount: amount > 0 ? String(amount) : '',
                      occasion: OCCASIONS.includes(params.get('occasion')) ? params.get('occasion') : '',
                      purpose: details.data.purposes.includes(params.get('purpose')) ? params.get('purpose') : '',
                      packageId: params.get('package') ?? '',
                    }} />
                </>
              )}
          </div>
          <aside aria-label="How verification works" className="space-y-6">
            <div className="panel p-5">
              <h2 className="text-lg">What happens next</h2>
              <ol className="mt-3 space-y-3 border-l-3 border-secondary/30 pl-4 text-sm">
                <li><strong className="block">Pending verification</strong>You receive a reference number straight away.</li>
                <li><strong className="block">Checked by a person</strong>We match your transaction with our bank records.</li>
                <li><strong className="block">Verified and receipted</strong>The amount counts and your receipt is emailed.</li>
              </ol>
              <ButtonLink to="/donate/confirmation" variant="secondary" className="mt-4 w-full">Check donation status</ButtonLink>
            </div>
            {details.data?.taxStatement && <Notice tone="info" title="Tax information">{details.data.taxStatement}</Notice>}
          </aside>
        </div>
      </PageContainer>
    </>
  );
}
