import { Seo } from '@/components/common/Seo';

export function AdminPage({ title, description, actions, children }) {
  return (
    <>
      <Seo title={`${title} - Admin`} noindex />
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="!text-2xl">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </>
  );
}

export function Panel({ title, actions, children, className = '' }) {
  return (
    <section className={`panel p-4 sm:p-5 ${className}`}>
      {(title || actions) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2">{title && <h2 className="text-lg">{title}</h2>}{actions}</div>}
      {children}
    </section>
  );
}

/** Label and value rows used on detail screens. Empty values are left out. */
export function Details({ rows, className = '' }) {
  return (
    <dl className={`rule-list text-sm ${className}`}>
      {rows.filter((r) => r && r[1] !== undefined && r[1] !== null && r[1] !== '').map(([term, value]) => (
        <div key={term} className="grid gap-0.5 py-2.5 sm:grid-cols-[11rem_1fr] sm:gap-3">
          <dt className="text-muted">{term}</dt>
          <dd className="min-w-0 font-medium break-words whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="mb-5 flex flex-wrap gap-x-1 border-b border-line">
      {tabs.map(([key, text]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)}
          className={`-mb-px min-h-11 border-b-3 px-3 text-sm font-semibold ${value === key ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'}`}>
          {text}
        </button>
      ))}
    </div>
  );
}
