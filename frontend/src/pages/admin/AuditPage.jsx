import { useState } from 'react';
import { Eye } from 'lucide-react';
import { AdminPage, Details } from '@/features/admin/AdminPage';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Modal } from '@/components/common/Modal';
import { Pagination } from '@/components/common/Pagination';
import { DataTable } from '@/components/tables/DataTable';
import { useApi } from '@/hooks/useApi';
import { useQueryState } from '@/hooks/useQueryState';
import { dateTime, titleCase } from '@/utils/format';

const resourceName = (value = '') => titleCase(value.replace(':', ' '));
const columns = [
  { key: 'createdAt', label: 'When', render: (r) => dateTime(r.createdAt) },
  { key: 'actorName', label: 'Who', render: (r) => <span className="font-semibold">{r.actorName || 'System'}</span> },
  { key: 'action', label: 'Action', render: (r) => titleCase(r.action) },
  { key: 'resource', label: 'Module', render: (r) => resourceName(r.resource) },
  { key: 'ip', label: 'Address', render: (r) => r.ip || '—' },
];

function Json({ label, value }) {
  if (!value || (typeof value === 'object' && !Object.keys(value).length)) return null;
  return (
    <section>
      <h3 className="mb-1 text-base">{label}</h3>
      <pre className="max-h-72 overflow-auto rounded-brand bg-tint p-3 text-xs break-words whitespace-pre-wrap">{JSON.stringify(value, null, 2)}</pre>
    </section>
  );
}

export default function AuditPage() {
  const [values, update, clear] = useQueryState();
  const state = useApi('/audit-logs', { params: values });
  const [viewing, setViewing] = useState(null);
  const meta = state.meta ?? {};
  const choices = (list, label) => (list ?? []).map((value) => ({ value, label: label(value) }));
  return (
    <AdminPage title="Audit log" description="A record of sign-ins and changes. Entries cannot be edited here.">
      <FilterPanel searchLabel="Search by person or record ID" values={values} onChange={update} onClear={clear} filters={[
        { name: 'actor', label: 'Person', options: (meta.actors ?? []).map((a) => ({ value: a._id, label: a.name })) },
        { name: 'action', label: 'Action', options: choices(meta.actions, titleCase) },
        { name: 'resource', label: 'Module', options: choices(meta.resources, resourceName) },
        { name: 'from', label: 'From', type: 'date' }, { name: 'to', label: 'To', type: 'date' },
      ]} />
      <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={8} />} empty={<EmptyState title="No matching entries" action={<Button variant="secondary" size="sm" onClick={clear}>Clear filters</Button>} />}>
        {(rows, paging) => (
          <>
            <DataTable caption="Audit entries" columns={columns} rows={rows} actions={(row) => <Button variant="secondary" size="sm" icon={Eye} onClick={() => setViewing(row)} aria-label={`Details of ${titleCase(row.action)} by ${row.actorName || 'system'}`}>Details</Button>} />
            <Pagination meta={paging} onChange={(page) => update({ page })} />
          </>
        )}
      </Async>
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title="Audit entry" side="right" size="lg">
        {viewing && (
          <div className="space-y-4">
            <Details rows={[['When', dateTime(viewing.createdAt)], ['Who', viewing.actorName || 'System'], ['Action', titleCase(viewing.action)], ['Module', resourceName(viewing.resource)], ['Record', viewing.resourceId], ['Network address', viewing.ip]]} />
            <Json label="Before" value={viewing.before} />
            <Json label="After" value={viewing.after} />
            <Json label="Further information" value={viewing.metadata} />
          </div>
        )}
      </Modal>
    </AdminPage>
  );
}
