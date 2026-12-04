import { Async, EmptyState } from '@/components/common/Feedback';
import { Pagination } from '@/components/common/Pagination';
import { DataTable } from '@/components/tables/DataTable';
import { useApi } from '@/hooks/useApi';
import { useQueryState } from '@/hooks/useQueryState';
import { count, dateTime, titleCase } from '@/utils/format';

const columns = [
  { key: 'createdAt', label: 'When', render: (r) => dateTime(r.createdAt) },
  { key: 'type', label: 'Report', render: (r) => titleCase(r.type) },
  { key: 'format', label: 'Format', render: (r) => r.format.toUpperCase() },
  { key: 'filters', label: 'Filters', render: (r) => Object.entries(r.filters ?? {}).map(([k, v]) => `${titleCase(k)}: ${v}`).join(', ') || 'None' },
  { key: 'rowCount', label: 'Rows', render: (r) => count(r.rowCount) },
  { key: 'generatedBy', label: 'By', render: (r) => r.generatedBy?.name ?? '—' },
];

export function ReportHistory() {
  const [values, update] = useQueryState();
  const state = useApi('/reports/history', { params: { page: values.page } });
  return (
    <Async state={state} empty={<EmptyState title="Nothing exported yet" />}>
      {(rows, meta) => (<><DataTable caption="Export history" columns={columns} rows={rows} /><Pagination meta={meta} onChange={(page) => update({ page, tab: 'history' })} /></>)}
    </Async>
  );
}
