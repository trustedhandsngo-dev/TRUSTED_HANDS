import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ImagePlus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { SearchBar } from '@/components/common/SearchBar';
import { Pagination } from '@/components/common/Pagination';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { cx } from '@/utils/cx';
import { KINDS } from './accept';
import { MediaThumb } from './MediaThumb';
import { MediaUploader } from './MediaUploader';

function Browser({ kind, multiple, selected, onChange }) {
  const config = KINDS[kind];
  const { can } = useAuth();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const state = useApi('/media', { params: { search, page, limit: 24, purpose: config.listPurpose, resourceType: config.resourceType || undefined } });
  const isSelected = (m) => selected.some((s) => s._id === m._id);
  const toggle = (media) => {
    if (isSelected(media)) onChange(selected.filter((s) => s._id !== media._id));
    else onChange(multiple ? [...selected, media] : [media]);
  };

  return (
    <div className="space-y-4">
      {can('media.upload', 'media.manage') && (
        <MediaUploader kind={kind} multiple={multiple} onUploaded={(saved) => { onChange(multiple ? [...selected, ...saved] : [saved[0]]); setPage(1); setSearch(''); state.reload(); }} />
      )}
      <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} label="Search the media library" placeholder="Search by name, description or caption" />
      <Async state={state} skeleton={<LoadingSkeleton count={4} />} empty={<EmptyState title={`No ${config.label} found`} message="Upload one above." />}>
        {(items, meta) => (
          <>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {items.filter((m) => !config.only || config.only.includes(m.resourceType)).map((media) => (
                <li key={media._id} className="min-w-0">
                  <button type="button" aria-pressed={isSelected(media)} onClick={() => toggle(media)} aria-label={`${isSelected(media) ? 'Deselect' : 'Select'} ${media.originalName}`}
                    className={cx('relative block w-full rounded-brand', isSelected(media) && 'ring-3 ring-secondary')}>
                    <MediaThumb media={media} />
                    {isSelected(media) && <span className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-secondary text-white"><Check className="size-4" aria-hidden="true" /></span>}
                  </button>
                  <p className="mt-1 truncate text-xs text-muted" title={media.originalName}>{media.originalName}</p>
                </li>
              ))}
            </ul>
            <Pagination meta={meta} onChange={setPage} label="Media pages" />
          </>
        )}
      </Async>
    </div>
  );
}

function PickerDialog({ open, onClose, kind, multiple, initial, onDone }) {
  const [selected, setSelected] = useState(initial);
  return (
    <Modal open={open} onClose={onClose} title={`Choose ${KINDS[kind].label}`} size="xl"
      footer={<><span className="mr-auto self-center text-sm text-muted" aria-live="polite">{selected.length} selected</span><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { onDone(selected); onClose(); }}>Use selection</Button></>}>
      <Browser kind={kind} multiple={multiple} selected={selected} onChange={setSelected} />
    </Modal>
  );
}

/** Form control for one media item, or an ordered list of them when `multiple`. */
export function MediaInput({ label, kind = 'image', multiple = false, value, onChange, required, error, hint }) {
  const [open, setOpen] = useState(false);
  const items = multiple ? value ?? [] : value ? [value] : [];
  const move = (index, by) => {
    const next = [...items];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  };
  const remove = (id) => onChange(multiple ? items.filter((m) => m._id !== id) : null);

  return (
    <fieldset>
      <legend className="label">{label}{required && <span className="text-danger" aria-hidden="true"> *</span>}</legend>
      {items.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-3">
          {items.map((media, index) => (
            <li key={media._id} className="w-28">
              <MediaThumb media={media} />
              <p className="mt-1 truncate text-xs text-muted" title={media.originalName}>{media.originalName}</p>
              <div className="flex justify-center">
                {multiple && <button type="button" className="grid size-9 place-items-center rounded-brand hover:bg-tint disabled:opacity-35" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${media.originalName} earlier`}><ArrowLeft className="size-4" aria-hidden="true" /></button>}
                <button type="button" className="grid size-9 place-items-center rounded-brand text-danger hover:bg-danger/10" onClick={() => remove(media._id)} aria-label={`Remove ${media.originalName}`}><Trash2 className="size-4" aria-hidden="true" /></button>
                {multiple && <button type="button" className="grid size-9 place-items-center rounded-brand hover:bg-tint disabled:opacity-35" disabled={index === items.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${media.originalName} later`}><ArrowRight className="size-4" aria-hidden="true" /></button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" size="sm" icon={ImagePlus} onClick={() => setOpen(true)} aria-label={`${items.length && !multiple ? 'Change' : 'Choose'} ${label}`}>
        {multiple ? 'Add or change files' : items.length ? 'Change' : 'Choose file'}
      </Button>
      {hint && <p className="hint">{hint}</p>}
      {error && <p className="field-error" role="alert">{error}</p>}
      {open && <PickerDialog open={open} onClose={() => setOpen(false)} kind={kind} multiple={multiple} initial={items} onDone={(selected) => onChange(multiple ? selected : selected[0] ?? null)} />}
    </fieldset>
  );
}
