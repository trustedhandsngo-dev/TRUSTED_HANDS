import { useState } from 'react';
import { Download, Eye, EyeOff, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/common/Button';
import { Notice, Spinner } from '@/components/common/Feedback';
import { useBlobUrl } from '@/hooks/useBlobUrl';
import { downloadFile } from '@/services/files';
import { readError } from '@/services/api';
import { fileSize } from '@/utils/format';

function Preview({ media, label }) {
  const blob = useBlobUrl(media.url, true);
  if (blob.failed) return <Notice tone="danger">The file could not be opened. You may not have permission, or the file is missing.</Notice>;
  if (!blob.url) return <Spinner label="Opening file" />;
  if (media.mimeType?.startsWith('image/')) return <img src={blob.url} alt={label} className="max-h-[70vh] w-auto max-w-full rounded-brand border border-line" />;
  return <iframe src={blob.url} title={label} className="h-[60vh] w-full rounded-brand border border-line" />;
}

/** A protected file: fetched with the signed-in token, previewed on request and downloadable. */
export function SecureFile({ media, label, startOpen = false }) {
  const previewable = media?.mimeType?.startsWith('image/') || media?.mimeType === 'application/pdf';
  const [open, setOpen] = useState(startOpen && previewable);
  if (!media?.url) return <p className="text-sm text-muted">No file attached.</p>;
  const download = () => downloadFile(media.url, media.originalName ?? label).catch((e) => toast.error(readError(e).message));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
        <span className="min-w-0 text-sm break-all">{media.originalName ?? label}{media.fileSize ? <span className="text-muted"> ({fileSize(media.fileSize)})</span> : null}</span>
        <span className="flex gap-2 sm:ml-auto">
          {previewable && <Button variant="secondary" size="sm" icon={open ? EyeOff : Eye} aria-expanded={open} onClick={() => setOpen((v) => !v)} aria-label={`${open ? 'Hide' : 'Preview'} ${label}`}>{open ? 'Hide' : 'Preview'}</Button>}
          <Button variant="secondary" size="sm" icon={Download} onClick={download} aria-label={`Download ${label}`}>Download</Button>
        </span>
      </div>
      {open && <Preview media={media} label={label} />}
    </div>
  );
}
