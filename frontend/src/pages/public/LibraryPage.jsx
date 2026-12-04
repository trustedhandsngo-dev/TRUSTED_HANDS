// import { useState } from 'react';
// import { useSelector } from 'react-redux';
// import { toast } from 'sonner';
// import { PageContainer, PageHeader } from '@/components/layout/Page';
// import { Async, EmptyState, ErrorDisplay, LoadingSkeleton, Spinner } from '@/components/common/Feedback';
// import { FilterPanel } from '@/components/common/FilterPanel';
// import { Pagination } from '@/components/common/Pagination';
// import { DocumentRow } from '@/components/cards/Cards';
// import { Modal } from '@/components/common/Modal';
// import { useApi } from '@/hooks/useApi';
// import { useBlobUrl } from '@/hooks/useBlobUrl';
// import { useQueryState } from '@/hooks/useQueryState';
// import { downloadFile } from '@/services/files';
// import { readError } from '@/services/api';

// function Preview({ item }) {
//   const { url, type, failed } = useBlobUrl(item.fileUrl);
//   if (failed) return <ErrorDisplay error="The preview could not be opened. Try downloading the file instead." />;
//   if (!url) return <Spinner label="Opening preview" />;
//   if (type.startsWith('image/')) return <img src={url} alt={item.title} className="mx-auto max-h-[70dvh]" />;
//   return (
//     <>
//       <iframe src={url} title={`Preview of ${item.title}`} className="h-[70dvh] w-full rounded-brand border border-line" />
//       <p className="hint">If nothing appears, <a className="link" href={url} target="_blank" rel="noopener noreferrer">open the document in a new tab</a>.</p>
//     </>
//   );
// }

// export default function LibraryPage() {
//   const categories = useSelector((s) => s.settings.data?.taxonomies?.libraryCategories);
//   const [query, update, clear] = useQueryState();
//   const [preview, setPreview] = useState(null);
//   const [busy, setBusy] = useState('');
//   const state = useApi('/library', { params: { search: query.search, category: query.category, sort: query.sort, page: query.page, limit: 10 } });

//   const download = async (item) => {
//     setBusy(item._id);
//     try {
//       await downloadFile(item.fileUrl, `${item.slug}.${item.fileType?.split('/').pop() ?? 'file'}`, { download: 1 });
//     } catch (error) {
//       toast.error(readError(error).message);
//     } finally {
//       setBusy('');
//     }
//   };

//   return (
//     <>
//       <PageHeader title="Digital library" description="Reports, publications, policies and awareness material you can read or download." />
//       <PageContainer>
//         <FilterPanel searchLabel="Search documents" values={query} onChange={update} onClear={clear} filters={[
//           { name: 'category', label: 'Category', all: 'All categories', options: categories ?? [] },
//           { name: 'sort', label: 'Sort by', all: 'Newest first', options: [{ value: 'publicationDate', label: 'Oldest first' }, { value: 'title', label: 'Title A to Z' }] },
//         ]} />
//         <h2 className="sr-only">Documents</h2>
//         <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={5} />} empty={<EmptyState title="No documents match" message="Try another search or category." />}>
//           {(items, meta) => (
//             <>
//               <div className="rule-list border-y border-line">{items.map((d) => <DocumentRow key={d._id} document={d} busy={busy === d._id} onPreview={setPreview} onDownload={download} />)}</div>
//               <Pagination meta={meta} onChange={(page) => update({ page })} />
//             </>
//           )}
//         </Async>
//       </PageContainer>
//       <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.title ?? 'Preview'} size="xl">{preview && <Preview item={preview} />}</Modal>
//     </>
//   );
// }


import { useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { motion, useReducedMotion } from 'motion/react';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { Async, EmptyState, ErrorDisplay, LoadingSkeleton, Spinner } from '@/components/common/Feedback';
import { FilterPanel } from '@/components/common/FilterPanel';
import { Pagination } from '@/components/common/Pagination';
import { DocumentRow } from '@/components/cards/Cards';
import { Modal } from '@/components/common/Modal';
import { useApi } from '@/hooks/useApi';
import { useBlobUrl } from '@/hooks/useBlobUrl';
import { useQueryState } from '@/hooks/useQueryState';
import { downloadFile } from '@/services/files';
import { readError } from '@/services/api';

/* ---------- Motion helpers (theme tokens only, no new colors) ---------- */

const ease = [0.22, 1, 0.36, 1];

const reveal = (reduced, { x = 0, y = 22 } = {}) => ({
  hidden: reduced ? {} : { opacity: 0, x, y },
  show: { opacity: 1, x: 0, y: 0, transition: { duration: 0.55, ease } },
});

const stagger = (reduced, gap = 0.07, delay = 0.05) => ({
  hidden: {},
  show: { transition: reduced ? {} : { staggerChildren: gap, delayChildren: delay } },
});

/** One document row: slides in, tints on hover and draws an accent bar down its left edge. */
function AnimatedRow({ reduced, children }) {
  return (
    <motion.div
      variants={reveal(reduced, { x: -28, y: 0 })}
      whileHover={reduced ? undefined : 'hover'}
      className="relative transition-colors hover:bg-secondary/5"
    >
      {!reduced && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-2 left-0 w-1 origin-top rounded-full bg-accent"
          style={{ scaleY: 0 }}
          variants={{ hover: { scaleY: 1, transition: { duration: 0.3, ease } } }}
        />
      )}
      {children}
    </motion.div>
  );
}

function Preview({ item }) {
  const reduced = useReducedMotion();
  const { url, type, failed } = useBlobUrl(item.fileUrl);
  if (failed) return <ErrorDisplay error="The preview could not be opened. Try downloading the file instead." />;
  if (!url) return <Spinner label="Opening preview" />;
  if (type.startsWith('image/')) {
    return (
      <motion.img
        src={url}
        alt={item.title}
        className="mx-auto max-h-[70dvh]"
        initial={reduced ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease }}
      />
    );
  }
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
    >
      <iframe src={url} title={`Preview of ${item.title}`} className="h-[70dvh] w-full rounded-brand border border-line" />
      <p className="hint">If nothing appears, <a className="link" href={url} target="_blank" rel="noopener noreferrer">open the document in a new tab</a>.</p>
    </motion.div>
  );
}

export default function LibraryPage() {
  const reduced = useReducedMotion();
  const categories = useSelector((s) => s.settings.data?.taxonomies?.libraryCategories);
  const [query, update, clear] = useQueryState();
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState('');
  const state = useApi('/library', { params: { search: query.search, category: query.category, sort: query.sort, page: query.page, limit: 10 } });

  const download = async (item) => {
    setBusy(item._id);
    try {
      await downloadFile(item.fileUrl, `${item.slug}.${item.fileType?.split('/').pop() ?? 'file'}`, { download: 1 });
    } catch (error) {
      toast.error(readError(error).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <PageHeader title="Digital library" description="Reports, publications, policies and awareness material you can read or download." />

      <div className="relative isolate overflow-hidden">
        {/* Decorative background: dotted grid + drifting blobs */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 text-secondary/20 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
          {!reduced && (
            <>
              <motion.span
                className="absolute -left-24 top-24 size-72 rounded-full bg-secondary/10 blur-3xl"
                animate={{ x: [0, 50, 0], y: [0, 36, 0], scale: [1, 1.15, 1] }}
                transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.span
                className="absolute -right-24 bottom-16 size-96 rounded-full bg-accent/15 blur-3xl"
                animate={{ x: [0, -50, 0], y: [0, -36, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
              />
            </>
          )}
        </div>

        <PageContainer>
          {/* Filters drop in */}
          <motion.div
            variants={reveal(reduced, { y: -18 })}
            initial="hidden"
            animate="show"
          >
            <FilterPanel searchLabel="Search documents" values={query} onChange={update} onClear={clear} filters={[
              { name: 'category', label: 'Category', all: 'All categories', options: categories ?? [] },
              { name: 'sort', label: 'Sort by', all: 'Newest first', options: [{ value: 'publicationDate', label: 'Oldest first' }, { value: 'title', label: 'Title A to Z' }] },
            ]} />
          </motion.div>

          <h2 className="sr-only">Documents</h2>
          <Async
            state={state}
            skeleton={<LoadingSkeleton variant="rows" count={5} />}
            empty={
              <motion.div variants={reveal(reduced, { y: 20 })} initial="hidden" animate="show">
                <EmptyState title="No documents match" message="Try another search or category." />
              </motion.div>
            }
          >
            {(items, meta) => (
              <>
                {/* Keyed on the current query so rows re-stagger whenever results change */}
                <motion.div
                  key={`${query.search ?? ''}|${query.category ?? ''}|${query.sort ?? ''}|${meta?.page ?? query.page ?? 1}`}
                  className="rule-list border-y border-line"
                  variants={stagger(reduced)}
                  initial="hidden"
                  animate="show"
                >
                  {items.map((d) => (
                    <AnimatedRow key={d._id} reduced={reduced}>
                      <DocumentRow document={d} busy={busy === d._id} onPreview={setPreview} onDownload={download} />
                    </AnimatedRow>
                  ))}
                </motion.div>

                <motion.div
                  variants={reveal(reduced, { y: 16 })}
                  initial="hidden"
                  animate="show"
                  transition={{ delay: 0.4 }}
                >
                  <Pagination meta={meta} onChange={(page) => update({ page })} />
                </motion.div>
              </>
            )}
          </Async>
        </PageContainer>
      </div>

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.title ?? 'Preview'} size="xl">{preview && <Preview item={preview} />}</Modal>
    </>
  );
}