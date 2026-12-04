// import { useSelector } from 'react-redux';
// import { PageContainer, PageHeader } from '@/components/layout/Page';
// import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
// import { FilterPanel } from '@/components/common/FilterPanel';
// import { Pagination } from '@/components/common/Pagination';
// import { NewsCard } from '@/components/cards/Cards';
// import { useApi } from '@/hooks/useApi';
// import { useQueryState } from '@/hooks/useQueryState';

// export default function NewsPage() {
//   const categories = useSelector((s) => s.settings.data?.taxonomies?.newsCategories);
//   const [query, update, clear] = useQueryState();
//   const state = useApi('/news', { params: { search: query.search, category: query.category, tag: query.tag, page: query.page, limit: 9 } });
//   return (
//     <>
//       <PageHeader title="News and updates" description="Success stories, announcements, project reports and notes from the field." />
//       <PageContainer>
//         <FilterPanel searchLabel="Search news" values={query} onChange={update} onClear={clear}
//           filters={[{ name: 'category', label: 'Category', all: 'All categories', options: categories ?? [] }]}>
//           {query.tag && <button type="button" className="btn btn-secondary btn-sm" onClick={() => update({ tag: '' })}>Tag: {query.tag} (remove)</button>}
//         </FilterPanel>
//         <h2 className="sr-only">Articles</h2>
//         <Async state={state} skeleton={<LoadingSkeleton variant="cards" count={6} />} empty={<EmptyState title="No articles match" message="Try another search or category." />}>
//           {(items, meta) => (
//             <>
//               <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{items.map((a) => <NewsCard key={a._id} article={a} />)}</div>
//               <Pagination meta={meta} onChange={(page) => { update({ page }); window.scrollTo({ top: 0 }); }} />
//             </>
//           )}
//         </Async>
//       </PageContainer>
//     </>
//   );
// }


import { useSelector } from 'react-redux';
import { motion, useReducedMotion } from 'motion/react';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Pagination } from '@/components/common/Pagination';
import { NewsCard } from '@/components/cards/Cards';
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

/** Parent that staggers <Item> children in on scroll. */
function Stagger({ className, children, gap = 0.09 }) {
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

/** Child of <Stagger>: springs up, tilts slightly, lifts on hover. */
function Item({ children }) {
  const reduced = useReducedMotion();
  if (reduced) return <div>{children}</div>;
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 50, scale: 0.92, rotate: -1.5 },
        show: { opacity: 1, y: 0, scale: 1, rotate: 0, transition: { duration: 0.75, ease } },
      }}
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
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

export default function NewsPage() {
  const reduced = useReducedMotion();
  const categories = useSelector((s) => s.settings.data?.taxonomies?.newsCategories);
  const [query, update, clear] = useQueryState();
  const state = useApi('/news', { params: { search: query.search, category: query.category, tag: query.tag, page: query.page, limit: 9 } });
  return (
    <>
      <PageHeader title="News and updates" description="Success stories, announcements, project reports and notes from the field." />
      <div className="relative isolate">
        <Backdrop />
        <PageContainer>
          <Reveal y={24}>
            <FilterPanel searchLabel="Search news" values={query} onChange={update} onClear={clear}
              filters={[{ name: 'category', label: 'Category', all: 'All categories', options: categories ?? [] }]}>
              {query.tag && (
                <motion.button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => update({ tag: '' })}
                  initial={reduced ? false : { opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 15 }}
                  whileHover={reduced ? undefined : { scale: 1.06 }}
                  whileTap={reduced ? undefined : { scale: 0.95 }}
                >
                  Tag: {query.tag} (remove)
                </motion.button>
              )}
            </FilterPanel>
          </Reveal>
          <h2 className="sr-only">Articles</h2>
          <Async state={state} skeleton={<LoadingSkeleton variant="cards" count={6} />} empty={<Reveal scale={0.94}><EmptyState title="No articles match" message="Try another search or category." /></Reveal>}>
            {(items, meta) => (
              <>
                {/* key = result ids, so the stagger replays on every filter or page change */}
                <Stagger key={items.map((a) => a._id).join('|')} className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3" gap={0.08}>
                  {items.map((a) => <Item key={a._id}><NewsCard article={a} /></Item>)}
                </Stagger>
                <Reveal y={20} delay={0.1}>
                  <Pagination meta={meta} onChange={(page) => { update({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
                </Reveal>
              </>
            )}
          </Async>
        </PageContainer>
      </div>
    </>
  );
}