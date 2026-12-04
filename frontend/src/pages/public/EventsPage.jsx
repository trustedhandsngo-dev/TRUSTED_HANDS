// import { useDispatch, useSelector } from 'react-redux';
// import { CalendarDays, List } from 'lucide-react';
// import { PageContainer, PageHeader } from '@/components/layout/Page';
// import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
// import { FilterPanel } from '@/components/common/FilterPanel';
// import { Pagination } from '@/components/common/Pagination';
// import { EventCard } from '@/components/cards/Cards';
// import { Button } from '@/components/common/Button';
// import { EventCalendar } from '@/features/events/EventCalendar';
// import { viewChanged } from '@/store/slices/eventSlice';
// import { useApi } from '@/hooks/useApi';
// import { useQueryState } from '@/hooks/useQueryState';

// export default function EventsPage() {
//   const dispatch = useDispatch();
//   const view = useSelector((s) => s.event.view);
//   const categories = useSelector((s) => s.settings.data?.taxonomies?.eventCategories);
//   const [query, update, clear] = useQueryState();
//   const past = query.when === 'past';
//   const state = useApi('/events', { params: { search: query.search, category: query.category, when: query.when, page: query.page, limit: 8 }, enabled: view === 'list' });

//   return (
//     <>
//       <PageHeader title="Events" description="Health camps, drives, training and community meetings you can join." />
//       <PageContainer>
//         <div role="group" aria-label="View" className="mb-6 flex flex-wrap gap-2">
//           <Button variant={view === 'list' ? 'primary' : 'secondary'} size="sm" icon={List} aria-pressed={view === 'list'} onClick={() => dispatch(viewChanged('list'))}>List</Button>
//           <Button variant={view === 'calendar' ? 'primary' : 'secondary'} size="sm" icon={CalendarDays} aria-pressed={view === 'calendar'} onClick={() => dispatch(viewChanged('calendar'))}>Calendar</Button>
//         </div>
//         {view === 'calendar' ? <EventCalendar /> : (
//           <>
//             <FilterPanel searchLabel="Search events" values={query} onChange={update} onClear={clear} filters={[
//               { name: 'when', label: 'When', all: 'Upcoming', options: [{ value: 'past', label: 'Past events' }] },
//               { name: 'category', label: 'Category', all: 'All categories', options: categories ?? [] },
//             ]} />
//             <h2 className="sr-only">{past ? 'Past events' : 'Upcoming events'}</h2>
//             <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={4} />}
//               empty={<EmptyState title={past ? 'No past events match' : 'No upcoming events match'} message="Try a different search, or look at the calendar." />}>
//               {(items, meta) => (
//                 <>
//                   <div className="rule-list border-y border-line">{items.map((e) => <EventCard key={e._id} event={e} />)}</div>
//                   <Pagination meta={meta} onChange={(page) => update({ page })} />
//                 </>
//               )}
//             </Async>
//           </>
//         )}
//       </PageContainer>
//     </>
//   );
// }


import { useDispatch, useSelector } from 'react-redux';
import { CalendarDays, List } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Pagination } from '@/components/common/Pagination';
import { EventCard } from '@/components/cards/Cards';
import { Button } from '@/components/common/Button';
import { EventCalendar } from '@/features/events/EventCalendar';
import { viewChanged } from '@/store/slices/eventSlice';
import { useApi } from '@/hooks/useApi';
import { useQueryState } from '@/hooks/useQueryState';

/* =====================================================================
   ANIMATION HELPERS — motion only; all colors still come from theme tokens
   (same helpers as the other pages; move to a shared file if you like)
   ===================================================================== */
const ease = [0.22, 1, 0.36, 1];
const viewport = { once: true, margin: '-60px' };

/** Fade + slide + un-blur on scroll into view. */
function Reveal({ children, className, delay = 0, x = 0, y = 32, scale = 1 }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x, y, scale, filter: 'blur(8px)' }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={viewport}
      transition={{ duration: 0.85, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

/** Parent that staggers <Row> children in on scroll. */
function Stagger({ className, children, gap = 0.1 }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
      initial="hidden"
      whileInView="show"
      viewport={viewport}
    >
      {children}
    </motion.div>
  );
}

/** Event row: slides in from the left, nudges right on hover. */
function Row({ children }) {
  const reduced = useReducedMotion();
  if (reduced) return <div>{children}</div>;
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, x: -70, scale: 0.97 },
        show: { opacity: 1, x: 0, scale: 1, transition: { duration: 0.75, ease } },
      }}
      whileHover={{ x: 8 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
    >
      {children}
    </motion.div>
  );
}

/** View-toggle button: springs in, lifts on hover, presses on tap. */
function Pop({ i = 0, children }) {
  const reduced = useReducedMotion();
  if (reduced) return children;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.15 + i * 0.1 }}
      whileHover={{ y: -3, scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      {children}
    </motion.div>
  );
}

/** Cross-fade/slide between the list and calendar views. */
function ViewSwitch({ viewKey, children }) {
  const reduced = useReducedMotion();
  if (reduced) return <div>{children}</div>;
  return (
    <motion.div
      key={viewKey}
      initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }}
      transition={{ duration: 0.45, ease }}
    >
      {children}
    </motion.div>
  );
}

/** Page-level backdrop: dotted grid + drifting blobs, behind everything. */
function Backdrop() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 text-secondary/15 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <motion.span
        className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-secondary/10 blur-3xl"
        animate={{ x: [0, 50, 0], y: [0, 36, 0], scale: [1, 1.18, 1] }}
        transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.span
        className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
        animate={{ x: [0, -50, 0], y: [0, -36, 0], scale: [1, 1.2, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}

/* ===================================================================== */

export default function EventsPage() {
  const dispatch = useDispatch();
  const view = useSelector((s) => s.event.view);
  const categories = useSelector((s) => s.settings.data?.taxonomies?.eventCategories);
  const [query, update, clear] = useQueryState();
  const past = query.when === 'past';
  const state = useApi('/events', { params: { search: query.search, category: query.category, when: query.when, page: query.page, limit: 8 }, enabled: view === 'list' });

  return (
    <>
      <PageHeader title="Events" description="Health camps, drives, training and community meetings you can join." />
      <div className="relative isolate">
        <Backdrop />
        <PageContainer>
          <div role="group" aria-label="View" className="mb-6 flex flex-wrap gap-2">
            <Pop i={0}><Button variant={view === 'list' ? 'primary' : 'secondary'} size="sm" icon={List} aria-pressed={view === 'list'} onClick={() => dispatch(viewChanged('list'))}>List</Button></Pop>
            <Pop i={1}><Button variant={view === 'calendar' ? 'primary' : 'secondary'} size="sm" icon={CalendarDays} aria-pressed={view === 'calendar'} onClick={() => dispatch(viewChanged('calendar'))}>Calendar</Button></Pop>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {view === 'calendar' ? (
              <ViewSwitch viewKey="calendar"><EventCalendar /></ViewSwitch>
            ) : (
              <ViewSwitch viewKey="list">
                <Reveal y={24}>
                  <FilterPanel searchLabel="Search events" values={query} onChange={update} onClear={clear} filters={[
                    { name: 'when', label: 'When', all: 'Upcoming', options: [{ value: 'past', label: 'Past events' }] },
                    { name: 'category', label: 'Category', all: 'All categories', options: categories ?? [] },
                  ]} />
                </Reveal>
                <h2 className="sr-only">{past ? 'Past events' : 'Upcoming events'}</h2>
                <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={4} />}
                  empty={<Reveal scale={0.94}><EmptyState title={past ? 'No past events match' : 'No upcoming events match'} message="Try a different search, or look at the calendar." /></Reveal>}>
                  {(items, meta) => (
                    <>
                      {/* key = result ids, so the stagger replays on every filter or page change */}
                      <Stagger key={items.map((e) => e._id).join('|')} className="rule-list border-y border-line">
                        {items.map((e) => <Row key={e._id}><EventCard event={e} /></Row>)}
                      </Stagger>
                      <Reveal y={20} delay={0.1}><Pagination meta={meta} onChange={(page) => update({ page })} /></Reveal>
                    </>
                  )}
                </Async>
              </ViewSwitch>
            )}
          </AnimatePresence>
        </PageContainer>
      </div>
    </>
  );
}