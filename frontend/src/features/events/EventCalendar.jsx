import { Link } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { monthChanged } from '@/store/slices/eventSlice';
import { useApi } from '@/hooks/useApi';
import { Button } from '@/components/common/Button';
import { ErrorDisplay, LoadingSkeleton } from '@/components/common/Feedback';
import { dateRange } from '@/utils/format';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const shift = (month, by) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
/** Day of the month an instant falls on in India, as YYYY-MM-DD. */
const dayKey = (value) => new Date(value).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export function EventCalendar() {
  const dispatch = useDispatch();
  const month = useSelector((s) => s.event.month);
  const { data, error, loading, reload } = useApi('/events/calendar', { params: { month } });
  const [year, number] = month.split('-').map(Number);
  const title = new Date(year, number - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const offset = (new Date(year, number - 1, 1).getDay() + 6) % 7;
  const days = new Date(year, number, 0).getDate();
  const events = data?.month === month ? data.events : [];
  const on = (day) => {
    const key = `${month}-${String(day).padStart(2, '0')}`;
    return events.filter((e) => dayKey(e.startDate) <= key && dayKey(e.endDate ?? e.startDate) >= key);
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Button variant="secondary" size="sm" icon={ChevronLeft} onClick={() => dispatch(monthChanged(shift(month, -1)))} aria-label="Previous month">Earlier</Button>
        <h2 className="text-xl" aria-live="polite">{title}</h2>
        <Button variant="secondary" size="sm" onClick={() => dispatch(monthChanged(shift(month, 1)))} aria-label="Next month">Later<ChevronRight className="size-4" aria-hidden="true" /></Button>
      </div>
      {error ? <ErrorDisplay error={error} onRetry={reload} /> : loading && !events.length ? <LoadingSkeleton variant="rows" count={4} /> : (
        <>
          <div className="panel hidden overflow-hidden md:block" aria-hidden="true">
            <div className="grid grid-cols-7 border-b border-line bg-tint text-sm font-semibold">{WEEKDAYS.map((d) => <div key={d} className="p-2">{d}</div>)}</div>
            <div className="grid grid-cols-7">
              {Array.from({ length: offset }, (_, i) => <div key={`blank-${i}`} className="min-h-24 border-r border-b border-line bg-paper" />)}
              {Array.from({ length: days }, (_, i) => i + 1).map((day) => (
                <div key={day} className="min-h-24 min-w-0 border-r border-b border-line p-1.5">
                  <span className="text-xs text-muted">{day}</span>
                  {on(day).map((e) => <Link key={e._id} to={`/events/${e.slug}`} tabIndex={-1} className="mt-1 block truncate rounded-brand bg-primary px-1.5 py-1 text-xs text-on-primary" title={e.title}>{e.title}</Link>)}
                </div>
              ))}
            </div>
          </div>
          {events.length === 0 ? <p className="mt-4 text-muted">No events in {title}.</p> : (
            <ul className="mt-4 rule-list border-y border-line" aria-label={`Events in ${title}`}>
              {events.map((e) => (
                <li key={e._id} className="py-3">
                  <Link to={`/events/${e.slug}`} className="link">{e.title}</Link>
                  <span className="block text-sm text-muted">{dateRange(e.startDate, e.endDate)}{e.location ? `, ${e.location}` : ''}{e.status !== 'Scheduled' ? ` (${e.status})` : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
