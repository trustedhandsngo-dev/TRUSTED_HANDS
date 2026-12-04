import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cx } from '@/utils/cx';

/**
 * Columns: { key, label, render(row), sort, className }. Rows collapse into labelled blocks when the
 * space is too narrow for a table (phones, and tablets beside the admin sidebar).
 * `selection` adds checkboxes: { ids, onChange, label(row) }.
 * `scroll` is for read-only previews with many columns, which stay a table and scroll sideways.
 */
export function DataTable({ columns, rows, sort, onSort, actions, selection, caption, rowKey = (r) => r._id, scroll = false }) {
  const toggleSort = (key) => onSort(sort === key ? `-${key}` : key);
  const allIds = rows.map(rowKey);
  const allSelected = selection && allIds.length > 0 && allIds.every((id) => selection.ids.includes(id));
  const selectAll = () => selection.onChange(allSelected ? selection.ids.filter((id) => !allIds.includes(id)) : [...new Set([...selection.ids, ...allIds])]);

  return (
    <div className={cx('panel relative overflow-x-auto', !scroll && 'table-frame')} {...(scroll && { tabIndex: 0, role: 'region', 'aria-label': `${caption}, scrolls sideways` })}>
      {selection && (
        <label className="table-select-all items-center gap-3 border-b border-line px-3 py-2.5 text-sm"><input type="checkbox" className="check" checked={allSelected} onChange={selectAll} />Select all on this page</label>
      )}
      <table className="data-table stack">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {selection && <th scope="col" className="w-10"><input type="checkbox" className="check" aria-label="Select all on this page" checked={allSelected} onChange={selectAll} /></th>}
            {columns.map((column) => {
              const active = column.sort && (sort === column.sort || sort === `-${column.sort}`);
              const Icon = !active ? ArrowUpDown : sort.startsWith('-') ? ArrowDown : ArrowUp;
              return (
                <th key={column.key} scope="col" className={column.className} aria-sort={active ? (sort.startsWith('-') ? 'descending' : 'ascending') : undefined}>
                  {column.sort && onSort ? (
                    <button type="button" onClick={() => toggleSort(column.sort)} className="inline-flex items-center gap-1 rounded-sm font-semibold">
                      {column.label}<Icon className={cx('size-3.5', !active && 'text-muted')} aria-hidden="true" />
                    </button>
                  ) : column.label}
                </th>
              );
            })}
            {actions && <th scope="col" className="text-right"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row)}>
              {selection && (
                <td data-label="Select">
                  <input type="checkbox" className="check" aria-label={`Select ${selection.label?.(row) ?? 'row'}`} checked={selection.ids.includes(rowKey(row))}
                    onChange={(e) => selection.onChange(e.target.checked ? [...selection.ids, rowKey(row)] : selection.ids.filter((id) => id !== rowKey(row)))} />
                </td>
              )}
              {columns.map((column) => (
                <td key={column.key} data-label={column.label} className={column.className}>
                  <div className="min-w-0 break-words">{column.render ? column.render(row, index) : row[column.key] ?? '—'}</div>
                </td>
              ))}
              {actions && <td data-label="" className="actions"><div className="flex w-full flex-wrap justify-end gap-1.5">{actions(row, index)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
