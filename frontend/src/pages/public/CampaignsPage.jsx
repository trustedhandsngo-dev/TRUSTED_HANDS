// import { PageHeader, PageContainer } from '@/components/layout/Page';
// import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
// import { FilterPanel } from '@/components/common/FilterPanel';
// import { Pagination } from '@/components/common/Pagination';
// import { CampaignCard } from '@/components/cards/Cards';
// import { ButtonLink } from '@/components/common/Button';
// import { useApi } from '@/hooks/useApi';
// import { useQueryState } from '@/hooks/useQueryState';

// const SORTS = [
//   { value: 'newest', label: 'Newest' },
//   { value: 'ending', label: 'Ending soon' },
//   { value: 'target', label: 'Largest target' },
//   { value: 'funded', label: 'Most funded' },
// ];

// export default function CampaignsPage() {
//   const [query, update, clear] = useQueryState();
//   const categories = useApi('/categories');
//   const state = useApi('/campaigns', { params: { search: query.search, category: query.category, status: query.status, sort: query.sort || 'featured', page: query.page, limit: 9 } });

//   return (
//     <>
//       <PageHeader title="Campaigns" description="Choose where your support goes. Progress counts only donations that a person has verified." />
//       <PageContainer>
//         <FilterPanel searchLabel="Search campaigns" values={query} onChange={update} onClear={clear} filters={[
//           { name: 'category', label: 'Category', all: 'All categories', options: (categories.data ?? []).map((c) => ({ value: c.slug, label: c.name })) },
//           { name: 'status', label: 'Status', all: 'Open and completed', options: [{ value: 'Published', label: 'Open' }, { value: 'Completed', label: 'Completed' }] },
//           { name: 'sort', label: 'Sort by', all: 'Featured first', options: SORTS },
//         ]} />
//         <Async state={state} skeleton={<LoadingSkeleton variant="cards" count={6} />}
//           empty={<EmptyState title="No campaigns match" message="Try another search or category." action={<ButtonLink to="/donate" variant="secondary">Donate to general funds</ButtonLink>} />}>
//           {(items, meta) => (
//             <>
//               <h2 className="sr-only">Results</h2>
//               <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{items.map((c) => <CampaignCard key={c._id} campaign={c} />)}</div>
//               <Pagination meta={meta} onChange={(page) => { update({ page }); window.scrollTo({ top: 0 }); }} />
//             </>
//           )}
//         </Async>
//       </PageContainer>
//     </>
//   );
// }


import { motion, useReducedMotion } from 'motion/react';
import { PageHeader, PageContainer } from '@/components/layout/Page';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Pagination } from '@/components/common/Pagination';
import { CampaignCard } from '@/components/cards/Cards';
import { ButtonLink } from '@/components/common/Button';
import { useApi } from '@/hooks/useApi';
import { useQueryState } from '@/hooks/useQueryState';

/* =====================================================================
   ANIMATION HELPERS — motion only; all colors still come from theme tokens
   (same helpers as the home and About pages; move to a shared file if you like)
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
        hidden: { opacity: 0, y: 50, scale: 0.92, rotate: 1.5 },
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

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'ending', label: 'Ending soon' },
  { value: 'target', label: 'Largest target' },
  { value: 'funded', label: 'Most funded' },
];

export default function CampaignsPage() {
  const [query, update, clear] = useQueryState();
  const categories = useApi('/categories');
  const state = useApi('/campaigns', { params: { search: query.search, category: query.category, status: query.status, sort: query.sort || 'featured', page: query.page, limit: 9 } });

  return (
    <>
      <PageHeader title="Campaigns" description="Choose where your support goes. Progress counts only donations that a person has verified." />
      <div className="relative isolate">
        <Backdrop />
        <PageContainer>
          <Reveal y={24}>
            <FilterPanel searchLabel="Search campaigns" values={query} onChange={update} onClear={clear} filters={[
              { name: 'category', label: 'Category', all: 'All categories', options: (categories.data ?? []).map((c) => ({ value: c.slug, label: c.name })) },
              { name: 'status', label: 'Status', all: 'Open and completed', options: [{ value: 'Published', label: 'Open' }, { value: 'Completed', label: 'Completed' }] },
              { name: 'sort', label: 'Sort by', all: 'Featured first', options: SORTS },
            ]} />
          </Reveal>
          <Async state={state} skeleton={<LoadingSkeleton variant="cards" count={6} />}
            empty={<Reveal scale={0.94}><EmptyState title="No campaigns match" message="Try another search or category." action={<ButtonLink to="/donate" variant="secondary">Donate to general funds</ButtonLink>} /></Reveal>}>
            {(items, meta) => (
              <>
                <h2 className="sr-only">Results</h2>
                {/* key = result ids, so the stagger replays on every filter or page change */}
                <Stagger key={items.map((c) => c._id).join('|')} className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3" gap={0.08}>
                  {items.map((c) => <Item key={c._id}><CampaignCard campaign={c} /></Item>)}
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