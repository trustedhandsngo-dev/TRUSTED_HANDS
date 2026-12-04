import { useState } from 'react';
import { AdminPage, Tabs } from '@/features/admin/AdminPage';
import { MediaUploader } from '@/features/admin/media/MediaUploader';
import { MediaThumb } from '@/features/admin/media/MediaThumb';
import { MediaPanel } from '@/features/admin/media/MediaPanel';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Pagination } from '@/components/common/Pagination';
import { Modal } from '@/components/common/Modal';
import { SampleBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { fileSize } from '@/utils/format';

const TYPES = [{ value: 'image', label: 'Images' }, { value: 'video', label: 'Videos' }, { value: 'raw', label: 'Documents' }];
const SORTS = [{ value: '-createdAt', label: 'Newest first' }, { value: 'createdAt', label: 'Oldest first' }, { value: 'originalName', label: 'Name' }, { value: '-fileSize', label: 'Largest first' }];

export default function MediaPage() {
  const { can } = useAuth();
  const [values, update, clear] = useQueryState();
  const tabs = [
    ['public', 'Website files'],
    ...(can('library.manage', 'library.projects') ? [['private-document', 'Library files']] : []),
    ...(can('records.view', 'records.manage') ? [['record-document', 'Record files']] : []),
  ];
  const tab = tabs.some(([key]) => key === values.tab) ? values.tab : 'public';
  const privatePurpose = tab === 'public' ? undefined : tab;
  const state = useApi('/media', { params: { purpose: privatePurpose, search: values.search, resourceType: values.type, sort: values.sort, page: values.page, limit: 24 } });
  const [selected, setSelected] = useState(null);

  return (
    <AdminPage title="Media library" description="Every uploaded file, with where it is used.">
      {tabs.length > 1 && <Tabs label="File collections" value={tab} tabs={tabs} onChange={(next) => update({ tab: next === 'public' ? '' : next, search: '', type: '' })} />}
      {(tab !== 'record-document' || can('records.manage')) && (
        <div className="mb-5"><MediaUploader key={tab} kind={privatePurpose ?? 'any'} onUploaded={() => { update({ search: '', type: '', sort: '' }); state.reload(); }} /></div>
      )}
      <FilterPanel searchLabel="Search files" values={values} onChange={update} onClear={() => (privatePurpose ? update({ search: '', type: '', sort: '' }) : clear())}
        filters={[{ name: 'type', label: 'File type', options: TYPES }, { name: 'sort', label: 'Order', options: SORTS, all: 'Default' }]} />
      <Async state={state} skeleton={<LoadingSkeleton variant="cards" count={6} />} empty={<EmptyState title={values.search || values.type ? 'No matching files' : 'No files yet'} message="Upload files above." />}>
        {(items, meta) => (
          <>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {items.map((media) => (
                <li key={media._id} className="min-w-0">
                  <button type="button" className="block w-full rounded-brand text-left" onClick={() => setSelected(media)} aria-label={`Open ${media.originalName}`}>
                    <MediaThumb media={media} className="w-full" />
                    <span className="mt-1.5 block truncate text-sm font-semibold" title={media.originalName}>{media.originalName}</span>
                  </button>
                  <p className="text-xs text-muted">{fileSize(media.fileSize)} <SampleBadge show={media.isSample} /></p>
                </li>
              ))}
            </ul>
            <Pagination meta={meta} onChange={(page) => update({ page })} />
          </>
        )}
      </Async>
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="File details" side="right" size="lg">
        {selected && <MediaPanel key={selected._id} media={selected} onChanged={(next) => { if (next) setSelected(next); state.reload(); }} onDeleted={() => { setSelected(null); state.reload(); }} />}
      </Modal>
    </AdminPage>
  );
}
