import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';

export function Breadcrumbs({ items, className = '' }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-[0.8125rem] text-muted">
        {items.map((item, index) => (
          <li key={item.label} className="flex min-w-0 items-center gap-1">
            {index > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />}
            {item.to && index < items.length - 1
              ? <Link to={item.to} className="rounded-sm underline-offset-4 hover:text-ink hover:underline">{item.label}</Link>
              : <span aria-current={index === items.length - 1 ? 'page' : undefined} className="max-w-[60vw] truncate">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
