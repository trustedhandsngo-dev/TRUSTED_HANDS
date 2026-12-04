// import { Download, FileText } from 'lucide-react';
// import { useSelector, useDispatch } from 'react-redux';
// import { PageContainer, PageHeader } from '@/components/layout/Page';
// import { ErrorDisplay, LoadingSkeleton } from '@/components/common/Feedback';
// import { MediaImage } from '@/components/common/MediaImage';
// import { ButtonLink } from '@/components/common/Button';
// import { SampleBadge } from '@/components/common/StatusBadge';
// import { TeamCard } from '@/components/cards/Cards';
// import { GalleryGrid } from '@/components/cards/GalleryGrid';
// import { useApi } from '@/hooks/useApi';
// import { fetchOrganization } from '@/store/slices/organizationSlice';
// import { fileUrl } from '@/services/files';

// function Block({ id, title, children }) {
//   return <section aria-labelledby={id} className="grid gap-5 border-t border-line py-10 lg:grid-cols-[15rem_1fr] lg:gap-10"><h2 id={id} className="text-2xl">{title}</h2><div className="min-w-0">{children}</div></section>;
// }
// const Prose = ({ children }) => <p className="max-w-[68ch] text-[1.0625rem] leading-[1.75] whitespace-pre-line">{children}</p>;
// const Terms = ({ items }) => (
//   <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
//     {items.map((item, i) => <div key={`${item.title}-${i}`} className="border-l-3 border-accent pl-4"><dt className="font-display font-bold">{item.title}</dt><dd className="text-sm text-muted">{item.description}</dd></div>)}
//   </dl>
// );

// export default function AboutPage() {
//   const dispatch = useDispatch();
//   const { data: org, status, error } = useSelector((s) => s.organization);
//   const team = useApi('/team');
//   const reports = useApi('/library', { params: { category: 'Annual Reports', limit: 20 } });
//   const documents = useApi('/library', { params: { category: 'NGO Registration Documents', limit: 20 } });

//   if (status === 'failed') return <div className="container-page py-12"><ErrorDisplay error={error} onRetry={() => dispatch(fetchOrganization({ force: true }))} /></div>;
//   if (!org) return <div className="container-page py-12"><LoadingSkeleton count={8} /></div>;
//   const has = (list) => list?.length > 0;
//   const groups = ['Leadership', 'Team'].map((g) => [g, (team.data ?? []).filter((m) => m.group === g)]).filter(([, m]) => m.length);
//   const founder = org.founder?.name ? org.founder : null;

//   return (
//     <>
//       <PageHeader title={`About ${org.name}`} description={org.tagline} crumbs={[{ label: 'About' }]}>
//         <p className="mt-3"><SampleBadge show={org.isSample} /></p>
//       </PageHeader>
//       <PageContainer>
//         {(org.introduction || org.description) && <p className="mb-10 max-w-3xl font-display text-xl leading-relaxed sm:text-2xl">{org.introduction || org.description}</p>}
//         {org.history && <Block id="history" title="Our history"><Prose>{org.history}</Prose></Block>}
//         {(org.mission || org.vision) && (
//           <Block id="mission" title="Mission and vision">
//             <div className="grid gap-8 sm:grid-cols-2">
//               {org.mission && <div><h3 className="mb-2">Mission</h3><p>{org.mission}</p></div>}
//               {org.vision && <div><h3 className="mb-2">Vision</h3><p>{org.vision}</p></div>}
//             </div>
//           </Block>
//         )}
//         {has(org.values) && <Block id="values" title="Values"><Terms items={org.values} /></Block>}
//         {has(org.objectives) && <Block id="objectives" title="Objectives"><ul className="list-disc space-y-2 pl-5 marker:text-secondary">{org.objectives.map((o) => <li key={o}>{o}</li>)}</ul></Block>}
//         {org.approach && <Block id="approach" title="How we work"><Prose>{org.approach}</Prose></Block>}
//         {has(org.areasOfWork) && <Block id="areas" title="Areas of work"><Terms items={org.areasOfWork} /></Block>}
//         {founder && (
//           <Block id="founder" title="From the founder">
//             <div className="grid gap-6 sm:grid-cols-[12rem_1fr]">
//               {founder.photo && <MediaImage media={founder.photo} alt={founder.name} ratio="aspect-[4/5]" className="max-w-48 self-start" sizes="192px" />}
//               <div>
//                 {founder.message && <blockquote className="font-display text-xl leading-relaxed">“{founder.message}”</blockquote>}
//                 <p className="mt-3 font-semibold">{founder.name}</p>
//                 <p className="text-sm text-muted">{founder.designation}</p>
//                 {founder.biography && <p className="mt-3 whitespace-pre-line">{founder.biography}</p>}
//               </div>
//             </div>
//           </Block>
//         )}
//         {groups.map(([group, members]) => (
//           <Block key={group} id={group.toLowerCase()} title={group === 'Team' ? 'Our team' : 'Leadership'}>
//             <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">{members.map((m) => <TeamCard key={m._id} member={m} />)}</div>
//           </Block>
//         ))}
//         {team.error && <Block id="team-error" title="Our team"><ErrorDisplay error={team.error} onRetry={team.reload} /></Block>}
//         {has(org.structure) && <Block id="structure" title="How we are organised"><Terms items={org.structure} /></Block>}
//         {has(org.achievements) && <Block id="achievements" title="Achievements"><Terms items={org.achievements.map((a) => ({ title: [a.title, a.year].filter(Boolean).join(', '), description: a.description }))} /></Block>}
//         {has(org.awards) && (
//           <Block id="awards" title="Awards and recognition">
//             <ul className="grid gap-6 sm:grid-cols-2">
//               {org.awards.map((a, i) => <li key={`${a.title}-${i}`}>{a.image && <MediaImage media={a.image} className="mb-3" />}<h3>{[a.title, a.year].filter(Boolean).join(', ')}</h3><p className="text-sm text-muted">{a.description}</p></li>)}
//             </ul>
//           </Block>
//         )}
//         <Block id="registration" title="Registration details">
//           {has(org.registrations) ? (
//             <dl className="rule-list border-y border-line">
//               {org.registrations.map((r, i) => (
//                 <div key={`${r.label}-${i}`} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr]">
//                   <dt className="font-semibold">{r.label}</dt>
//                   <dd><span className="break-all">{r.number}</span>{r.notes && <span className="block text-sm text-muted">{r.notes}</span>}
//                     {r.document?.url && <a className="link mt-1 inline-flex items-center gap-1 text-sm" href={fileUrl(r.document.url)} target="_blank" rel="noopener noreferrer"><FileText className="size-4" aria-hidden="true" />View document</a>}</dd>
//                 </div>
//               ))}
//             </dl>
//           ) : <p className="text-muted">Registration details have not been published yet.</p>}
//           {org.tax?.enabled80G && org.tax.statement && <p className="mt-4">{org.tax.statement}{org.tax.approvalNumber ? ` (${org.tax.approvalNumber})` : ''}</p>}
//         </Block>
//         {has(reports.data) && (
//           <Block id="annual-reports" title="Annual reports">
//             <ul className="rule-list border-y border-line">
//               {reports.data.map((d) => <li key={d._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{d.title}</span><ButtonLink to={`/library?search=${encodeURIComponent(d.title)}`} variant="secondary" size="sm" icon={Download} aria-label={`Open ${d.title} in the library`}>Open in library</ButtonLink></li>)}
//             </ul>
//           </Block>
//         )}
//         {has(documents.data) && (
//           <Block id="documents" title="Documents">
//             <ul className="rule-list border-y border-line">
//               {documents.data.map((d) => <li key={d._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{d.title}</span><ButtonLink to={`/library?search=${encodeURIComponent(d.title)}`} variant="secondary" size="sm" icon={Download} aria-label={`Open ${d.title} in the library`}>Open in library</ButtonLink></li>)}
//             </ul>
//           </Block>
//         )}
//         {has(org.photos) && <Block id="photos" title="Photos"><GalleryGrid items={org.photos.filter(Boolean)} className="!grid-cols-2 md:!grid-cols-3" /></Block>}
//         <div className="flex flex-wrap gap-3 border-t border-line pt-8">
//           <ButtonLink to="/donate">Donate now</ButtonLink>
//           <ButtonLink to="/volunteer" variant="secondary">Volunteer with us</ButtonLink>
//           <ButtonLink to="/library" variant="secondary">Reports and publications</ButtonLink>
//         </div>
//       </PageContainer>
//     </>
//   );
// }


import { Download, FileText } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, useReducedMotion } from 'motion/react';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { ErrorDisplay, LoadingSkeleton } from '@/components/common/Feedback';
import { MediaImage } from '@/components/common/MediaImage';
import { ButtonLink } from '@/components/common/Button';
import { SampleBadge } from '@/components/common/StatusBadge';
import { TeamCard } from '@/components/cards/Cards';
import { GalleryGrid } from '@/components/cards/GalleryGrid';
import { useApi } from '@/hooks/useApi';
import { fetchOrganization } from '@/store/slices/organizationSlice';
import { fileUrl } from '@/services/files';
import { cx } from '@/utils/cx';

/* =====================================================================
   ANIMATION HELPERS — motion only; all colors still come from theme tokens
   (same helpers as the home page; move them to a shared file if you like)
   ===================================================================== */
const ease = [0.22, 1, 0.36, 1];
const viewport = { once: true, margin: '-70px' };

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
function Item({ as: Tag = 'div', from = 0, lift = true, className, children }) {
  const reduced = useReducedMotion();
  const M = motion[Tag];
  if (reduced) return <Tag className={className}>{children}</Tag>;
  return (
    <M
      className={className}
      variants={{
        hidden: { opacity: 0, x: from, y: from ? 0 : 40, scale: 0.95 },
        show: { opacity: 1, x: 0, y: 0, scale: 1, transition: { duration: 0.7, ease } },
      }}
      whileHover={lift ? { y: -5 } : undefined}
    >
      {children}
    </M>
  );
}

/** Curtain reveal + zoom-settle + hover zoom for images. */
function MediaReveal({ children, className }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={cx('overflow-hidden rounded-brand', className)}
      initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.4 }}
      whileInView={{ clipPath: 'inset(0 0% 0 0%)', opacity: 1 }}
      viewport={viewport}
      transition={{ duration: 1.1, ease }}
    >
      <motion.div
        initial={{ scale: 1.25 }}
        whileInView={{ scale: 1 }}
        viewport={viewport}
        transition={{ duration: 1.6, ease }}
        whileHover={{ scale: 1.04 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Buttons spring in one after another, lift on hover, press on tap. */
function Pop({ i = 0, children }) {
  const reduced = useReducedMotion();
  if (reduced) return children;
  return (
    <motion.div
      initial={{ opacity: 0, y: 22, scale: 0.9 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={viewport}
      transition={{ type: 'spring', stiffness: 140, damping: 14, delay: 0.15 + i * 0.1 }}
      whileHover={{ y: -3, scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
    >
      {children}
    </motion.div>
  );
}

/* ===================================================================== */

function Block({ id, title, children }) {
  const reduced = useReducedMotion();
  return (
    <section aria-labelledby={id} className="relative grid gap-5 py-10 lg:grid-cols-[15rem_1fr] lg:gap-10">
      {/* Top rule that draws itself in (replaces the static border-t) */}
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
      <Reveal x={-40} y={0}>
        <h2 id={id} className="text-2xl">{title}</h2>
        {!reduced && (
          <motion.span
            aria-hidden
            className="mt-2 block h-[3px] w-12 origin-left rounded-full bg-accent"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={viewport}
            transition={{ duration: 0.8, delay: 0.3, ease }}
          />
        )}
      </Reveal>
      <Reveal className="min-w-0" delay={0.12}>{children}</Reveal>
    </section>
  );
}

const Prose = ({ children }) => <p className="max-w-[68ch] text-[1.0625rem] leading-[1.75] whitespace-pre-line">{children}</p>;

const Terms = ({ items }) => (
  <Stagger as="dl" className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
    {items.map((item, i) => (
      <Item key={`${item.title}-${i}`} className="border-l-3 border-accent pl-4">
        <dt className="font-display font-bold">{item.title}</dt>
        <dd className="text-sm text-muted">{item.description}</dd>
      </Item>
    ))}
  </Stagger>
);

const DocList = ({ items }) => (
  <Stagger as="ul" className="rule-list border-y border-line" gap={0.07}>
    {items.map((d) => (
      <Item as="li" from={-50} lift={false} key={d._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <span>{d.title}</span>
        <motion.span whileHover={{ x: 4 }} whileTap={{ scale: 0.96 }}>
          <ButtonLink to={`/library?search=${encodeURIComponent(d.title)}`} variant="secondary" size="sm" icon={Download} aria-label={`Open ${d.title} in the library`}>Open in library</ButtonLink>
        </motion.span>
      </Item>
    ))}
  </Stagger>
);

export default function AboutPage() {
  const dispatch = useDispatch();
  const { data: org, status, error } = useSelector((s) => s.organization);
  const team = useApi('/team');
  const reports = useApi('/library', { params: { category: 'Annual Reports', limit: 20 } });
  const documents = useApi('/library', { params: { category: 'NGO Registration Documents', limit: 20 } });

  if (status === 'failed') return <div className="container-page py-12"><ErrorDisplay error={error} onRetry={() => dispatch(fetchOrganization({ force: true }))} /></div>;
  if (!org) return <div className="container-page py-12"><LoadingSkeleton count={8} /></div>;
  const has = (list) => list?.length > 0;
  const groups = ['Leadership', 'Team'].map((g) => [g, (team.data ?? []).filter((m) => m.group === g)]).filter(([, m]) => m.length);
  const founder = org.founder?.name ? org.founder : null;

  return (
    <>
      <PageHeader title={`About ${org.name}`} description={org.tagline} crumbs={[{ label: 'About' }]}>
        <Reveal delay={0.2} y={14}><p className="mt-3"><SampleBadge show={org.isSample} /></p></Reveal>
      </PageHeader>
      <PageContainer>
        {(org.introduction || org.description) && (
          <Reveal y={40}>
            <p className="mb-10 max-w-3xl font-display text-xl leading-relaxed sm:text-2xl">{org.introduction || org.description}</p>
          </Reveal>
        )}
        {org.history && <Block id="history" title="Our history"><Prose>{org.history}</Prose></Block>}
        {(org.mission || org.vision) && (
          <Block id="mission" title="Mission and vision">
            <Stagger className="grid gap-8 sm:grid-cols-2" gap={0.15}>
              {org.mission && <Item><h3 className="mb-2">Mission</h3><p>{org.mission}</p></Item>}
              {org.vision && <Item><h3 className="mb-2">Vision</h3><p>{org.vision}</p></Item>}
            </Stagger>
          </Block>
        )}
        {has(org.values) && <Block id="values" title="Values"><Terms items={org.values} /></Block>}
        {has(org.objectives) && (
          <Block id="objectives" title="Objectives">
            <Stagger as="ul" className="list-disc space-y-2 pl-5 marker:text-secondary" gap={0.08}>
              {org.objectives.map((o) => <Item as="li" from={-40} lift={false} key={o}>{o}</Item>)}
            </Stagger>
          </Block>
        )}
        {org.approach && <Block id="approach" title="How we work"><Prose>{org.approach}</Prose></Block>}
        {has(org.areasOfWork) && <Block id="areas" title="Areas of work"><Terms items={org.areasOfWork} /></Block>}
        {founder && (
          <Block id="founder" title="From the founder">
            <div className="grid gap-6 sm:grid-cols-[12rem_1fr]">
              {founder.photo && (
                <MediaReveal className="max-w-48 self-start">
                  <MediaImage media={founder.photo} alt={founder.name} ratio="aspect-[4/5]" sizes="192px" />
                </MediaReveal>
              )}
              <Stagger gap={0.12}>
                {founder.message && <Item lift={false}><blockquote className="font-display text-xl leading-relaxed">“{founder.message}”</blockquote></Item>}
                <Item lift={false}><p className="mt-3 font-semibold">{founder.name}</p></Item>
                <Item lift={false}><p className="text-sm text-muted">{founder.designation}</p></Item>
                {founder.biography && <Item lift={false}><p className="mt-3 whitespace-pre-line">{founder.biography}</p></Item>}
              </Stagger>
            </div>
          </Block>
        )}
        {groups.map(([group, members]) => (
          <Block key={group} id={group.toLowerCase()} title={group === 'Team' ? 'Our team' : 'Leadership'}>
            <Stagger className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4" gap={0.08}>
              {members.map((m) => <Item key={m._id}><TeamCard member={m} /></Item>)}
            </Stagger>
          </Block>
        ))}
        {team.error && <Block id="team-error" title="Our team"><ErrorDisplay error={team.error} onRetry={team.reload} /></Block>}
        {has(org.structure) && <Block id="structure" title="How we are organised"><Terms items={org.structure} /></Block>}
        {has(org.achievements) && <Block id="achievements" title="Achievements"><Terms items={org.achievements.map((a) => ({ title: [a.title, a.year].filter(Boolean).join(', '), description: a.description }))} /></Block>}
        {has(org.awards) && (
          <Block id="awards" title="Awards and recognition">
            <Stagger as="ul" className="grid gap-6 sm:grid-cols-2" gap={0.12}>
              {org.awards.map((a, i) => (
                <Item as="li" key={`${a.title}-${i}`}>
                  {a.image && <MediaReveal className="mb-3"><MediaImage media={a.image} /></MediaReveal>}
                  <h3>{[a.title, a.year].filter(Boolean).join(', ')}</h3>
                  <p className="text-sm text-muted">{a.description}</p>
                </Item>
              ))}
            </Stagger>
          </Block>
        )}
        <Block id="registration" title="Registration details">
          {has(org.registrations) ? (
            <Stagger as="dl" className="rule-list border-y border-line" gap={0.1}>
              {org.registrations.map((r, i) => (
                <Item from={-50} lift={false} key={`${r.label}-${i}`} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr]">
                  <dt className="font-semibold">{r.label}</dt>
                  <dd>
                    <span className="break-all">{r.number}</span>
                    {r.notes && <span className="block text-sm text-muted">{r.notes}</span>}
                    {r.document?.url && (
                      <motion.a whileHover={{ x: 4 }} className="link mt-1 inline-flex items-center gap-1 text-sm" href={fileUrl(r.document.url)} target="_blank" rel="noopener noreferrer">
                        <FileText className="size-4" aria-hidden="true" />View document
                      </motion.a>
                    )}
                  </dd>
                </Item>
              ))}
            </Stagger>
          ) : <p className="text-muted">Registration details have not been published yet.</p>}
          {org.tax?.enabled80G && org.tax.statement && <p className="mt-4">{org.tax.statement}{org.tax.approvalNumber ? ` (${org.tax.approvalNumber})` : ''}</p>}
        </Block>
        {has(reports.data) && <Block id="annual-reports" title="Annual reports"><DocList items={reports.data} /></Block>}
        {has(documents.data) && <Block id="documents" title="Documents"><DocList items={documents.data} /></Block>}
        {has(org.photos) && (
          <Block id="photos" title="Photos">
            <Reveal scale={0.94}><GalleryGrid items={org.photos.filter(Boolean)} className="!grid-cols-2 md:!grid-cols-3" /></Reveal>
          </Block>
        )}
        <div className="relative flex flex-wrap gap-3 pt-8">
          <Reveal className="absolute inset-x-0 top-0 h-px bg-line" y={0}><span /></Reveal>
          <Pop i={0}><ButtonLink to="/donate">Donate now</ButtonLink></Pop>
          <Pop i={1}><ButtonLink to="/volunteer" variant="secondary">Volunteer with us</ButtonLink></Pop>
          <Pop i={2}><ButtonLink to="/library" variant="secondary">Reports and publications</ButtonLink></Pop>
        </div>
      </PageContainer>
    </>
  );
}