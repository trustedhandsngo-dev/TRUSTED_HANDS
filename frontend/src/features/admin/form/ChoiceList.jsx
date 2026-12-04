import { useId, useState } from 'react';

/** A searchable group of checkboxes for choosing several things. */
export function ChoiceList({ label, options, value = [], onChange, hint, error, required, loading }) {
  const [search, setSearch] = useState('');
  const id = useId();
  const shown = options.filter((o) => String(o.label).toLowerCase().includes(search.trim().toLowerCase()));
  const toggle = (v, on) => onChange(on ? [...value, v] : value.filter((x) => x !== v));
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="label">{label}{required && <span className="text-danger" aria-hidden="true"> *</span>} <span className="font-normal text-muted">({value.length} selected)</span></legend>
      {options.length > 8 && <input type="search" className="input mb-2" aria-label={`Filter ${label}`} placeholder="Type to filter" value={search} onChange={(e) => setSearch(e.target.value)} />}
      <div className="max-h-52 overflow-y-auto rounded-brand border border-line p-2">
        {shown.map((option) => (
          <label key={option.value} className="flex min-h-9 items-center gap-3 rounded-sm px-1 text-sm hover:bg-tint">
            <input type="checkbox" className="check" checked={value.includes(option.value)} onChange={(e) => toggle(option.value, e.target.checked)} /><span className="min-w-0 break-words">{option.label}</span>
          </label>
        ))}
        {!shown.length && <p className="p-1 text-sm text-muted">{loading ? 'Loading…' : 'Nothing to choose'}</p>}
      </div>
      {hint && <p className="hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error" role="alert">{error}</p>}
    </fieldset>
  );
}
