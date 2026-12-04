import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Pagination } from '@/components/common/Pagination';
import { DataTable } from '@/components/tables/DataTable';
import { useApi } from '@/hooks/useApi';
import { useQueryState } from '@/hooks/useQueryState';
import { useAuth } from '@/hooks/useAuth';
import { useAction } from '@/hooks/useAction';
import { request } from '@/services/api';
import { toast } from 'sonner';
import { AdminPage } from './AdminPage';
import { FormDrawer } from './FormDrawer';

const dateFilters = [{ name: 'from', label: 'From', type: 'date' }, { name: 'to', label: 'To', type: 'date' }];

/**
 * The list screen behind most modules: search, filters, sortable table, pagination, create and edit
 * in a drawer, confirmed deletion and optional manual ordering.
 */
export function ResourceList({
  endpoint, columns, noun, fields, filters = [], search = true, dated = false, defaultSort, permission, canCreate = true, canEdit = true, canDelete = true,
  orderable = false, rowActions, toolbar, prepare, transform, intro, rowName = (r) => r.title ?? r.name ?? r.fullName ?? noun, deleteMessage, deletable, selection, params: fixed,
  emptyMessage, onChanged, onSaved, summary, createLabel, refreshToken,
}) {
  const [values, update, clear] = useQueryState();
  const { can } = useAuth();
  const allowed = permission ? can(...[permission].flat()) : true;
  const sort = values.sort ?? defaultSort ?? '';
  const filtering = Object.keys(values).some((k) => !['page', 'sort', 'tab', 'edit', 'new'].includes(k) && values[k]);
  const query = { ...Object.fromEntries(filters.concat(dated ? dateFilters : []).map((f) => [f.name, values[f.name]]).filter(([, v]) => v)), ...fixed, search: values.search, page: values.page, sort: sort || undefined, limit: orderable ? 100 : undefined };
  const state = useApi(endpoint, { params: query });
  const { reload: reloadList } = state;
  useEffect(() => { if (refreshToken) reloadList(); }, [refreshToken, reloadList]);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const { busy, run } = useAction();
  const reload = () => { state.reload(); onChanged?.(); };
  const creatable = fields && allowed && canCreate;
  const canOrder = orderable && allowed && !filtering && !values.sort;
  const create = () => setEditing({ id: null });

  const reorder = (items, index, by) => {
    const ids = items.map((i) => i._id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    run('order', { method: 'put', url: `${endpoint}/order`, data: { ids } }, { onDone: reload, success: 'Order saved' });
  };

  const remove = async () => {
    const response = await request({ method: 'delete', url: `${endpoint}/${removing._id}` });
    toast.success(response.message);
    reload();
  };

  const hasActions = Boolean(rowActions) || (allowed && fields && (canEdit || canDelete)) || canOrder || (allowed && canDelete);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {(search || filters.length > 0 || dated) && (
            <FilterPanel search={search} searchLabel={`Search ${noun}s`} filters={dated ? [...filters, ...dateFilters] : filters} values={values} onChange={update} onClear={clear} />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {toolbar}
          {creatable && <Button icon={Plus} onClick={create}>{createLabel ?? `New ${noun}`}</Button>}
        </div>
      </div>

      <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={5} />} isEmpty={(d) => d.length === 0}
        empty={<EmptyState title={filtering ? 'No matches' : `No ${noun}s yet`} message={filtering ? 'Try different search words or clear the filters.' : emptyMessage}
          action={filtering ? <Button variant="secondary" size="sm" onClick={clear}>Clear filters</Button> : creatable ? <Button size="sm" icon={Plus} onClick={create}>{createLabel ?? `New ${noun}`}</Button> : null} />}>
        {(items, meta) => (
          <>
            {summary?.(meta, items)}
            {orderable && allowed && !canOrder && <p className="hint mb-2">Clear search, filters and sorting to change the order.</p>}
            <DataTable caption={`${noun} list`} columns={columns} rows={items} sort={sort} selection={selection} onSort={(next) => update({ sort: next })}
              actions={hasActions ? (row, index) => (
                <>
                  {canOrder && (
                    <>
                      <Button variant="ghost" size="sm" disabled={index === 0 || Boolean(busy)} onClick={() => reorder(items, index, -1)} aria-label={`Move ${rowName(row)} up`}><ArrowUp className="size-4" aria-hidden="true" /></Button>
                      <Button variant="ghost" size="sm" disabled={index === items.length - 1 || Boolean(busy)} onClick={() => reorder(items, index, 1)} aria-label={`Move ${rowName(row)} down`}><ArrowDown className="size-4" aria-hidden="true" /></Button>
                    </>
                  )}
                  {rowActions?.(row, { reload, edit: () => setEditing({ id: row._id }), run, busy })}
                  {fields && allowed && canEdit && <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditing({ id: row._id })} aria-label={`Edit ${rowName(row)}`}>Edit</Button>}
                  {allowed && canDelete && (deletable ? deletable(row) : true) && <Button variant="ghost" size="sm" className="text-danger" icon={Trash2} onClick={() => setRemoving(row)} aria-label={`Delete ${rowName(row)}`}>Delete</Button>}
                </>
              ) : undefined} />
            <Pagination meta={meta} onChange={(page) => update({ page })} />
          </>
        )}
      </Async>

      {fields && (
        <FormDrawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${noun}` : `New ${noun}`}
          endpoint={endpoint} id={editing?.id} fields={fields} prepare={prepare} transform={transform} intro={intro} onSaved={(data) => { reload(); onSaved?.(data); }} />
      )}
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title={`Delete ${noun}?`} confirmLabel="Delete" danger onConfirm={remove}
        message={removing && <>{deleteMessage?.(removing) ?? <><strong>{rowName(removing)}</strong> will be permanently deleted. This cannot be undone.</>}</>} />
    </>
  );
}

export function ResourcePage({ title, description, actions, children, ...list }) {
  return (
    <AdminPage title={title} description={description} actions={actions}>
      {children}
      <ResourceList {...list} />
    </AdminPage>
  );
}
