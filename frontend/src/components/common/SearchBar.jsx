import { useEffect, useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { cx } from '@/utils/cx';

/** Reports the query after the visitor pauses typing, or immediately on Enter. */
export function SearchBar({ value = '', onChange, label = 'Search', placeholder = 'Search', className, delay = 350 }) {
  const [text, setText] = useState(value);
  const [previous, setPrevious] = useState(value);
  const timer = useRef(null);
  const id = useId();
  // Follows outside changes such as "Clear filters" or the back button.
  if (value !== previous) {
    setPrevious(value);
    if (value !== text.trim()) setText(value);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const send = (next, wait) => {
    clearTimeout(timer.current);
    if (wait) timer.current = setTimeout(() => onChange(next.trim()), wait);
    else onChange(next.trim());
  };
  return (
    <form role="search" className={cx('relative', className)} onSubmit={(e) => { e.preventDefault(); send(text, 0); }}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input id={id} type="search" className="input pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden" placeholder={placeholder} value={text} maxLength={100}
        onChange={(e) => { setText(e.target.value); send(e.target.value, delay); }} />
      {text && (
        <button type="button" aria-label="Clear search" className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-brand text-muted hover:text-ink" onClick={() => { setText(''); send('', 0); }}>
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
