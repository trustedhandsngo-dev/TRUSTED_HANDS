import { useState } from 'react';
import { toast } from 'sonner';
import { api, readError } from '@/services/api';
import { Notice, EmptyState } from '@/components/common/Feedback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, ButtonLink } from '@/components/common/Button';
import { TextAreaField } from '@/components/forms/Fields';
import { dateTime } from '@/utils/format';

const messages = {
  Pending: 'We have your application. A coordinator will review it.',
  'Under Review': 'A coordinator is reviewing your application. Check below for any questions.',
  Approved: 'Your application is approved.',
  Rejected: 'Your application was not approved this time.',
};

function Reply({ onSent }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const send = async (event) => {
    event.preventDefault();
    if (message.trim().length < 5) { setError('Write at least 5 characters'); return; }
    setBusy(true);
    setError('');
    try {
      const response = await api.post('/volunteer-applications/mine/reply', { message: message.trim() });
      setMessage('');
      toast.success(response.data.message);
      onSent();
    } catch (failure) {
      setError(readError(failure).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={send} noValidate className="mt-6 max-w-xl space-y-3">
      <TextAreaField label="Reply to the coordinator" value={message} maxLength={1000} onChange={(e) => setMessage(e.target.value)} error={error} />
      <Button type="submit" loading={busy}>Send reply</Button>
    </form>
  );
}

/** What an applicant sees before the volunteer dashboard opens. */
export function ApplicationStatus({ data, onChange }) {
  const { application, inactive } = data;
  if (inactive) return <Notice tone="warning" title="Your volunteer profile is inactive">Contact the organisation if you would like to take part again.</Notice>;
  if (!application) return <EmptyState title="No application yet" message="Apply to open your volunteer dashboard." action={<ButtonLink to="/volunteer/register">Apply to volunteer</ButtonLink>} />;
  return (
    <section>
      <h2 className="mb-3 text-xl">Application status</h2>
      <p className="mb-3"><StatusBadge status={application.status} /></p>
      <p>{messages[application.status]}</p>
      {application.status === 'Rejected' && (
        <Notice tone="warning" className="mt-4" title="Reason given">{application.rejectionReason || 'No reason was recorded.'}
          <div className="mt-2"><ButtonLink size="sm" variant="secondary" to="/volunteer/register">Apply again</ButtonLink></div>
        </Notice>
      )}
      <h3 className="mt-8 mb-3">History</h3>
      <ol className="space-y-4 border-l-3 border-secondary/30 pl-4">
        {application.history.map((h, i) => (
          <li key={`${h.at}-${i}`}>
            <p className="font-semibold">{h.status}</p>
            <p className="text-[0.8125rem] text-muted">{dateTime(h.at)}</p>
            {h.note && <p className="mt-1 text-sm whitespace-pre-line">{h.note}</p>}
          </li>
        ))}
      </ol>
      {application.status === 'Under Review' && <Reply onSent={onChange} />}
    </section>
  );
}
