import { useId, useState } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { api, readError } from '@/services/api';
import { toFormData } from '@/utils/forms';
import { Notice } from '@/components/common/Feedback';
import { fileSize } from '@/utils/format';
import { cx } from '@/utils/cx';
import { KINDS, limitFor, purposeFor } from './accept';

/** Uploads one or many files, by choosing or dropping them, and reports what was stored. */
export function MediaUploader({ kind = 'image', multiple = true, onUploaded, category }) {
  const config = KINDS[kind];
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const upload = async (list) => {
    const files = [...list].slice(0, multiple ? 12 : 1);
    if (!files.length || busy) return;
    const bad = files.find((f) => !config.types.includes(f.type) || f.size > limitFor(f.type, purposeFor(kind, f)));
    if (bad) {
      setError(!config.types.includes(bad.type) ? `${bad.name}: that file type is not accepted` : `${bad.name} is larger than ${fileSize(limitFor(bad.type, purposeFor(kind, bad)))}`);
      return;
    }
    setBusy(true);
    setError('');
    setProgress(0);
    try {
      const groups = new Map();
      for (const file of files) {
        const purpose = purposeFor(kind, file);
        groups.set(purpose, [...(groups.get(purpose) ?? []), file]);
      }
      const saved = [];
      for (const [purpose, group] of groups) {
        const response = await api.post('/media', toFormData({ purpose, category }, { files: group }), {
          timeout: 300000,
          onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded / e.total) * 100)),
        });
        saved.push(...response.data.data);
      }
      toast.success(`${saved.length} file${saved.length === 1 ? '' : 's'} uploaded`);
      onUploaded(saved);
    } catch (failure) {
      const parsed = readError(failure);
      setError(parsed.fields[0]?.message ?? parsed.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label htmlFor={id}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}
        className={cx('flex cursor-pointer flex-col items-center gap-1 rounded-brand border border-dashed px-4 py-5 text-center has-focus-visible:outline-3 has-focus-visible:outline-secondary', over ? 'border-secondary bg-secondary/10' : 'border-[#c3c9bd] bg-paper')}>
        <Upload className="size-5 text-primary" aria-hidden="true" />
        <span className="text-sm font-semibold">{busy ? `Uploading ${progress}%` : `Choose ${multiple ? 'files' : 'a file'} or drop here`}</span>
        <span className="text-xs text-muted">{config.hint}</span>
        <input id={id} type="file" className="sr-only" multiple={multiple} accept={config.types.join(',')} disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
      </label>
      {error && <Notice tone="danger" className="mt-2">{error}</Notice>}
    </div>
  );
}
