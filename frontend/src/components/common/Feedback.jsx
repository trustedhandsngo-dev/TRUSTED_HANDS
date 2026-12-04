import { CircleAlert, CircleCheck, Inbox, Info, LoaderCircle, TriangleAlert } from 'lucide-react';
import { Button } from './Button';
import { cx } from '@/utils/cx';

export function Spinner({ label = 'Loading', className }) {
  return (
    <div role="status" className={cx('flex items-center justify-center gap-2 py-12 text-sm text-muted', className)}>
      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}

export function LoadingSkeleton({ variant = 'lines', count = 3, className }) {
  const items = Array.from({ length: count }, (_, i) => i);
  return (
    <div role="status" aria-label="Loading" className={cx(variant === 'cards' ? 'grid gap-8 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-3', className)}>
      {items.map((i) => (variant === 'cards' ? (
        <div key={i} className="space-y-3">
          <div className="skeleton aspect-[16/10]" />
          <div className="skeleton h-5 w-3/4" />
          <div className="skeleton h-4 w-full" />
        </div>
      ) : <div key={i} className={cx('skeleton', variant === 'rows' ? 'h-14' : 'h-4', variant !== 'rows' && i % 3 === 2 && 'w-2/3')} />))}
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', message, action, icon: Icon = Inbox, className }) {
  return (
    <div className={cx('rounded-brand border border-dashed border-line px-6 py-12 text-center', className)}>
      <Icon className="mx-auto mb-3 size-7 text-muted" aria-hidden="true" />
      <p className="font-display text-base font-bold">{title}</p>
      {message && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{message}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorDisplay({ error, onRetry, title = 'This could not be loaded', className }) {
  return (
    <div role="alert" className={cx('rounded-brand border border-danger/35 bg-danger/5 px-6 py-8 text-center', className)}>
      <CircleAlert className="mx-auto mb-2 size-6 text-danger" aria-hidden="true" />
      <p className="font-display text-base font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted">{typeof error === 'string' ? error : error?.message}</p>
      {onRetry && <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

const tones = {
  info: ['border-primary/25 bg-tint', Info, 'text-primary'],
  success: ['border-secondary/40 bg-secondary/8', CircleCheck, 'text-secondary'],
  warning: ['border-accent bg-accent/15', TriangleAlert, 'text-warn'],
  danger: ['border-danger/35 bg-danger/5', CircleAlert, 'text-danger'],
};

export function Notice({ tone = 'info', title, children, className, role }) {
  const [box, Icon, colour] = tones[tone];
  return (
    <div role={role ?? (tone === 'danger' ? 'alert' : undefined)} className={cx('flex gap-3 rounded-brand border px-4 py-3 text-sm', box, className)}>
      <Icon className={cx('mt-0.5 size-4.5 shrink-0', colour)} aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5' : undefined}>{children}</div>
      </div>
    </div>
  );
}

/** Chooses between loading, error, empty and content for a `useApi` result. */
export function Async({ state, skeleton, empty, isEmpty, children }) {
  const { data, error, reload, loading, meta } = state;
  if (error && !data) return <ErrorDisplay error={error} onRetry={reload} />;
  if (!data) return skeleton ?? <LoadingSkeleton />;
  const nothing = isEmpty ? isEmpty(data) : Array.isArray(data) && data.length === 0;
  return (
    <div aria-busy={loading || undefined} className={loading ? 'opacity-60 transition-opacity' : undefined}>
      {error && <Notice tone="danger" className="mb-4">{error.message} Showing the last results.</Notice>}
      {nothing && empty ? empty : children(data, meta)}
    </div>
  );
}
