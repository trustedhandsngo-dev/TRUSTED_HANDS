import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Star } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { TextAreaField } from '@/components/forms/Fields';
import { useApi } from '@/hooks/useApi';
import { api, readError } from '@/services/api';
import { date } from '@/utils/format';

function FeedbackForm({ id, token, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    if (!rating) { setError('Choose a rating from 1 to 5'); return; }
    setBusy(true);
    setError('');
    try {
      await api.post(`/events/feedback/${id}`, { token, rating, comment });
      onDone();
    } catch (failure) {
      setError(readError(failure).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-5">
      <fieldset>
        <legend className="label">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid size-12 cursor-pointer place-items-center rounded-brand has-focus-visible:outline-3 has-focus-visible:outline-secondary">
              <input type="radio" name="rating" value={n} className="sr-only" checked={rating === n} onChange={() => setRating(n)} />
              <Star className={`size-8 ${n <= rating ? 'fill-accent text-accent' : 'text-muted'}`} aria-hidden="true" />
              <span className="sr-only">{n} out of 5</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextAreaField label="Comments" maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} hint="Optional. We may publish comments with your first name after review." />
      {error && <Notice tone="danger">{error}</Notice>}
      <Button type="submit" loading={busy}>Send feedback</Button>
    </form>
  );
}

export default function EventFeedbackPage() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const token = params.get('token');
  const [done, setDone] = useState(false);
  const { data, error, reload } = useApi(id && token ? `/events/feedback/${encodeURIComponent(id)}` : null, { params: { token } });
  return (
    <>
      <PageHeader title="Event feedback" seo={{ noindex: true }} />
      <PageContainer narrow>
        {!id || !token ? <Notice tone="danger" title="This link is incomplete">Open the feedback link from your email again.</Notice>
          : error ? <ErrorDisplay error={error} onRetry={reload} /> : !data ? <LoadingSkeleton /> : (
            <>
              <h2 className="text-xl">{data.event?.title}</h2>
              <p className="text-muted">{date(data.event?.startDate)}. Feedback from {data.participantName}.</p>
              {done || data.submitted ? <Notice tone="success" className="mt-6" role="status">Thank you. Your feedback has been recorded.</Notice>
                : !data.open ? <Notice className="mt-6">Feedback is not open for this registration.</Notice>
                  : <FeedbackForm id={id} token={token} onDone={() => setDone(true)} />}
            </>
          )}
      </PageContainer>
    </>
  );
}
