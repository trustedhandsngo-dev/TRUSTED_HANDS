// import { PageContainer, PageHeader, SectionHeading } from '@/components/layout/Page';
// import { ButtonLink } from '@/components/common/Button';
// import { useSelector } from 'react-redux';
// import { useApi } from '@/hooks/useApi';
// import { ContentBody } from '@/components/common/ContentBody';
// import { NewsCard } from '@/components/cards/Cards';
// import { Notice } from '@/components/common/Feedback';
// import { Questions } from './ContentPage';
// import { useAuth } from '@/hooks/useAuth';
// import { SKILLS } from '@/constants';

// const STEPS = [
//   ['Apply', 'Tell us about your skills, interests and time. Creating your sign-in is part of the form.'],
//   ['Review', 'A coordinator reads your application and may ask for more information.'],
//   ['Approval', 'You receive an email when a decision is made. Your status is also shown when you sign in.'],
//   ['Take part', 'Once approved, your dashboard shows tasks, events, attendance and certificates.'],
// ];

// export default function VolunteerPage() {
//   const { user } = useAuth();
//   const volunteer = user?.userType === 'volunteer';
//   const info = useApi('/pages/volunteer-information');
//   const stories = useApi('/news', { params: { category: 'Volunteer Stories', limit: 3 } });
//   const areas = useSelector((state) => state.settings.data?.taxonomies?.workingAreas) ?? [];
//   return (
//     <>
//       <PageHeader title="Volunteer with us" description={info.data?.summary || 'Give a few hours or a particular skill. There is no fee to volunteer.'}>
//         <div className="mt-6 flex flex-wrap gap-3">
//           {volunteer ? <ButtonLink to="/volunteer/dashboard">Open my dashboard</ButtonLink> : (
//             <>
//               <ButtonLink to="/volunteer/register">Apply to volunteer</ButtonLink>
//               <ButtonLink to="/volunteer/login" variant="secondary">Sign in</ButtonLink>
//             </>
//           )}
//         </div>
//       </PageHeader>
//       <PageContainer>
//         {info.data?.content && (
//           <div className="mb-12 max-w-3xl">
//             {info.data.needsReview && <Notice tone="warning" className="mb-4" title="Draft text">This starter text has not yet been reviewed by the organisation.</Notice>}
//             <ContentBody text={info.data.content} />
//           </div>
//         )}
//         <div className="grid gap-12 lg:grid-cols-2">
//           <section>
//             <SectionHeading title="How joining works" />
//             <ol className="space-y-6 border-l-3 border-secondary/30 pl-6">
//               {STEPS.map(([title, body], i) => (
//                 <li key={title} className="relative">
//                   <span className="absolute -left-[2.45rem] grid size-8 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary" aria-hidden="true">{i + 1}</span>
//                   <h3>{title}</h3><p className="text-muted">{body}</p>
//                 </li>
//               ))}
//             </ol>
//           </section>
//           <section>
//             <SectionHeading title="Skills we can use" description="Choose any that fit. Willingness to help in the community counts too." />
//             <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">{SKILLS.map((s) => <li key={s} className="border-t border-line py-3 font-semibold">{s}</li>)}</ul>
//             {areas.length > 0 && (
//               <>
//                 <h3 className="mt-8">Where you can help</h3>
//                 <ul className="mt-2 flex flex-wrap gap-2">{areas.map((a) => <li key={a} className="rounded-full border border-line px-3 py-1 text-sm">{a}</li>)}</ul>
//               </>
//             )}
//             <p className="mt-6 text-sm">Please read the <ButtonLink to="/volunteer-guidelines" variant="secondary" size="sm">volunteer guidelines</ButtonLink></p>
//           </section>
//         </div>
//         {stories.data?.length > 0 && (
//           <section className="mt-16" aria-labelledby="volunteer-stories">
//             <SectionHeading id="volunteer-stories" title="Volunteer stories" action={<ButtonLink to="/news?category=Volunteer%20Stories" variant="secondary" size="sm">All stories</ButtonLink>} />
//             <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{stories.data.map((a) => <NewsCard key={a._id} article={a} />)}</div>
//           </section>
//         )}
//         {info.data?.items?.length > 0 && (
//           <section className="mt-16 max-w-3xl" aria-labelledby="volunteer-faq">
//             <SectionHeading id="volunteer-faq" title="Volunteer questions" />
//             <Questions items={info.data.items} />
//           </section>
//         )}
//         <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
//           <p className="text-lg font-semibold">Ready to help?</p>
//           {volunteer ? <ButtonLink to="/volunteer/dashboard">Open my dashboard</ButtonLink> : <ButtonLink to="/volunteer/register">Apply to volunteer</ButtonLink>}
//         </div>
//       </PageContainer>
//     </>
//   );
// }


import { motion, useReducedMotion } from 'motion/react';
import { PageContainer, PageHeader, SectionHeading } from '@/components/layout/Page';
import { ButtonLink } from '@/components/common/Button';
import { useSelector } from 'react-redux';
import { useApi } from '@/hooks/useApi';
import { ContentBody } from '@/components/common/ContentBody';
import { NewsCard } from '@/components/cards/Cards';
import { Notice } from '@/components/common/Feedback';
import { Questions } from './ContentPage';
import { useAuth } from '@/hooks/useAuth';
import { SKILLS } from '@/constants';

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
function Stagger({ as: Tag = 'div', className, children, gap = 0.09 }) {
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

/** Child of <Stagger>: springs up (or in from the side), lifts on hover. */
function Item({ as: Tag = 'div', from = 0, lift = true, pop = false, className, children }) {
  const reduced = useReducedMotion();
  const M = motion[Tag];
  if (reduced) return <Tag className={className}>{children}</Tag>;
  return (
    <M
      className={className}
      variants={{
        hidden: pop ? { opacity: 0, scale: 0.5 } : { opacity: 0, x: from, y: from ? 0 : 40, scale: 0.95 },
        show: pop
          ? { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 260, damping: 15 } }
          : { opacity: 1, x: 0, y: 0, scale: 1, transition: { duration: 0.7, ease } },
      }}
      whileHover={lift ? (pop ? { scale: 1.1, y: -2 } : { y: -5 }) : undefined}
    >
      {children}
    </M>
  );
}

/** Buttons spring in one after another, lift on hover, press on tap. */
function Pop({ i = 0, children, onLoad = false }) {
  const reduced = useReducedMotion();
  if (reduced) return children;
  const when = onLoad ? { animate: { opacity: 1, y: 0, scale: 1 } } : { whileInView: { opacity: 1, y: 0, scale: 1 }, viewport };
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      {...when}
      transition={{ type: 'spring', stiffness: 140, damping: 14, delay: 0.15 + i * 0.1 }}
      whileHover={{ y: -3, scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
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

const STEPS = [
  ['Apply', 'Tell us about your skills, interests and time. Creating your sign-in is part of the form.'],
  ['Review', 'A coordinator reads your application and may ask for more information.'],
  ['Approval', 'You receive an email when a decision is made. Your status is also shown when you sign in.'],
  ['Take part', 'Once approved, your dashboard shows tasks, events, attendance and certificates.'],
];

export default function VolunteerPage() {
  const reduced = useReducedMotion();
  const { user } = useAuth();
  const volunteer = user?.userType === 'volunteer';
  const info = useApi('/pages/volunteer-information');
  const stories = useApi('/news', { params: { category: 'Volunteer Stories', limit: 3 } });
  const areas = useSelector((state) => state.settings.data?.taxonomies?.workingAreas) ?? [];
  return (
    <>
      <PageHeader title="Volunteer with us" description={info.data?.summary || 'Give a few hours or a particular skill. There is no fee to volunteer.'}>
        <div className="mt-6 flex flex-wrap gap-3">
          {volunteer ? <Pop onLoad i={0}><ButtonLink to="/volunteer/dashboard">Open my dashboard</ButtonLink></Pop> : (
            <>
              <Pop onLoad i={0}><ButtonLink to="/volunteer/register">Apply to volunteer</ButtonLink></Pop>
              <Pop onLoad i={1}><ButtonLink to="/volunteer/login" variant="secondary">Sign in</ButtonLink></Pop>
            </>
          )}
        </div>
      </PageHeader>
      <div className="relative isolate">
        <Backdrop />
        <PageContainer>
          {info.data?.content && (
            <Reveal className="mb-12 max-w-3xl" y={40}>
              {info.data.needsReview && <Notice tone="warning" className="mb-4" title="Draft text">This starter text has not yet been reviewed by the organisation.</Notice>}
              <ContentBody text={info.data.content} />
            </Reveal>
          )}
          <div className="grid gap-12 lg:grid-cols-2">
            <section>
              <Reveal x={-40} y={0}><SectionHeading title="How joining works" /></Reveal>
              <div className="relative">
                {/* Timeline line that draws itself downward (replaces the static border-l) */}
                {reduced ? (
                  <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-secondary/30" />
                ) : (
                  <motion.span
                    aria-hidden
                    className="absolute inset-y-0 left-0 w-[3px] origin-top bg-secondary/30"
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={viewport}
                    transition={{ duration: 1.6, ease }}
                  />
                )}
                <Stagger as="ol" className="space-y-6 pl-6" gap={0.2}>
                  {STEPS.map(([title, body], i) => (
                    <Item as="li" from={-50} lift={false} key={title} className="relative">
                      <motion.span
                        className="absolute -left-[2.45rem] grid size-8 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary"
                        aria-hidden="true"
                        initial={reduced ? false : { scale: 0, rotate: -120 }}
                        whileInView={{ scale: 1, rotate: 0 }}
                        viewport={viewport}
                        transition={{ type: 'spring', stiffness: 220, damping: 13, delay: 0.2 + i * 0.2 }}
                        whileHover={reduced ? undefined : { rotate: 360, scale: 1.15 }}
                      >
                        {i + 1}
                      </motion.span>
                      <h3>{title}</h3><p className="text-muted">{body}</p>
                    </Item>
                  ))}
                </Stagger>
              </div>
            </section>
            <section>
              <Reveal x={40} y={0}><SectionHeading title="Skills we can use" description="Choose any that fit. Willingness to help in the community counts too." /></Reveal>
              <Stagger as="ul" className="grid grid-cols-1 gap-x-6 sm:grid-cols-2" gap={0.05}>
                {SKILLS.map((s) => <Item as="li" from={40} lift={false} key={s} className="border-t border-line py-3 font-semibold">{s}</Item>)}
              </Stagger>
              {areas.length > 0 && (
                <>
                  <Reveal><h3 className="mt-8">Where you can help</h3></Reveal>
                  <Stagger as="ul" className="mt-2 flex flex-wrap gap-2" gap={0.06}>
                    {areas.map((a) => <Item as="li" pop key={a} className="rounded-full border border-line px-3 py-1 text-sm">{a}</Item>)}
                  </Stagger>
                </>
              )}
              <Reveal delay={0.1}><p className="mt-6 text-sm">Please read the <ButtonLink to="/volunteer-guidelines" variant="secondary" size="sm">volunteer guidelines</ButtonLink></p></Reveal>
            </section>
          </div>
          {stories.data?.length > 0 && (
            <section className="mt-16" aria-labelledby="volunteer-stories">
              <Reveal><SectionHeading id="volunteer-stories" title="Volunteer stories" action={<ButtonLink to="/news?category=Volunteer%20Stories" variant="secondary" size="sm">All stories</ButtonLink>} /></Reveal>
              <Stagger className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3" gap={0.12}>
                {stories.data.map((a) => <Item key={a._id}><NewsCard article={a} /></Item>)}
              </Stagger>
            </section>
          )}
          {info.data?.items?.length > 0 && (
            <section className="mt-16 max-w-3xl" aria-labelledby="volunteer-faq">
              <Reveal><SectionHeading id="volunteer-faq" title="Volunteer questions" /></Reveal>
              <Reveal delay={0.1}><Questions items={info.data.items} /></Reveal>
            </section>
          )}
          <div className="relative mt-16 flex flex-wrap items-center justify-between gap-4 pt-8">
            {reduced ? (
              <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line" />
            ) : (
              <motion.span
                aria-hidden
                className="absolute inset-x-0 top-0 h-px origin-left bg-line"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={viewport}
                transition={{ duration: 1.2, ease }}
              />
            )}
            <Reveal x={-40} y={0}><p className="text-lg font-semibold">Ready to help?</p></Reveal>
            <Pop i={1}>
              {volunteer ? <ButtonLink to="/volunteer/dashboard">Open my dashboard</ButtonLink> : <ButtonLink to="/volunteer/register">Apply to volunteer</ButtonLink>}
            </Pop>
          </div>
        </PageContainer>
      </div>
    </>
  );
}