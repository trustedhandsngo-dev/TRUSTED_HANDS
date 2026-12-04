import { useId, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { readError, request } from '@/services/api';
import { useAuth } from '@/hooks/useAuth';

/** Alternative text and caption for one file. People without full media rights edit only their own uploads. */
export function MediaDetailsForm({ media, onSaved }) {
  const id = useId();
  const { user, can } = useAuth();
  const [altText, setAlt] = useState(media.altText ?? '');
  const [caption, setCaption] = useState(media.caption ?? '');
  const [saved, setSaved] = useState({ altText: media.altText ?? '', caption: media.caption ?? '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mine = String(media.uploadedBy) === String(user._id);
  const editable = can('media.manage') || (can('media.upload') && mine);
  const changed = altText !== saved.altText || caption !== saved.caption;

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await request({ method: 'patch', url: `/media/${media._id}`, data: { altText, caption } });
      setSaved({ altText, caption });
      toast.success(response.message);
      onSaved?.(response.data);
    } catch (failure) {
      setError(readError(failure).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-3">
      <div>
        <label htmlFor={`${id}-alt`} className="label">Description for screen readers</label>
        <input id={`${id}-alt`} className="input" maxLength={250} value={altText} readOnly={!editable} onChange={(e) => setAlt(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-caption`} className="label">Caption</label>
        <input id={`${id}-caption`} className="input" maxLength={400} value={caption} readOnly={!editable} onChange={(e) => setCaption(e.target.value)} />
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
      {editable ? <Button type="submit" variant="secondary" size="sm" loading={busy} disabled={!changed}>Save details</Button> : <p className="hint">Only the person who uploaded this file or a media manager can change these.</p>}
    </form>
  );
}
