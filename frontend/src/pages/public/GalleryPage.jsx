// import { Link } from 'react-router';
// import { useSelector } from 'react-redux';
// import { PageContainer, PageHeader } from '@/components/layout/Page';
// import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
// import { FilterPanel } from '@/components/common/FilterPanel';
// import { Pagination } from '@/components/common/Pagination';
// import { MediaImage } from '@/components/common/MediaImage';
// import { GalleryGrid } from '@/components/cards/GalleryGrid';
// import { Button } from '@/components/common/Button';
// import { SampleBadge } from '@/components/common/StatusBadge';
// import { useApi } from '@/hooks/useApi';
// import { useQueryState } from '@/hooks/useQueryState';
// import { plural } from '@/utils/format';

// const TABS = [['albums', 'Albums'], ['image', 'Photos'], ['video', 'Videos']];

// export default function GalleryPage() {
//   const categories = useSelector((s) => s.settings.data?.taxonomies?.galleryCategories);
//   const [query, update] = useQueryState();
//   const view = TABS.some(([k]) => k === query.view) ? query.view : 'albums';
//   const albums = useApi('/gallery', { params: { category: query.category, scope: query.scope, search: query.search, page: query.page, limit: 12 }, enabled: view === 'albums' });
//   const media = useApi('/gallery/media', { params: { type: view, category: query.category, page: query.page, limit: 24 }, enabled: view !== 'albums' });
//   const pager = (page) => { update({ page }); window.scrollTo({ top: 0 }); };

//   return (
//     <>
//       <PageHeader title="Gallery" description="Photos and videos from campaigns, events and volunteers." />
//       <PageContainer>
//         <div role="group" aria-label="Show" className="mb-5 flex flex-wrap gap-2">
//           {TABS.map(([key, label]) => <Button key={key} size="sm" variant={view === key ? 'primary' : 'secondary'} aria-pressed={view === key} onClick={() => update({ view: key === 'albums' ? '' : key, search: '', scope: '' })}>{label}</Button>)}
//         </div>
//         <FilterPanel search={view === 'albums' ? undefined : false} searchLabel="Search albums" values={query} onChange={update}
//           onClear={() => update({ search: '', category: '', scope: '' })}
//           filters={[
//             { name: 'category', label: 'Category', all: 'All categories', options: categories ?? [] },
//             ...(view === 'albums' ? [{ name: 'scope', label: 'Belongs to', all: 'Everything', options: [{ value: 'campaign', label: 'Campaigns' }, { value: 'event', label: 'Events' }] }] : []),
//           ]} />
//         <h2 className="sr-only">Results</h2>
//         {view === 'albums' ? (
//           <Async state={albums} skeleton={<LoadingSkeleton variant="cards" count={6} />} empty={<EmptyState title="No albums match" />}>
//             {(items, meta) => (
//               <>
//                 <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
//                   {items.map((album) => (
//                     <li key={album._id}>
//                       <Link to={`/gallery/${album.slug}`} className="group block rounded-brand">
//                         <MediaImage media={album.coverImage} alt="" sizes="(max-width: 640px) 100vw, 380px" />
//                         <h3 className="mt-3 underline-offset-4 group-hover:underline">{album.title}</h3>
//                       </Link>
//                       <p className="mt-1 flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted">
//                         <span className="font-semibold text-secondary">{album.category}</span>
//                         <span>{plural(album.imageCount, 'photo')}{album.videoCount ? ` and ${plural(album.videoCount, 'video')}` : ''}</span>
//                         <SampleBadge show={album.isSample} />
//                       </p>
//                     </li>
//                   ))}
//                 </ul>
//                 <Pagination meta={meta} onChange={pager} />
//               </>
//             )}
//           </Async>
//         ) : (
//           <Async state={media} skeleton={<LoadingSkeleton variant="cards" count={8} />} empty={<EmptyState title={view === 'video' ? 'No videos yet' : 'No photos yet'} />}>
//             {(items, meta) => <><GalleryGrid key={view} items={items} /><Pagination meta={meta} onChange={pager} /></>}
//           </Async>
//         )}
//       </PageContainer>
//     </>
//   );
// }


import { Link } from 'react-router';
import { useSelector } from 'react-redux';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Pagination } from '@/components/common/Pagination';
import { MediaImage } from '@/components/common/MediaImage';
import { GalleryGrid } from '@/components/cards/GalleryGrid';
import { Button } from '@/components/common/Button';
import { SampleBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useQueryState } from '@/hooks/useQueryState';
import { plural } from '@/utils/format';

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
function Stagger({ as: Tag = 'div', className, children, gap = 0.08 }) {
  const reduced = useReducedMotion();
  const M = motion[Tag];
  if (reduced) return <Tag className={className}>{children}</Tag>;
  return (
    <M
      className={className}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
      initial="hidden"
      whileInView="show"
      viewport={viewport}
    >
      {children}
    </M>
  );
}

/** Child of <Stagger>: springs up with a slight tilt, lifts on hover. */
function Item({ as: Tag = 'div', children }) {
  const reduced = useReducedMotion();
  const M = motion[Tag];
  if (reduced) return <Tag>{children}</Tag>;
  return (
    <M
      variants={{
        hidden: { opacity: 0, y: 50, scale: 0.92, rotate: 1.5 },
        show: { opacity: 1, y: 0, scale: 1, rotate: 0, transition: { duration: 0.75, ease } },
      }}
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
    >
      {children}
    </M>
  );
}

/** Tab button: springs in, lifts on hover, presses on tap. */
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

/** Cross-fade/slide when switching between Albums, Photos and Videos. */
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

const TABS = [['albums', 'Albums'], ['image', 'Photos'], ['video', 'Videos']];

export default function GalleryPage() {
  const categories = useSelector((s) => s.settings.data?.taxonomies?.galleryCategories);
  const [query, update] = useQueryState();
  const view = TABS.some(([k]) => k === query.view) ? query.view : 'albums';
  const albums = useApi('/gallery', { params: { category: query.category, scope: query.scope, search: query.search, page: query.page, limit: 12 }, enabled: view === 'albums' });
  const media = useApi('/gallery/media', { params: { type: view, category: query.category, page: query.page, limit: 24 }, enabled: view !== 'albums' });
  const pager = (page) => { update({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <>
      <PageHeader title="Gallery" description="Photos and videos from campaigns, events and volunteers." />
      <div className="relative isolate">
        <Backdrop />
        <PageContainer>
          <div role="group" aria-label="Show" className="mb-5 flex flex-wrap gap-2">
            {TABS.map(([key, label], i) => (
              <Pop key={key} i={i}>
                <Button size="sm" variant={view === key ? 'primary' : 'secondary'} aria-pressed={view === key} onClick={() => update({ view: key === 'albums' ? '' : key, search: '', scope: '' })}>{label}</Button>
              </Pop>
            ))}
          </div>
          <Reveal y={24}>
            <FilterPanel search={view === 'albums' ? undefined : false} searchLabel="Search albums" values={query} onChange={update}
              onClear={() => update({ search: '', category: '', scope: '' })}
              filters={[
                { name: 'category', label: 'Category', all: 'All categories', options: categories ?? [] },
                ...(view === 'albums' ? [{ name: 'scope', label: 'Belongs to', all: 'Everything', options: [{ value: 'campaign', label: 'Campaigns' }, { value: 'event', label: 'Events' }] }] : []),
              ]} />
          </Reveal>
          <h2 className="sr-only">Results</h2>
          <AnimatePresence mode="wait" initial={false}>
            <ViewSwitch viewKey={view} key={view}>
              {view === 'albums' ? (
                <Async state={albums} skeleton={<LoadingSkeleton variant="cards" count={6} />} empty={<Reveal scale={0.94}><EmptyState title="No albums match" /></Reveal>}>
                  {(items, meta) => (
                    <>
                      {/* key = result ids, so the stagger replays on every filter or page change */}
                      <Stagger as="ul" key={items.map((a) => a._id).join('|')} className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((album) => (
                          <Item as="li" key={album._id}>
                            <Link to={`/gallery/${album.slug}`} className="group block rounded-brand">
                              {/* Cover zooms slowly on hover */}
                              <div className="overflow-hidden rounded-brand [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-110">
                                <MediaImage media={album.coverImage} alt="" sizes="(max-width: 640px) 100vw, 380px" />
                              </div>
                              <h3 className="mt-3 underline-offset-4 group-hover:underline">{album.title}</h3>
                            </Link>
                            <p className="mt-1 flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted">
                              <span className="font-semibold text-secondary">{album.category}</span>
                              <span>{plural(album.imageCount, 'photo')}{album.videoCount ? ` and ${plural(album.videoCount, 'video')}` : ''}</span>
                              <SampleBadge show={album.isSample} />
                            </p>
                          </Item>
                        ))}
                      </Stagger>
                      <Reveal y={20} delay={0.1}><Pagination meta={meta} onChange={pager} /></Reveal>
                    </>
                  )}
                </Async>
              ) : (
                <Async state={media} skeleton={<LoadingSkeleton variant="cards" count={8} />} empty={<Reveal scale={0.94}><EmptyState title={view === 'video' ? 'No videos yet' : 'No photos yet'} /></Reveal>}>
                  {(items, meta) => (
                    <>
                      <Reveal scale={0.95}><GalleryGrid key={view} items={items} /></Reveal>
                      <Reveal y={20} delay={0.1}><Pagination meta={meta} onChange={pager} /></Reveal>
                    </>
                  )}
                </Async>
              )}
            </ViewSwitch>
          </AnimatePresence>
        </PageContainer>
      </div>
    </>
  );
}