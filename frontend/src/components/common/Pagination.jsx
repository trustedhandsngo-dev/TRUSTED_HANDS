import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { count } from '@/utils/format';

export function Pagination({ meta, onChange, label = 'Pages' }) {
  if (!meta || !meta.total) return null;
  const { page, pages, total, limit } = meta;
  const first = (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);
  return (
    <nav aria-label={label} className="mt-6 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted" aria-live="polite">{first > total ? `Page ${page} is empty` : `Showing ${count(first)} to ${count(last)} of ${count(total)}`}</p>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={ChevronLeft} disabled={page <= 1} onClick={() => onChange(Math.min(page - 1, pages))}>Previous</Button>
          <span className="text-sm tabular-nums">Page {page} of {pages}</span>
          <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next<ChevronRight className="size-4" aria-hidden="true" /></Button>
        </div>
      )}
    </nav>
  );
}
