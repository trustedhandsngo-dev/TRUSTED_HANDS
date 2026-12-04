import { money, plural } from '@/utils/format';

/** Campaign progress drawn on a ruled scale. Only verified donations ever fill it. */
export function Ledger({ raised = 0, target = 0, donors, progress, showFigures = true }) {
  const percent = progress ?? (target > 0 ? (raised / target) * 100 : 0);
  const shown = Math.max(0, Math.min(100, percent));
  return (
    <div>
      {showFigures && (
        <p className="mb-2 flex flex-wrap items-baseline gap-x-2 text-sm">
          <strong className="font-display text-lg tabular-nums">{money(raised)}</strong>
          <span className="text-muted">verified of {money(target)}</span>
        </p>
      )}
      <div className="ledger" role="progressbar" aria-label="Verified funding" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shown)} aria-valuetext={`${percent.toFixed(percent % 1 ? 1 : 0)} percent of ${money(target)} verified`}>
        <span className="ledger-fill" data-empty={shown === 0} style={{ width: `${shown}%` }} />
      </div>
      <p className="mt-2 flex justify-between gap-3 text-[0.8125rem] text-muted">
        <span>{percent.toFixed(percent % 1 ? 1 : 0)}% reached</span>
        {donors !== undefined && <span>{plural(donors, 'donor')}</span>}
      </p>
    </div>
  );
}
