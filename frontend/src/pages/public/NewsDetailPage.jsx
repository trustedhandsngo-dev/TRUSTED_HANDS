// import { Link, useParams } from 'react-router';
// import { useSelector } from 'react-redux';
// import { useApi } from '@/hooks/useApi';
// import { ErrorDisplay, LoadingSkeleton } from '@/components/common/Feedback';
// import { Breadcrumbs } from '@/components/common/Breadcrumbs';
// import { Seo, breadcrumbLd } from '@/components/common/Seo';
// import { MediaImage } from '@/components/common/MediaImage';
// import { ContentBody } from '@/components/common/ContentBody';
// import { ShareButtons } from '@/components/common/ShareButtons';
// import { SampleBadge } from '@/components/common/StatusBadge';
// import { NewsCard } from '@/components/cards/Cards';
// import { NotFound } from './NotFoundPage';
// import { absoluteUrl } from '@/hooks/useMeta';
// import { imageUrl } from '@/services/files';
// import { date } from '@/utils/format';

// export default function NewsDetailPage() {
//   const { slug } = useParams();
//   const publisher = useSelector((s) => s.organization.data?.name);
//   const { data, error, reload } = useApi(`/news/${encodeURIComponent(slug)}`);

//   if (error?.status === 404) return <NotFound title="Article not found" message="It may have been unpublished." action={{ to: '/news', label: 'See all news' }} />;
//   if (error) return <div className="container-page py-12"><ErrorDisplay error={error} onRetry={reload} /></div>;
//   if (!data) return <div className="container-page py-12"><LoadingSkeleton count={8} /></div>;

//   const { article, related } = data;
//   const path = `/news/${article.slug}`;
//   const crumbs = [{ label: 'Home', to: '/' }, { label: 'News', to: '/news' }, { label: article.title }];
//   const jsonLd = [breadcrumbLd(crumbs), {
//     '@context': 'https://schema.org', '@type': 'Article', headline: article.title, description: article.excerpt, datePublished: article.publishedAt, dateModified: article.updatedAt,
//     author: { '@type': 'Person', name: article.author }, publisher: publisher ? { '@type': 'Organization', name: publisher } : undefined,
//     image: article.featuredImage ? [absoluteUrl(imageUrl(article.featuredImage, 1600))] : undefined, mainEntityOfPage: absoluteUrl(path),
//   }];

//   return (
//     <div className="container-page py-8">
//       <Seo title={article.seoTitle || article.title} description={article.seoDescription || article.excerpt} image={article.featuredImage} path={path} type="article" jsonLd={jsonLd} />
//       <article className="mx-auto max-w-3xl">
//         <Breadcrumbs items={crumbs} className="mb-5" />
//         <p className="mb-2 flex flex-wrap items-center gap-3 text-sm">
//           <Link className="link" to={`/news?category=${encodeURIComponent(article.category)}`}>{article.category}</Link>
//           <time className="text-muted" dateTime={article.publishedAt}>{date(article.publishedAt)}</time>
//           <SampleBadge show={article.isSample} />
//         </p>
//         <h1>{article.title}</h1>
//         <p className="mt-3 text-lg text-muted">{article.excerpt}</p>
//         <p className="mt-3 text-sm">By {article.author}</p>
//         <MediaImage media={article.featuredImage} priority className="mt-6" sizes="(max-width: 800px) 100vw, 768px" />
//         <ContentBody text={article.content} className="mt-8" />
//         {article.campaign && <p className="mt-8">Related campaign: <Link className="link" to={`/campaigns/${article.campaign.slug}`}>{article.campaign.title}</Link></p>}
//         {article.tags?.length > 0 && (
//           <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tags">
//             {article.tags.map((t) => <li key={t}><Link to={`/news?tag=${encodeURIComponent(t)}`} className="inline-flex min-h-8 items-center rounded-full border border-line bg-white px-3 text-sm hover:border-primary">{t}</Link></li>)}
//           </ul>
//         )}
//         <div className="mt-8 border-t border-line pt-6"><ShareButtons title={article.title} path={path} label="Share this article" /></div>
//       </article>
//       {related?.length > 0 && (
//         <section className="mt-14 border-t border-line pt-8"><h2 className="mb-6">Related articles</h2>
//           <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{related.map((a) => <NewsCard key={a._id} article={a} />)}</div>
//         </section>
//       )}
//     </div>
//   );
// }



import { Link, useParams } from 'react-router';
import { useSelector } from 'react-redux';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useApi } from '@/hooks/useApi';
import { ErrorDisplay, LoadingSkeleton } from '@/components/common/Feedback';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Seo, breadcrumbLd } from '@/components/common/Seo';
import { MediaImage } from '@/components/common/MediaImage';
import { ContentBody } from '@/components/common/ContentBody';
import { ShareButtons } from '@/components/common/ShareButtons';
import { SampleBadge } from '@/components/common/StatusBadge';
import { NewsCard } from '@/components/cards/Cards';
import { NotFound } from './NotFoundPage';
import { absoluteUrl } from '@/hooks/useMeta';
import { imageUrl } from '@/services/files';
import { date } from '@/utils/format';
import { cx } from '@/utils/cx';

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

/** Same as Reveal but plays immediately on load (for above-the-fold content). */
function Rise({ as: Tag = 'div', children, className, delay = 0, x = 0 }) {
  const reduced = useReducedMotion();
  const M = motion[Tag];
  if (reduced) return <Tag className={className}>{children}</Tag>;
  return (
    <M
      className={className}
      initial={{ opacity: 0, x, y: 22 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.7, delay, ease }}
    >
      {children}
    </M>
  );
}

/** Parent that staggers <Item> children in on scroll. */
function Stagger({ as: Tag = 'div', className, children, gap = 0.09, ...rest }) {
  const reduced = useReducedMotion();
  const M = motion[Tag];
  if (reduced) return <Tag className={className} {...rest}>{children}</Tag>;
  return (
    <M
      {...rest}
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

/** Child of <Stagger>: springs up (or pops), lifts on hover. */
function Item({ as: Tag = 'div', pop = false, className, children }) {
  const reduced = useReducedMotion();
  const M = motion[Tag];
  if (reduced) return <Tag className={className}>{children}</Tag>;
  return (
    <M
      className={className}
      variants={{
        hidden: pop ? { opacity: 0, scale: 0.5 } : { opacity: 0, y: 50, scale: 0.92, rotate: -1.5 },
        show: pop
          ? { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 260, damping: 15 } }
          : { opacity: 1, y: 0, scale: 1, rotate: 0, transition: { duration: 0.75, ease } },
      }}
      whileHover={pop ? { scale: 1.08, y: -2 } : { y: -8, scale: 1.02 }}
    >
      {children}
    </M>
  );
}

/** Curtain reveal + zoom-settle for the featured image. */
function MediaReveal({ children, className }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={cx('overflow-hidden rounded-brand', className)}
      initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.4 }}
      animate={{ clipPath: 'inset(0 0% 0 0%)', opacity: 1 }}
      transition={{ duration: 1.2, delay: 0.5, ease }}
    >
      <motion.div
        initial={{ scale: 1.25 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.8, delay: 0.5, ease }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Headline: words rise one by one, like the hero. */
function AnimatedTitle({ text }) {
  const reduced = useReducedMotion();
  if (reduced) return <h1>{text}</h1>;
  const words = String(text ?? '').split(' ').filter(Boolean);
  return (
    <h1 aria-label={text} className="flex flex-wrap gap-x-[0.28em]">
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-1 align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: '115%', rotate: 5, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.75, delay: 0.1 + i * 0.06, ease }}
          >
            {w}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

/** Reading-progress bar pinned to the top of the screen (uses the theme accent). */
function ReadingProgress() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  if (reduced) return null;
  return <motion.div aria-hidden style={{ scaleX }} className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-accent" />;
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

/** Rule that draws itself across on scroll (replaces a static border-t). */
function DrawLine() {
  const reduced = useReducedMotion();
  if (reduced) return <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line" />;
  return (
    <motion.span
      aria-hidden
      className="absolute inset-x-0 top-0 h-px origin-left bg-line"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={viewport}
      transition={{ duration: 1.2, ease }}
    />
  );
}

/* ===================================================================== */

export default function NewsDetailPage() {
  const { slug } = useParams();
  const publisher = useSelector((s) => s.organization.data?.name);
  const { data, error, reload } = useApi(`/news/${encodeURIComponent(slug)}`);

  if (error?.status === 404) return <NotFound title="Article not found" message="It may have been unpublished." action={{ to: '/news', label: 'See all news' }} />;
  if (error) return <div className="container-page py-12"><ErrorDisplay error={error} onRetry={reload} /></div>;
  if (!data) return <div className="container-page py-12"><LoadingSkeleton count={8} /></div>;

  const { article, related } = data;
  const path = `/news/${article.slug}`;
  const crumbs = [{ label: 'Home', to: '/' }, { label: 'News', to: '/news' }, { label: article.title }];
  const jsonLd = [breadcrumbLd(crumbs), {
    '@context': 'https://schema.org', '@type': 'Article', headline: article.title, description: article.excerpt, datePublished: article.publishedAt, dateModified: article.updatedAt,
    author: { '@type': 'Person', name: article.author }, publisher: publisher ? { '@type': 'Organization', name: publisher } : undefined,
    image: article.featuredImage ? [absoluteUrl(imageUrl(article.featuredImage, 1600))] : undefined, mainEntityOfPage: absoluteUrl(path),
  }];

  return (
    <div className="relative isolate container-page py-8">
      <ReadingProgress />
      <Backdrop />
      <Seo title={article.seoTitle || article.title} description={article.seoDescription || article.excerpt} image={article.featuredImage} path={path} type="article" jsonLd={jsonLd} />
      <article className="mx-auto max-w-3xl">
        <Rise x={-30}><Breadcrumbs items={crumbs} className="mb-5" /></Rise>
        <Rise as="p" delay={0.1} className="mb-2 flex flex-wrap items-center gap-3 text-sm">
          <Link className="link" to={`/news?category=${encodeURIComponent(article.category)}`}>{article.category}</Link>
          <time className="text-muted" dateTime={article.publishedAt}>{date(article.publishedAt)}</time>
          <SampleBadge show={article.isSample} />
        </Rise>
        <AnimatedTitle text={article.title} />
        <Rise as="p" delay={0.35} className="mt-3 text-lg text-muted">{article.excerpt}</Rise>
        <Rise as="p" delay={0.45} className="mt-3 text-sm">By {article.author}</Rise>
        <MediaReveal className="mt-6">
          <MediaImage media={article.featuredImage} priority sizes="(max-width: 800px) 100vw, 768px" />
        </MediaReveal>
        <Reveal y={40}><ContentBody text={article.content} className="mt-8" /></Reveal>
        {article.campaign && (
          <Reveal x={-40} y={0}><p className="mt-8">Related campaign: <Link className="link" to={`/campaigns/${article.campaign.slug}`}>{article.campaign.title}</Link></p></Reveal>
        )}
        {article.tags?.length > 0 && (
          <Stagger as="ul" className="mt-6 flex flex-wrap gap-2" gap={0.06} aria-label="Tags">
            {article.tags.map((t) => <Item as="li" pop key={t}><Link to={`/news?tag=${encodeURIComponent(t)}`} className="inline-flex min-h-8 items-center rounded-full border border-line bg-white px-3 text-sm hover:border-primary">{t}</Link></Item>)}
          </Stagger>
        )}
        <div className="relative mt-8 pt-6">
          <DrawLine />
          <Reveal delay={0.1}><ShareButtons title={article.title} path={path} label="Share this article" /></Reveal>
        </div>
      </article>
      {related?.length > 0 && (
        <section className="relative mt-14 pt-8">
          <DrawLine />
          <Reveal x={-40} y={0}><h2 className="mb-6">Related articles</h2></Reveal>
          <Stagger className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3" gap={0.12}>
            {related.map((a) => <Item key={a._id}><NewsCard article={a} /></Item>)}
          </Stagger>
        </section>
      )}
    </div>
  );
}