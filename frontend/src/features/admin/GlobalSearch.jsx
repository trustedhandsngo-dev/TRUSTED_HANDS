import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Search } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';

/** Searches every record type the signed-in person is allowed to see. */
export function GlobalSearch({ autoFocus }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const term = useDebounce(text.trim(), 300);
  const state = useApi('/admin/search', { params: { q: term }, enabled: term.length >= 2 });
  const ref = useRef(null);
  const id = useId();
  const { key } = useLocation();
  const [seen, setSeen] = useState(key);
  if (seen !== key) { setSeen(key); setOpen(false); setText(''); }

  useEffect(() => {
    const outside = (event) => { if (!ref.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);

  const showing = open && term.length >= 2;
  return (
    <form ref={ref} role="search" className="relative min-w-0 flex-1 sm:max-w-md" onSubmit={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <label htmlFor={id} className="sr-only">Search records</label>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input id={id} type="search" className="input pl-9" placeholder="Search records" value={text} maxLength={100} autoFocus={autoFocus} autoComplete="off"
        onFocus={() => setOpen(true)} onChange={(e) => { setText(e.target.value); setOpen(true); }} />
      {showing && (
        <div className="absolute inset-x-0 z-40 mt-1 max-h-96 overflow-y-auto rounded-brand border border-line bg-white p-1.5 shadow-lift">
          <p className="sr-only" role="status">{state.data ? `${state.data.length} results` : 'Searching'}</p>
          {state.error && <p className="p-3 text-sm text-danger">{state.error.message}</p>}
          {!state.data && !state.error && <p className="p-3 text-sm text-muted">Searching…</p>}
          {state.data?.length === 0 && <p className="p-3 text-sm text-muted">Nothing matches “{term}”.</p>}
          <ul>
            {state.data?.map((result, index) => (
              <li key={`${result.url}-${index}`}>
                <Link to={result.url} onClick={() => setOpen(false)} className="block rounded-brand px-3 py-2 text-sm hover:bg-tint">
                  <span className="block font-semibold break-words">{result.label}</span><span className="text-xs text-muted">{result.type}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
