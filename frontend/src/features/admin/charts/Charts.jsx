import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { count } from '@/utils/format';

/*
 * Series colours, checked for contrast on white and for colour-vision separation.
 * Green always means the confirmed outcome (verified, approved, attended).
 */
export const SERIES = { confirmed: '#23845B', waiting: '#C4861C', submitted: '#3B6FB6' };
const AXIS = { fontSize: 12, fill: '#5B6760' };
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 2 });

/** Whole, evenly spaced axis values such as 0, 500, 1000. */
export function niceTicks(data, series, parts = 4) {
  const max = Math.max(1, ...data.flatMap((row) => series.map((s) => Number(row[s.key]) || 0)));
  const rough = max / parts;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, Math.ceil([1, 2, 2.5, 5, 10].find((m) => m * power >= rough) * power));
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

/** "2026-11-30" or "2026-11" as a short readable label. */
export function periodLabel(period) {
  const text = String(period ?? '');
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(text);
  if (!match) return text;
  const [, year, month, day] = match;
  const value = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day ?? 1)));
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', month: 'short', ...(day ? { day: 'numeric' } : { year: '2-digit' }) }).format(value);
}

function Hover({ active, payload, label, format, labelFormat }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-brand border border-line bg-white px-3 py-2 text-sm shadow-lift">
      <p className="mb-1 font-semibold">{labelFormat(label)}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: entry.color }} aria-hidden="true" />
          <span className="text-muted">{entry.name}</span><strong className="ml-auto pl-3 tabular-nums">{format(entry.value)}</strong>
        </p>
      ))}
    </div>
  );
}

/** Every chart can be read as a table, so no value depends on colour or a pointer. */
function Frame({ data, series, format, labelKey, labelHeading, labelFormat, empty, summary, children }) {
  const [table, setTable] = useState(false);
  const nothing = !data.length || data.every((row) => series.every((s) => !row[s.key]));
  if (nothing) return <p className="rounded-brand border border-dashed border-line px-4 py-10 text-center text-sm text-muted">{empty}</p>;
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <ul className="flex flex-wrap gap-4 text-[0.8125rem]">
          {series.length > 1 && series.map((s) => <li key={s.key} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />{s.label}</li>)}
        </ul>
        <button type="button" className="link ml-auto min-h-9 text-[0.8125rem]" aria-pressed={table} onClick={() => setTable((v) => !v)}>{table ? 'Show chart' : 'Show table'}</button>
      </div>
      {table ? (
        <div className="max-h-72 overflow-auto rounded-brand border border-line">
          <table className="data-table">
            <thead><tr><th scope="col">{labelHeading}</th>{series.map((s) => <th key={s.key} scope="col" className="text-right">{s.label}</th>)}</tr></thead>
            <tbody>{data.map((row) => <tr key={row[labelKey]}><th scope="row" className="font-normal">{labelFormat(row[labelKey])}</th>{series.map((s) => <td key={s.key} className="text-right tabular-nums">{format(row[s.key] ?? 0)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : <div role="img" aria-label={summary}>{children}</div>}
    </div>
  );
}

const withColours = (series) => series.map((s) => ({ color: SERIES.confirmed, ...s }));
const totals = (data, series, format) => series.map((s) => `${s.label}: ${format(data.reduce((sum, row) => sum + (row[s.key] ?? 0), 0))} in total`).join('. ');

/** Grouped columns over time. */
export function ColumnChart({ data = [], series, format = count, labelKey = 'period', empty = 'Nothing recorded in this period.', height = 240 }) {
  const list = withColours(series);
  const ticks = niceTicks(data, list);
  return (
    <Frame data={data} series={list} format={format} labelKey={labelKey} labelHeading="Period" labelFormat={periodLabel} empty={empty} summary={`Column chart. ${totals(data, list, format)}.`}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: 0 }} barGap={2}>
          <CartesianGrid vertical={false} stroke="#E7EAE2" />
          <XAxis dataKey={labelKey} tickFormatter={periodLabel} tick={AXIS} tickLine={false} axisLine={{ stroke: '#C9CFC2' }} minTickGap={16} />
          <YAxis tickFormatter={(v) => compact.format(v)} tick={AXIS} tickLine={false} axisLine={false} width={44} ticks={ticks} domain={[0, ticks.at(-1)]} />
          <Tooltip cursor={{ fill: '#17201B', fillOpacity: 0.05 }} content={<Hover format={format} labelFormat={periodLabel} />} />
          {list.map((s) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </Frame>
  );
}

const shorten = (text) => (String(text).length > 36 ? `${String(text).slice(0, 35)}…` : String(text));
const same = (value) => String(value);

/** One measure compared across named things, longest first as supplied. */
export function RankChart({ data = [], series, format = count, labelKey = 'name', empty = 'Nothing recorded in this period.' }) {
  const list = withColours(series);
  const ticks = niceTicks(data, list);
  return (
    <Frame data={data} series={list} format={format} labelKey={labelKey} labelHeading="Name" labelFormat={same} empty={empty} summary={`Bar chart. ${data.map((r) => `${r[labelKey]}: ${format(r[list[0].key])}`).join('. ')}.`}>
      <ResponsiveContainer width="100%" height={Math.max(120, data.length * 42 + 32)}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid horizontal={false} stroke="#E7EAE2" />
          <XAxis type="number" ticks={ticks} domain={[0, ticks.at(-1)]} tickFormatter={(v) => compact.format(v)} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey={labelKey} tickFormatter={shorten} tick={AXIS} tickLine={false} axisLine={{ stroke: '#C9CFC2' }} width={150} interval={0} />
          <Tooltip cursor={{ fill: '#17201B', fillOpacity: 0.05 }} content={<Hover format={format} labelFormat={same} />} />
          {list.map((s) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </Frame>
  );
}
