import { useId, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from './Button';
import { SearchBar } from './SearchBar';
import { cx } from '@/utils/cx';

/**
 * Search plus filters. `filters` items: { name, label, type: 'select' | 'date' | 'number' | 'month', options }.
 * On phones the filters fold behind a button.
 */
export function FilterPanel({ search, searchLabel, filters = [], values, onChange, onClear, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const activeCount = filters.filter((f) => values[f.name]).length;
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-2">
        {search !== false && <SearchBar className="min-w-0 flex-1 basis-56 sm:max-w-sm" value={values.search ?? ''} label={searchLabel ?? 'Search'} placeholder={searchLabel ?? 'Search'} onChange={(value) => onChange({ search: value })} />}
        {filters.length > 0 && (
          <Button variant="secondary" className="md:hidden" icon={SlidersHorizontal} aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
            Filters{activeCount > 0 && ` (${activeCount})`}
          </Button>
        )}
        {children}
      </div>
      {filters.length > 0 && (
        <div id={id} className={cx('mt-3 grid gap-3 sm:grid-cols-2 md:flex md:flex-wrap md:items-end', !open && 'max-md:hidden')}>
          {filters.map((filter) => (
            <div key={filter.name} className="md:min-w-40">
              <label htmlFor={`${id}-${filter.name}`} className="mb-1 block text-xs font-semibold text-muted">{filter.label}</label>
              {filter.type && filter.type !== 'select' ? (
                <input id={`${id}-${filter.name}`} type={filter.type} className="input" value={values[filter.name] ?? ''} min={filter.min} onChange={(e) => onChange({ [filter.name]: e.target.value })} />
              ) : (
                <select id={`${id}-${filter.name}`} className="input" value={values[filter.name] ?? ''} onChange={(e) => onChange({ [filter.name]: e.target.value })}>
                  <option value="">{filter.all ?? 'All'}</option>
                  {(filter.options ?? []).map((option) => {
                    const item = typeof option === 'string' ? { value: option, label: option } : option;
                    return <option key={item.value} value={item.value}>{item.label}</option>;
                  })}
                </select>
              )}
            </div>
          ))}
          {onClear && (activeCount > 0 || values.search) && <Button variant="ghost" onClick={onClear}>Clear filters</Button>}
        </div>
      )}
    </div>
  );
}
