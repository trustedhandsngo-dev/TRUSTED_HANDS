import { useApi } from '@/hooks/useApi';
import { Async, EmptyState, Notice } from '@/components/common/Feedback';
import { ButtonLink } from '@/components/common/Button';
import { DonationRecord } from '@/pages/public/DonationStatusPage';

export default function MyDonationsPage() {
  const state = useApi('/donations/mine');
  return (
    <>
      <h2 className="mb-4 text-xl">My donations</h2>
      <Async state={state} isEmpty={(d) => d.emailVerified && d.donations.length === 0} empty={<EmptyState title="No donations with this email" action={<ButtonLink to="/donate">Donate</ButtonLink>} />}>
        {(data) => (!data.emailVerified
          ? <Notice title="Confirm your email first">Donations are matched by email address, so we show them only after you confirm that the address is yours. Use the account security page to resend the link.</Notice>
          : <ul className="grid gap-4 md:grid-cols-2">{data.donations.map((d) => <li key={d.reference}><DonationRecord record={d} /></li>)}</ul>)}
      </Async>
    </>
  );
}
