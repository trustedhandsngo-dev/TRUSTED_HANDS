import { useState } from 'react';
import { Copy, Download, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Details } from '@/features/admin/AdminPage';
import { SecureFile } from '@/features/admin/SecureFile';
import { Async, Notice } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FileField } from '@/components/forms/Fields';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { downloadFile, fileUrl, imageUrl } from '@/services/files';
import { readError, request } from '@/services/api';
import { dateTime, fileSize, titleCase } from '@/utils/format';
import { toFormData } from '@/utils/forms';
import { KINDS, limitFor } from './accept';
import { MediaDetailsForm } from './MediaDetailsForm';

function Replace({ media, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [key, setKey] = useState(0);
  const types = KINDS.any.types.filter((t) => (media.resourceType === 'raw' ? t.startsWith('application/') : t.startsWith(`${media.resourceType}/`)));
  const replace = async (file) => {
    if (!file) return;
    if (!types.includes(file.type) || file.size > limitFor(file.type, media.purpose)) { setError(`Choose a ${media.resourceType === 'raw' ? 'document' : media.resourceType} up to ${fileSize(limitFor(types[0], media.purpose))}`); setKey((k) => k + 1); return; }
    setBusy(true);
    setError('');
    try {
      const response = await request({ method: 'post', url: `/media/${media._id}/replace`, data: toFormData({}, { file }), timeout: 300000 });
      toast.success(response.message);
      onChanged(response.data);
    } catch (failure) {
      setError(readError(failure).message);
    } finally {
      setBusy(false);
      setKey((k) => k + 1);
    }
  };
  return (
    <div>
      <FileField label="Replace the file" hint={busy ? 'Uploading…' : 'The new file appears everywhere the old one is used.'} accept={types.join(',')} inputKey={key} onSelect={replace} />
      {error && <Notice tone="danger" className="mt-2">{error}</Notice>}
    </div>
  );
}

/** Preview, details, usage and safe deletion for one file. */
export function MediaPanel({ media, onChanged, onDeleted }) {
  const { user, can } = useAuth();
  const usage = useApi(`/media/${media._id}/usage`);
  const [removing, setRemoving] = useState(false);
  const isPublic = media.visibility === 'public';
  const editable = can('media.manage') || (can('media.upload') && String(media.uploadedBy) === String(user._id));
  const link = isPublic ? new URL(fileUrl(media.url), window.location.origin).href : '';
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success('Link copied'); } catch { toast.error('Copying is not available. Select the link and copy it.'); }
  };
  return (
    <div className="space-y-6">
      {isPublic ? (
        <div>
          {media.resourceType === 'image' && <img src={imageUrl(media, 960)} alt={media.altText || media.originalName} className="max-h-80 w-auto max-w-full rounded-brand border border-line" />}
          {media.resourceType === 'video' && <video src={fileUrl(media.url)} controls preload="metadata" className="max-h-80 w-full rounded-brand bg-ink" aria-label={media.caption || media.originalName}><track kind="captions" /></video>}
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 text-xs font-semibold text-muted">File link<input readOnly className="input mt-1 text-ink" value={link} onFocus={(e) => e.target.select()} /></label>
            <Button variant="secondary" icon={Copy} onClick={copy}>Copy</Button>
            <Button variant="secondary" icon={Download} onClick={() => downloadFile(media.url, media.originalName).catch((e) => toast.error(readError(e).message))}>Download</Button>
          </div>
        </div>
      ) : (
        <>
          <Notice>This file is private. It has no public link.</Notice>
          <SecureFile media={media} label={media.originalName} />
        </>
      )}
      <Details rows={[
        ['File name', media.originalName], ['Type', media.mimeType], ['Size', fileSize(media.fileSize)], ['Dimensions', media.width && `${media.width} × ${media.height}`],
        ['Collection', titleCase(media.purpose)], ['Uploaded', dateTime(media.createdAt)],
      ]} />
      <MediaDetailsForm media={media} onSaved={onChanged} />
      <section>
        <h3 className="mb-2 text-base">Where it is used</h3>
        <Async state={usage} empty={<p className="text-sm text-muted">Not used anywhere.</p>}>
          {(rows) => <ul className="rule-list text-sm">{rows.map((r) => <li key={r.label} className="flex justify-between gap-3 py-1.5"><span>{r.label}</span><span className="tabular-nums">{r.count}</span></li>)}</ul>}
        </Async>
      </section>
      {editable && (
        <>
          <Replace media={media} onChanged={onChanged} />
          <div>
            <Button variant="danger" icon={Trash2} disabled={!usage.data || usage.data.length > 0} onClick={() => setRemoving(true)}>Delete file</Button>
            {usage.data?.length > 0 && <p className="hint">Remove the file from the places above before deleting it.</p>}
          </div>
        </>
      )}
      <ConfirmDialog open={removing} onClose={() => setRemoving(false)} title="Delete this file?" confirmLabel="Delete file" danger
        message={<><strong>{media.originalName}</strong> will be permanently removed.</>}
        onConfirm={async () => { const response = await request({ method: 'delete', url: `/media/${media._id}` }); toast.success(response.message); onDeleted(); }} />
    </div>
  );
}
