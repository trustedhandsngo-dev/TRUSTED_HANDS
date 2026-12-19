// import { useSelector } from 'react-redux';
// import { Link } from 'react-router';
// import { motion, useReducedMotion } from 'motion/react';
// import { BadgeCheck, Mail, MapPin, Phone } from 'lucide-react';
// import { SectionHeading } from '@/components/layout/Page';
// import { ButtonLink, SmartLink } from '@/components/common/Button';
// import { MediaImage } from '@/components/common/MediaImage';
// import { ContentBody } from '@/components/common/ContentBody';
// import { Ledger } from '@/components/common/Ledger';
// import { SampleBadge } from '@/components/common/StatusBadge';
// import { CampaignCard, EventCard, NewsCard } from '@/components/cards/Cards';
// import { GalleryGrid } from '@/components/cards/GalleryGrid';
// import { SocialLinks } from '@/components/layout/Footer';
// import { NewsletterForm } from '@/features/inquiries/NewsletterForm';
// import { fileUrl } from '@/services/files';
// import { count } from '@/utils/format';
// import { cx } from '@/utils/cx';

// const backgrounds = { paper: 'bg-paper', white: 'bg-white', tint: 'bg-tint', dark: 'on-dark bg-primary text-on-primary' };

// function Buttons({ buttons, dark, className }) {
//   if (!buttons?.length) return null;
//   return (
//     <div className={cx('flex flex-wrap gap-3', className)}>
//       {buttons.map((b) => <ButtonLink key={`${b.url}-${b.label}`} to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>)}
//     </div>
//   );
// }

// function Shell({ section, children, className }) {
//   const id = `section-${section._id}`;
//   return (
//     <section aria-labelledby={section.title ? id : undefined} className={cx('section', backgrounds[section.background] ?? backgrounds.paper, className)}>
//       <div className="container-page">{children(id)}</div>
//     </section>
//   );
// }

// const Heading = ({ section, id, action }) => (section.title
//   ? <SectionHeading id={id} title={section.title} eyebrow={section.eyebrow} description={section.description} action={action} />
//   : null);

// /** A heading with the section's buttons aligned to its right on wide screens. */
// const Listing = ({ section, children }) => (
//   <Shell section={section}>
//     {(id) => (
//       <>
//         <Heading section={section} id={id} action={<Buttons buttons={section.buttons} dark={section.background === 'dark'} />} />
//         {children}
//       </>
//     )}
//   </Shell>
// );

// function Video({ media }) {
//   if (!media) return null;
//   return <video src={fileUrl(media.url)} controls preload="metadata" playsInline className="aspect-video w-full rounded-brand bg-ink" aria-label={media.caption || media.altText || 'Video'}><track kind="captions" /></video>;
// }

// import { useRef } from 'react';
// import {   useScroll, useTransform, useMotionValue, useSpring } from 'framer-motion';
// // (use 'motion/react' if that's what the rest of your project imports)

// const ease = [0.22, 1, 0.36, 1];

// function AutoVideo({ media, className }) {
//   // adjust these two keys if your media object uses different names
//   const src = media.src ?? media.url;
//   const poster = media.poster ?? media.thumbnail;
//   return (
//     <video
//       className={className}
//       src={src}
//       poster={poster}
//       autoPlay
//       loop
//       muted            // required, browsers block autoplay with sound
//       playsInline
//       preload="auto"
//       controls={false}
//       disablePictureInPicture
//       controlsList="nodownload nofullscreen noremoteplayback"
//       onContextMenu={(e) => e.preventDefault()}
//     />
//   );
// }

// function Hero({ section, campaign }) {
//   const reduced = useReducedMotion();
//   const ref = useRef(null);

//   const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
//   const textY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -30]);
//   const mediaY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 50]);
//   const blobY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 120]);

//   const mx = useMotionValue(0);
//   const my = useMotionValue(0);
//   const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), { stiffness: 120, damping: 15 });
//   const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [3, -3]), { stiffness: 120, damping: 15 });
//   const onMove = (e) => {
//     if (reduced || e.pointerType !== 'mouse') return;
//     const r = e.currentTarget.getBoundingClientRect();
//     mx.set((e.clientX - r.left) / r.width - 0.5);
//     my.set((e.clientY - r.top) / r.height - 0.5);
//   };
//   const onLeave = () => { mx.set(0); my.set(0); };

//   const rise = (delay) =>
//     reduced ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease } };

//   const words = String(section.title ?? '').split(' ');
//   const mediaClass = 'h-full w-full rounded-2xl object-cover';

//   return (
//     <section ref={ref} className={cx('relative overflow-hidden', backgrounds[section.background] ?? backgrounds.paper)}>
//       {!reduced && (
//         <motion.div style={{ y: blobY }} aria-hidden className="pointer-events-none absolute inset-0">
//           <motion.span
//             className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-secondary/15 blur-3xl"
//             animate={{ x: [0, 40, 0], y: [0, 30, 0], scale: [1, 1.15, 1] }}
//             transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
//           />
//           <motion.span
//             className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-accent/20 blur-3xl"
//             animate={{ x: [0, -40, 0], y: [0, -30, 0], scale: [1, 1.2, 1] }}
//             transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
//           />
//         </motion.div>
//       )}

//       {/* Narrow text column, wide video column */}
//       <div className="container-page relative z-10 grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-[0.72fr_1.5fr] lg:gap-10 lg:py-14">
//         {/* TEXT: compact so the video is the star */}
//         <motion.div style={{ y: textY }} className="relative z-20 lg:pr-2">
//           {section.eyebrow && (
//             <motion.p
//               {...rise(0)}
//               className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-secondary in-[.on-dark]:text-accent"
//             >
//               <span className="relative flex h-2 w-2">
//                 {!reduced && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />}
//                 <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
//               </span>
//               {section.eyebrow}
//             </motion.p>
//           )}

//           <h1
//             aria-label={section.title}
//             className="flex flex-wrap gap-x-[0.28em] !text-[clamp(1.9rem,3.4vw,3rem)] !leading-[1.1]"
//           >
//             {words.map((w, i) => (
//               <span key={i} aria-hidden className="inline-block overflow-hidden pb-1 align-bottom">
//                 <motion.span
//                   className="inline-block"
//                   initial={reduced ? false : { y: '110%', rotate: 4 }}
//                   animate={{ y: 0, rotate: 0 }}
//                   transition={{ duration: 0.7, delay: 0.1 + i * 0.07, ease }}
//                 >
//                   {w}
//                 </motion.span>
//               </span>
//             ))}
//           </h1>

//           {/* animated accent line leading the eye toward the video */}
//           {!reduced && (
//             <motion.span
//               aria-hidden
//               className="mt-4 hidden h-1 origin-left rounded-full bg-accent lg:block"
//               initial={{ scaleX: 0 }}
//               animate={{ scaleX: 1 }}
//               transition={{ duration: 0.9, delay: 0.5, ease }}
//               style={{ width: '4.5rem' }}
//             />
//           )}

//           {section.description && (
//             <motion.p {...rise(0.4)} className="mt-4 max-w-md text-base text-muted in-[.on-dark]:text-white/85 sm:text-lg">
//               {section.description}
//             </motion.p>
//           )}

//           <motion.div {...rise(0.55)}>
//             <Buttons buttons={section.buttons} dark={section.background === 'dark'} className="mt-6" />
//           </motion.div>
//         </motion.div>

//         {/* MEDIA: big, glowing, auto-playing */}
//         <motion.div
//           style={{ y: mediaY, perspective: 1200 }}
//           className="relative min-w-0"
//           onPointerMove={onMove}
//           onPointerLeave={onLeave}
//           initial={reduced ? false : { opacity: 0, x: 60 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.9, delay: 0.15, ease }}
//         >
//           {/* glow behind the video */}
//           <div aria-hidden className="absolute -inset-3 -z-10 rounded-[1.75rem] bg-gradient-to-br from-secondary/30 via-accent/20 to-transparent blur-2xl" />

//           <motion.div style={reduced ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}>
//             <motion.div
//               initial={reduced ? false : { clipPath: 'inset(0 100% 0 0 round 1rem)' }}
//               animate={{ clipPath: 'inset(0 0% 0 0 round 1rem)' }}
//               transition={{ duration: 1.1, delay: 0.3, ease }}
//               className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lift ring-1 ring-black/5 sm:aspect-video lg:aspect-auto lg:h-[min(72vh,560px)]"
//             >
//               <motion.div
//                 className="h-full w-full"
//                 initial={reduced ? false : { scale: 1.15 }}
//                 animate={{ scale: 1 }}
//                 transition={{ duration: 1.6, delay: 0.3, ease }}
//               >
//                 {section.video ? (
//                   <AutoVideo media={section.video} className={mediaClass} />
//                 ) : (
//                   section.image && (
//                     <MediaImage media={section.image} ratio="h-full" priority sizes="(max-width: 1024px) 100vw, 860px" />
//                   )
//                 )}
//               </motion.div>
//             </motion.div>

//             {campaign && (
//               <motion.div
//                 initial={reduced ? false : { opacity: 0, y: 40, scale: 0.92 }}
//                 animate={{ opacity: 1, y: 0, scale: 1 }}
//                 transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.9 }}
//                 style={{ translateZ: reduced ? 0 : 50 }}
//               >
//                 <motion.div
//                   animate={reduced ? undefined : { y: [0, -8, 0] }}
//                   transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
//                   whileHover={reduced ? undefined : { scale: 1.03 }}
//                   className="panel relative mx-3 -mt-12 p-4 text-ink shadow-lift sm:mr-auto sm:ml-6 sm:max-w-md sm:p-5"
//                 >
//                   <p className="mb-2 flex flex-wrap items-center justify-between gap-2">
//                     <Link to={`/campaigns/${campaign.slug}`} className="link font-display">{campaign.title}</Link>
//                     <SampleBadge show={campaign.isSample} />
//                   </p>
//                   <Ledger raised={campaign.raisedAmount} target={campaign.targetAmount} progress={campaign.progress} donors={campaign.donorCount} />
//                 </motion.div>
//               </motion.div>
//             )}
//           </motion.div>
//         </motion.div>
//       </div>
//     </section>
//   );
// }





// function Intro({ section }) {
//   const data = section.data ?? {};
//   const text = section.description || data.introduction;
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid gap-10', section.image && 'lg:grid-cols-[5fr_6fr] lg:gap-16')}>
//           {section.image && <MediaImage media={section.image} ratio="aspect-[4/3] lg:aspect-[4/5]" sizes="(max-width: 1024px) 100vw, 460px" />}
//           <div className="self-center">
//             {section.eyebrow && <p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{section.eyebrow}</p>}
//             <h2 id={id}>{section.title}</h2>
//             {text && <p className="mt-4 text-lg whitespace-pre-line text-muted in-[.on-dark]:text-white/85">{text}</p>}
//             <dl className="mt-6 rule-list border-y border-line">
//               {[['Mission', data.mission], ['Vision', data.vision]].filter(([, v]) => v).map(([term, value]) => (
//                 <div key={term} className="grid gap-1 py-4 sm:grid-cols-[7rem_1fr]">
//                   <dt className="font-display font-bold">{term}</dt>
//                   <dd>{value}</dd>
//                 </div>
//               ))}
//             </dl>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </div>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Stats({ section }) {
//   const items = section.data?.items ?? [];
//   if (!items.length) return null;
//   return (
//     <Listing section={section}>
//       <dl className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
//         {items.map((item) => (
//           <div key={item.label} className="flex flex-col-reverse justify-end border-l-3 border-accent pl-4">
//             <dt className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{item.label}</dt>
//             <dd className="font-display text-3xl font-bold tabular-nums sm:text-4xl">{item.prefix}{count(item.value)}{item.suffix}</dd>
//           </div>
//         ))}
//       </dl>
//       {section.data?.isSample && <p className="mt-6"><SampleBadge /> <span className="ml-1 text-sm text-muted in-[.on-dark]:text-white/75">These figures are placeholders, not real results.</span></p>}
//     </Listing>
//   );
// }

// function Cards({ section, items, empty, children }) {
//   return (
//     <Listing section={section}>
//       {items?.length ? children(items) : <p className="text-muted in-[.on-dark]:text-white/80">{empty}</p>}
//     </Listing>
//   );
// }

// function Steps({ section }) {
//   return (
//     <Listing section={section}>
//       <ol className="grid gap-x-8 gap-y-0 md:grid-cols-2 lg:grid-cols-3">
//         {section.items.map((step, index) => (
//           <li key={`${step.title}-${index}`} className="relative flex gap-4 pb-7 lg:block lg:border-t-3 lg:border-secondary/30 lg:pt-5">
//             <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-on-primary lg:mb-3" aria-hidden="true">{index + 1}</span>
//             <div>
//               <h3>{step.title}</h3>
//               <p className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{step.description}</p>
//               {step.url && <SmartLink to={step.url} className="link mt-1 inline-block text-sm">Open: {step.title}</SmartLink>}
//             </div>
//           </li>
//         ))}
//       </ol>
//     </Listing>
//   );
// }

// function Impact({ section }) {
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid gap-10', section.image && 'lg:grid-cols-[3fr_2fr]')}>
//           <div>
//             <Heading section={section} id={id} />
//             <ul className="rule-list border-y border-line">
//               {section.items.map((item, index) => (
//                 <li key={`${item.title}-${index}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
//                   <span className="w-24 shrink-0 font-display text-2xl font-bold text-primary tabular-nums in-[.on-dark]:text-accent">{item.value}</span>
//                   <span className="min-w-0 flex-1 basis-52">
//                     <span className="block font-semibold">{item.title}</span>
//                     <span className="block text-sm text-muted in-[.on-dark]:text-white/80">{item.description}</span>
//                   </span>
//                   {item.url && <ButtonLink to={item.url} variant="secondary" size="sm" aria-label={`Donate towards ${item.title}`}>Donate</ButtonLink>}
//                 </li>
//               ))}
//             </ul>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </div>
//           {section.image && <MediaImage media={section.image} ratio="aspect-[4/5]" className="self-end" sizes="(max-width: 1024px) 100vw, 420px" />}
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Occasions({ section }) {
//   const occasions = section.data ?? [];
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid items-center gap-10', section.image && 'lg:grid-cols-2')}>
//           {section.image && <MediaImage media={section.image} ratio="aspect-[16/10]" sizes="(max-width: 1024px) 100vw, 560px" />}
//           <div>
//             <Heading section={section} id={id} />
//             <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
//               {occasions.map((occasion) => (
//                 <li key={occasion}><ButtonLink to={`/donate?occasion=${encodeURIComponent(occasion)}`} variant="secondary" className="w-full">{occasion}</ButtonLink></li>
//               ))}
//             </ul>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </div>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Banner({ section }) {
//   const visual = section.video || section.image;
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid items-center gap-10', visual && 'lg:grid-cols-2')}>
//           <div>
//             {section.eyebrow && <p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{section.eyebrow}</p>}
//             {section.title && <h2 id={id}>{section.title}</h2>}
//             <ContentBody text={section.description} className="mt-4" />
//             {section.items?.length > 0 && (
//               <ul className="mt-5 space-y-3">
//                 {section.items.map((item, i) => (
//                   <li key={`${item.title}-${i}`}>
//                     <p className="font-semibold">{item.value && <span className="mr-2">{item.value}</span>}{item.url ? <SmartLink to={item.url} className="underline underline-offset-4">{item.title}</SmartLink> : item.title}</p>
//                     {item.description && <p className="text-sm opacity-80">{item.description}</p>}
//                     {item.image && <MediaImage media={item.image} className="mt-2 max-w-sm" />}
//                   </li>
//                 ))}
//               </ul>
//             )}
//             <Buttons buttons={section.buttons} dark={section.background === 'dark'} className="mt-7" />
//           </div>
//           {section.video ? <Video media={section.video} /> : section.image && <MediaImage media={section.image} sizes="(max-width: 1024px) 100vw, 560px" />}
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Transparency({ section }) {
//   return (
//     <Listing section={section}>
//       <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
//         {section.items.map((item, index) => (
//           <li key={`${item.title}-${index}`} className="flex gap-3 border-t border-line pt-5">
//             <BadgeCheck className="size-6 shrink-0 text-secondary in-[.on-dark]:text-accent" aria-hidden="true" />
//             <div>
//               <h3>{item.url ? <SmartLink to={item.url} className="underline underline-offset-4">{item.title}</SmartLink> : item.title}</h3>
//               <p className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{item.description}</p>
//             </div>
//           </li>
//         ))}
//       </ul>
//     </Listing>
//   );
// }

// function Testimonials({ section }) {
//   const items = section.items?.filter((i) => i.description) ?? [];
//   if (!items.length) return null;
//   return (
//     <Listing section={section}>
//       <div className={grid3}>
//         {items.map((item, index) => (
//           <figure key={`${item.title}-${index}`} className="border-t-3 border-secondary/30 pt-5">
//             <blockquote className="text-lg">“{item.description}”</blockquote>
//             <figcaption className="mt-3 text-sm font-semibold">{item.title}{item.value ? <span className="font-normal text-muted in-[.on-dark]:text-white/80">, {item.value}</span> : null}</figcaption>
//           </figure>
//         ))}
//       </div>
//     </Listing>
//   );
// }

// function Social({ section }) {
//   const social = useSelector((s) => s.organization.data?.social);
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <>
//           <Heading section={section} id={id} />
//           <SocialLinks social={social} className="flex flex-wrap gap-3" />
//           <Buttons buttons={section.buttons} className="mt-4" />
//         </>
//       )}
//     </Shell>
//   );
// }

// function Newsletter({ section }) {
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className="grid gap-8 lg:grid-cols-2">
//           <Heading section={section} id={id} />
//           <div className={section.background === 'dark' ? '' : 'on-dark rounded-brand bg-primary p-5 text-on-primary'}><NewsletterForm /></div>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Contact({ section }) {
//   const org = useSelector((s) => s.organization.data);
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <>
//           <Heading section={section} id={id} />
//           <ul className="space-y-2">
//             {org?.address && <li className="flex gap-2"><MapPin className="size-5 shrink-0" aria-hidden="true" />{org.address}</li>}
//             {org?.phone && <li className="flex gap-2"><Phone className="size-5 shrink-0" aria-hidden="true" /><a href={`tel:${org.phone.replace(/[^\d+]/g, '')}`}>{org.phone}</a></li>}
//             {org?.email && <li className="flex gap-2"><Mail className="size-5 shrink-0" aria-hidden="true" /><a href={`mailto:${org.email}`}>{org.email}</a></li>}
//           </ul>
//           <Buttons buttons={section.buttons} className="mt-6" />
//         </>
//       )}
//     </Shell>
//   );
// }

// const grid3 = 'grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3';

// export function HomeSection({ section, heroCampaign }) {
//   switch (section.type) {
//     case 'hero': return <Hero section={section} campaign={heroCampaign} />;
//     case 'intro':
//     case 'about': return <Intro section={section} />;
//     case 'stats': return <Stats section={section} />;
//     case 'campaigns': return <Cards section={section} items={section.data} empty="New campaigns will be listed here.">{(items) => <div className={grid3}>{items.map((c) => <CampaignCard key={c._id} campaign={c} />)}</div>}</Cards>;
//     case 'steps': return <Steps section={section} />;
//     case 'impact': return <Impact section={section} />;
//     case 'occasions': return <Occasions section={section} />;
//     case 'stories': return <Cards section={section} items={section.data} empty="Stories will appear here once published.">{(items) => <div className={grid3}>{items.map((a) => <NewsCard key={a._id} article={a} />)}</div>}</Cards>;
//     case 'events': return <Cards section={section} items={section.data} empty="There are no upcoming events at the moment.">{(items) => <div className="rule-list border-y border-line">{items.map((e) => <EventCard key={e._id} event={e} />)}</div>}</Cards>;
//     case 'news': return <Cards section={section} items={section.data} empty="News will appear here once published.">{(items) => <div className={grid3}>{items.map((a) => <NewsCard key={a._id} article={a} />)}</div>}</Cards>;
//     case 'gallery': return <Cards section={section} items={section.data} empty="Photos will appear here once published.">{(items) => <GalleryGrid items={items} />}</Cards>;
//     case 'testimonials': return <Testimonials section={section} />;
//     case 'transparency': return <Transparency section={section} />;
//     case 'social': return <Social section={section} />;
//     case 'newsletter': return <Newsletter section={section} />;
//     case 'contact': return <Contact section={section} />;
//     default: return <Banner section={section} />;
//   }
// }



// import { useEffect, useRef, useState } from 'react';
// import { useSelector } from 'react-redux';
// import { Link } from 'react-router';
// import {
//   motion,
//   animate,
//   useInView,
//   useReducedMotion,
//   useScroll,
//   useTransform,
//   useMotionValue,
//   useMotionTemplate,
//   useSpring,
// } from 'motion/react';
// import { BadgeCheck, Mail, MapPin, Phone } from 'lucide-react';
// import { SectionHeading } from '@/components/layout/Page';
// import { ButtonLink, SmartLink } from '@/components/common/Button';
// import { MediaImage } from '@/components/common/MediaImage';
// import { ContentBody } from '@/components/common/ContentBody';
// import { Ledger } from '@/components/common/Ledger';
// import { SampleBadge } from '@/components/common/StatusBadge';
// import { CampaignCard, EventCard, NewsCard } from '@/components/cards/Cards';
// import { GalleryGrid } from '@/components/cards/GalleryGrid';
// import { SocialLinks } from '@/components/layout/Footer';
// import { NewsletterForm } from '@/features/inquiries/NewsletterForm';
// import { fileUrl } from '@/services/files';
// import { count } from '@/utils/format';
// import { cx } from '@/utils/cx';

// const backgrounds = { paper: 'bg-paper', white: 'bg-white', tint: 'bg-tint', dark: 'on-dark bg-primary text-on-primary' };
// const grid3 = 'grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3';
// const ease = [0.22, 1, 0.36, 1];
// const viewport = { once: true, margin: '-80px' };

// /* =====================================================================
//    ANIMATION HELPERS (shared by every section)
//    Only motion/layout — all colors still come from your theme tokens.
//    ===================================================================== */

// /** Fade + slide + un-blur when scrolled into view. */
// function Reveal({ children, className, delay = 0, x = 0, y = 36, scale = 1 }) {
//   const reduced = useReducedMotion();
//   if (reduced) return <div className={className}>{children}</div>;
//   return (
//     <motion.div
//       className={className}
//       initial={{ opacity: 0, x, y, scale, filter: 'blur(8px)' }}
//       whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)' }}
//       viewport={viewport}
//       transition={{ duration: 0.85, delay, ease }}
//     >
//       {children}
//     </motion.div>
//   );
// }

// /** Parent that staggers its <Item> children in when scrolled into view. */
// function Stagger({ as: Tag = 'div', className, children, gap = 0.1 }) {
//   const reduced = useReducedMotion();
//   const M = motion[Tag];
//   if (reduced) return <Tag className={className}>{children}</Tag>;
//   return (
//     <M
//       className={className}
//       variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
//       initial="hidden"
//       whileInView="show"
//       viewport={viewport}
//     >
//       {children}
//     </M>
//   );
// }

// /** Child of <Stagger>: springs up (or in from the side) and lifts on hover. */
// function Item({ as: Tag = 'div', from = 0, lift = true, className, children }) {
//   const reduced = useReducedMotion();
//   const M = motion[Tag];
//   if (reduced) return <Tag className={className}>{children}</Tag>;
//   return (
//     <M
//       className={className}
//       variants={{
//         hidden: { opacity: 0, x: from, y: from ? 0 : 44, scale: 0.94 },
//         show: { opacity: 1, x: 0, y: 0, scale: 1, transition: { duration: 0.75, ease } },
//       }}
//       whileHover={lift ? { y: -6 } : undefined}
//     >
//       {children}
//     </M>
//   );
// }

// /** Image/video frame with curtain reveal, zoom-settle and hover zoom. */
// function MediaReveal({ children, className, fromRight = false }) {
//   const reduced = useReducedMotion();
//   if (reduced) return <div className={className}>{children}</div>;
//   return (
//     <motion.div
//       className={cx('overflow-hidden rounded-brand', className)}
//       initial={{ clipPath: fromRight ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', opacity: 0.4 }}
//       whileInView={{ clipPath: 'inset(0 0% 0 0%)', opacity: 1 }}
//       viewport={viewport}
//       transition={{ duration: 1.1, ease }}
//     >
//       <motion.div
//         className="h-full w-full"
//         initial={{ scale: 1.25 }}
//         whileInView={{ scale: 1 }}
//         viewport={viewport}
//         transition={{ duration: 1.6, ease }}
//         whileHover={{ scale: 1.04 }}
//       >
//         {children}
//       </motion.div>
//     </motion.div>
//   );
// }

// /** Number that counts up when it scrolls into view. */
// function CountUp({ value, prefix, suffix }) {
//   const ref = useRef(null);
//   const inView = useInView(ref, { once: true, margin: '-60px' });
//   const reduced = useReducedMotion();
//   const target = Number(value);
//   const numeric = Number.isFinite(target);
//   const [n, setN] = useState(reduced || !numeric ? value : 0);
//   useEffect(() => {
//     if (!inView || reduced || !numeric) return undefined;
//     const controls = animate(0, target, { duration: 2, ease, onUpdate: (v) => setN(Math.round(v)) });
//     return () => controls.stop();
//   }, [inView, reduced, numeric, target]);
//   return <span ref={ref}>{prefix}{count(n)}{suffix}</span>;
// }

// /** Buttons spring in one after another, lift on hover, press on tap. */
// function Buttons({ buttons, dark, className }) {
//   const reduced = useReducedMotion();
//   if (!buttons?.length) return null;
//   return (
//     <div className={cx('flex flex-wrap gap-3', className)}>
//       {buttons.map((b, i) => (
//         <motion.div
//           key={`${b.url}-${b.label}`}
//           {...(reduced
//             ? {}
//             : {
//                 initial: { opacity: 0, y: 20, scale: 0.9 },
//                 whileInView: { opacity: 1, y: 0, scale: 1 },
//                 viewport,
//                 transition: { type: 'spring', stiffness: 140, damping: 14, delay: 0.2 + i * 0.1 },
//                 whileHover: { y: -3, scale: 1.04 },
//                 whileTap: { scale: 0.97 },
//               })}
//         >
//           <ButtonLink to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>
//         </motion.div>
//       ))}
//     </div>
//   );
// }

// /** Section wrapper: drifting parallax blobs + dotted grid behind the content. */
// function Shell({ section, children, className }) {
//   const reduced = useReducedMotion();
//   const ref = useRef(null);
//   const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
//   const y1 = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -90]);
//   const y2 = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 90]);
//   const id = `section-${section._id}`;
//   return (
//     <section
//       ref={ref}
//       aria-labelledby={section.title ? id : undefined}
//       className={cx('section relative isolate overflow-hidden', backgrounds[section.background] ?? backgrounds.paper, className)}
//     >
//       {!reduced && (
//         <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
//           <motion.div
//             style={{ y: y2 }}
//             className="absolute inset-0 text-secondary/15 in-[.on-dark]:text-white/10 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
//           />
//           <motion.span
//             style={{ y: y1 }}
//             className="absolute -left-24 top-10 h-64 w-64 rounded-full bg-secondary/10 blur-3xl"
//             animate={{ x: [0, 40, 0], scale: [1, 1.15, 1] }}
//             transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
//           />
//           <motion.span
//             style={{ y: y2 }}
//             className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
//             animate={{ x: [0, -40, 0], scale: [1, 1.2, 1] }}
//             transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
//           />
//         </div>
//       )}
//       <div className="container-page">{children(id)}</div>
//     </section>
//   );
// }

// const Heading = ({ section, id, action }) => (section.title
//   ? <Reveal y={28}><SectionHeading id={id} title={section.title} eyebrow={section.eyebrow} description={section.description} action={action} /></Reveal>
//   : null);

// /** A heading with the section's buttons aligned to its right on wide screens. */
// const Listing = ({ section, children }) => (
//   <Shell section={section}>
//     {(id) => (
//       <>
//         <Heading section={section} id={id} action={<Buttons buttons={section.buttons} dark={section.background === 'dark'} />} />
//         {children}
//       </>
//     )}
//   </Shell>
// );

// function Video({ media }) {
//   if (!media) return null;
//   return <video src={fileUrl(media.url)} controls preload="metadata" playsInline className="aspect-video w-full rounded-brand bg-ink" aria-label={media.caption || media.altText || 'Video'}><track kind="captions" /></video>;
// }

// /* =====================================================================
//    HERO (unchanged animation)
//    ===================================================================== */

// function AutoVideo({ media, className }) {
//   return (
//     <video
//       className={className}
//       src={fileUrl(media.url)}
//       poster={media.poster ? fileUrl(media.poster) : undefined}
//       autoPlay
//       loop
//       muted
//       playsInline
//       preload="auto"
//       controls={false}
//       disablePictureInPicture
//       controlsList="nodownload nofullscreen noremoteplayback"
//       onContextMenu={(e) => e.preventDefault()}
//       aria-label={media.caption || media.altText || 'Video'}
//     />
//   );
// }

// function HeroButtons({ buttons, dark, reduced, delay }) {
//   if (!buttons?.length) return null;
//   return (
//     <div className="mt-7 flex flex-wrap gap-3">
//       {buttons.map((b, i) => (
//         <motion.div
//           key={`${b.url}-${b.label}`}
//           {...(reduced
//             ? {}
//             : {
//                 initial: { opacity: 0, y: 18, scale: 0.9 },
//                 animate: { opacity: 1, y: 0, scale: 1 },
//                 transition: { type: 'spring', stiffness: 140, damping: 14, delay: delay + i * 0.1 },
//                 whileHover: { y: -3, scale: 1.04 },
//                 whileTap: { scale: 0.97 },
//               })}
//         >
//           <ButtonLink to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>
//         </motion.div>
//       ))}
//     </div>
//   );
// }

// function Hero({ section, campaign }) {
//   const reduced = useReducedMotion();
//   const ref = useRef(null);

//   const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
//   const textY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -40]);
//   const mediaY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 60]);
//   const blobY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 140]);
//   const gridY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 60]);
//   const cueOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);

//   const mx = useMotionValue(0);
//   const my = useMotionValue(0);
//   const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-5, 5]), { stiffness: 120, damping: 16 });
//   const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), { stiffness: 120, damping: 16 });
//   const onMediaMove = (e) => {
//     if (reduced || e.pointerType !== 'mouse') return;
//     const r = e.currentTarget.getBoundingClientRect();
//     mx.set((e.clientX - r.left) / r.width - 0.5);
//     my.set((e.clientY - r.top) / r.height - 0.5);
//   };
//   const onMediaLeave = () => { mx.set(0); my.set(0); };

//   const sx = useMotionValue(-600);
//   const sy = useMotionValue(-600);
//   const spotlight = useMotionTemplate`radial-gradient(460px circle at ${sx}px ${sy}px, currentColor, transparent 70%)`;
//   const onSectionMove = (e) => {
//     if (reduced || e.pointerType !== 'mouse') return;
//     const r = e.currentTarget.getBoundingClientRect();
//     sx.set(e.clientX - r.left);
//     sy.set(e.clientY - r.top);
//   };

//   const rise = (delay) =>
//     reduced ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease } };

//   const words = String(section.title ?? '').split(' ').filter(Boolean);
//   const titleEnd = 0.15 + words.length * 0.08;
//   const mediaClass = 'h-full w-full rounded-2xl object-cover';

//   return (
//     <section
//       ref={ref}
//       onPointerMove={onSectionMove}
//       className={cx('relative isolate overflow-hidden', backgrounds[section.background] ?? backgrounds.paper)}
//     >
//       <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
//         <motion.div
//           style={{ y: gridY }}
//           className="absolute inset-0 text-secondary/25 in-[.on-dark]:text-white/15 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
//         />

//         {!reduced && (
//           <>
//             <motion.div style={{ background: spotlight }} className="absolute inset-0 text-secondary/20 in-[.on-dark]:text-white/10" />

//             <motion.div style={{ y: blobY }} className="absolute inset-0">
//               <motion.span
//                 className="absolute -left-24 top-8 h-72 w-72 rounded-full bg-secondary/15 blur-3xl"
//                 animate={{ x: [0, 50, 0], y: [0, 36, 0], scale: [1, 1.18, 1] }}
//                 transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
//               />
//               <motion.span
//                 className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-accent/20 blur-3xl"
//                 animate={{ x: [0, -50, 0], y: [0, -36, 0], scale: [1, 1.22, 1] }}
//                 transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
//               />
//               <motion.span
//                 className="absolute left-1/3 top-1/2 h-56 w-56 rounded-full bg-secondary/10 blur-3xl"
//                 animate={{ x: [0, -40, 30, 0], y: [0, 40, -20, 0] }}
//                 transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
//               />
//             </motion.div>

//             <motion.span
//               className="absolute -left-16 bottom-16 hidden size-44 rounded-full border-2 border-dashed border-secondary/30 lg:block"
//               animate={{ rotate: 360 }}
//               transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
//             />
//             <motion.span
//               className="absolute right-[8%] top-10 hidden size-20 rounded-2xl border-2 border-accent/50 lg:block"
//               animate={{ rotate: [12, 192, 372], y: [0, -14, 0] }}
//               transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
//             />
//           </>
//         )}
//       </div>

//       <div className="container-page relative z-10 grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-[0.72fr_1.5fr] lg:gap-10 lg:py-14">
//         <motion.div style={{ y: textY }} className="relative z-20 lg:pr-2">
//           {section.eyebrow && (
//             <motion.p
//               {...rise(0)}
//               className="mb-4 inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-secondary/10 px-3 py-1 text-sm font-semibold text-secondary in-[.on-dark]:border-accent/40 in-[.on-dark]:bg-accent/10 in-[.on-dark]:text-accent"
//             >
//               <span className="relative flex size-2">
//                 {!reduced && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />}
//                 <span className="relative inline-flex size-2 rounded-full bg-accent" />
//               </span>
//               {section.eyebrow}
//             </motion.p>
//           )}

//           <h1
//             aria-label={section.title}
//             className="flex flex-wrap gap-x-[0.28em] !text-[clamp(1.9rem,3.4vw,3rem)] !leading-[1.1]"
//           >
//             {words.map((w, i) => {
//               const last = i === words.length - 1;
//               return (
//                 <span key={i} aria-hidden className="relative inline-block overflow-hidden pb-1.5 align-bottom">
//                   <motion.span
//                     className="relative z-10 inline-block"
//                     initial={reduced ? false : { y: '115%', rotate: 5, opacity: 0 }}
//                     animate={{ y: 0, rotate: 0, opacity: 1 }}
//                     transition={{ duration: 0.75, delay: 0.1 + i * 0.08, ease }}
//                   >
//                     {w}
//                   </motion.span>
//                   {last && !reduced && (
//                     <motion.span
//                       className="absolute inset-x-0 bottom-0.5 z-0 h-[0.16em] origin-left rounded-full bg-accent/70"
//                       initial={{ scaleX: 0 }}
//                       animate={{ scaleX: 1 }}
//                       transition={{ duration: 0.8, delay: titleEnd + 0.1, ease }}
//                     />
//                   )}
//                 </span>
//               );
//             })}
//           </h1>

//           {section.description && (
//             <motion.p {...rise(titleEnd)} className="mt-4 max-w-md text-base text-muted in-[.on-dark]:text-white/85 sm:text-lg">
//               {section.description}
//             </motion.p>
//           )}

//           <HeroButtons buttons={section.buttons} dark={section.background === 'dark'} reduced={reduced} delay={titleEnd + 0.25} />
//         </motion.div>

//         <motion.div
//           style={{ y: mediaY, perspective: 1200 }}
//           className="relative min-w-0"
//           onPointerMove={onMediaMove}
//           onPointerLeave={onMediaLeave}
//           initial={reduced ? false : { opacity: 0, x: 70 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.95, delay: 0.15, ease }}
//         >
//           <motion.div
//             aria-hidden
//             className="absolute -inset-3 -z-10 rounded-[1.75rem] bg-gradient-to-br from-secondary/30 via-accent/20 to-transparent blur-2xl"
//             animate={reduced ? undefined : { opacity: [0.7, 1, 0.7], scale: [1, 1.03, 1] }}
//             transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
//           />

//           {!reduced && (
//             <motion.span
//               aria-hidden
//               className="pointer-events-none absolute -right-5 -top-5 z-30 hidden size-14 lg:block"
//               animate={{ rotate: 360 }}
//               transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
//             >
//               <span className="absolute left-1/2 top-0 size-3 -translate-x-1/2 rounded-full bg-accent shadow-lift" />
//               <span className="absolute inset-1 rounded-full border border-dashed border-accent/50" />
//             </motion.span>
//           )}

//           <motion.div style={reduced ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}>
//             <motion.div
//               initial={reduced ? false : { clipPath: 'inset(0 100% 0 0 round 1rem)' }}
//               animate={{ clipPath: 'inset(0 0% 0 0 round 1rem)' }}
//               transition={{ duration: 1.2, delay: 0.3, ease }}
//               className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lift ring-1 ring-black/5 sm:aspect-video lg:aspect-auto lg:h-[min(72vh,560px)]"
//             >
//               <motion.div
//                 className="h-full w-full"
//                 initial={reduced ? false : { scale: 1.2 }}
//                 animate={{ scale: 1 }}
//                 transition={{ duration: 1.8, delay: 0.3, ease }}
//               >
//                 {section.video ? (
//                   <AutoVideo media={section.video} className={mediaClass} />
//                 ) : (
//                   section.image && (
//                     <MediaImage media={section.image} ratio="h-full" priority sizes="(max-width: 1024px) 100vw, 860px" />
//                   )
//                 )}
//               </motion.div>

//               {!reduced && (
//                 <motion.span
//                   aria-hidden
//                   className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
//                   initial={{ x: '-150%' }}
//                   animate={{ x: ['-150%', '380%'] }}
//                   transition={{ duration: 2.2, delay: 1.8, repeat: Infinity, repeatDelay: 5, ease: 'easeInOut' }}
//                 />
//               )}

//               {!reduced && (
//                 <>
//                   <motion.span
//                     aria-hidden
//                     className="pointer-events-none absolute left-3 top-3 size-8 rounded-tl-lg border-l-2 border-t-2 border-accent"
//                     initial={{ opacity: 0, scale: 0.4 }}
//                     animate={{ opacity: 1, scale: 1 }}
//                     transition={{ duration: 0.6, delay: 1.4, ease }}
//                   />
//                   <motion.span
//                     aria-hidden
//                     className="pointer-events-none absolute bottom-3 right-3 size-8 rounded-br-lg border-b-2 border-r-2 border-accent"
//                     initial={{ opacity: 0, scale: 0.4 }}
//                     animate={{ opacity: 1, scale: 1 }}
//                     transition={{ duration: 0.6, delay: 1.55, ease }}
//                   />
//                 </>
//               )}
//             </motion.div>

//             {campaign && (
//               <motion.div
//                 initial={reduced ? false : { opacity: 0, y: 50, scale: 0.9 }}
//                 animate={{ opacity: 1, y: 0, scale: 1 }}
//                 transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 1 }}
//                 style={{ translateZ: reduced ? 0 : 60 }}
//               >
//                 <motion.div
//                   animate={reduced ? undefined : { y: [0, -8, 0] }}
//                   transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
//                   whileHover={reduced ? undefined : { scale: 1.03 }}
//                   className="panel relative mx-3 -mt-12 overflow-hidden p-4 text-ink shadow-lift sm:mr-auto sm:ml-6 sm:max-w-md sm:p-5"
//                 >
//                   {!reduced && (
//                     <motion.span
//                       aria-hidden
//                       className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent"
//                       initial={{ x: '-150%' }}
//                       animate={{ x: ['-150%', '400%'] }}
//                       transition={{ duration: 1.8, delay: 2.4, repeat: Infinity, repeatDelay: 6, ease: 'easeInOut' }}
//                     />
//                   )}
//                   <p className="mb-2 flex flex-wrap items-center justify-between gap-2">
//                     <Link to={`/campaigns/${campaign.slug}`} className="link font-display">{campaign.title}</Link>
//                     <SampleBadge show={campaign.isSample} />
//                   </p>
//                   <Ledger raised={campaign.raisedAmount} target={campaign.targetAmount} progress={campaign.progress} donors={campaign.donorCount} />
//                 </motion.div>
//               </motion.div>
//             )}
//           </motion.div>
//         </motion.div>
//       </div>

//       {!reduced && (
//         <motion.div
//           aria-hidden
//           style={{ opacity: cueOpacity }}
//           className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 text-muted in-[.on-dark]:text-white/70 xl:block"
//         >
//           <span className="flex h-8 w-5 justify-center rounded-full border-2 border-current pt-1.5">
//             <motion.span
//               className="block size-1.5 rounded-full bg-current"
//               animate={{ y: [0, 10, 0], opacity: [1, 0.2, 1] }}
//               transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
//             />
//           </span>
//         </motion.div>
//       )}
//     </section>
//   );
// }

// /* =====================================================================
//    OTHER SECTIONS — now animated
//    ===================================================================== */

// function Intro({ section }) {
//   const data = section.data ?? {};
//   const text = section.description || data.introduction;
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid gap-10', section.image && 'lg:grid-cols-[5fr_6fr] lg:gap-16')}>
//           {section.image && (
//             <MediaReveal>
//               <MediaImage media={section.image} ratio="aspect-[4/3] lg:aspect-[4/5]" sizes="(max-width: 1024px) 100vw, 460px" />
//             </MediaReveal>
//           )}
//           <Stagger className="self-center" gap={0.12}>
//             {section.eyebrow && <Item lift={false}><p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{section.eyebrow}</p></Item>}
//             <Item lift={false}><h2 id={id}>{section.title}</h2></Item>
//             {text && <Item lift={false}><p className="mt-4 text-lg whitespace-pre-line text-muted in-[.on-dark]:text-white/85">{text}</p></Item>}
//             <Item lift={false}>
//               <dl className="mt-6 rule-list border-y border-line">
//                 {[['Mission', data.mission], ['Vision', data.vision]].filter(([, v]) => v).map(([term, value]) => (
//                   <div key={term} className="grid gap-1 py-4 sm:grid-cols-[7rem_1fr]">
//                     <dt className="font-display font-bold">{term}</dt>
//                     <dd>{value}</dd>
//                   </div>
//                 ))}
//               </dl>
//             </Item>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </Stagger>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Stats({ section }) {
//   const items = section.data?.items ?? [];
//   if (!items.length) return null;
//   return (
//     <Listing section={section}>
//       <Stagger as="dl" className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
//         {items.map((item) => (
//           <Item key={item.label} className="flex flex-col-reverse justify-end border-l-3 border-accent pl-4">
//             <dt className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{item.label}</dt>
//             <dd className="font-display text-3xl font-bold tabular-nums sm:text-4xl"><CountUp value={item.value} prefix={item.prefix} suffix={item.suffix} /></dd>
//           </Item>
//         ))}
//       </Stagger>
//       {section.data?.isSample && <Reveal><p className="mt-6"><SampleBadge /> <span className="ml-1 text-sm text-muted in-[.on-dark]:text-white/75">These figures are placeholders, not real results.</span></p></Reveal>}
//     </Listing>
//   );
// }

// function Cards({ section, items, empty, children }) {
//   return (
//     <Listing section={section}>
//       {items?.length ? children(items) : <Reveal><p className="text-muted in-[.on-dark]:text-white/80">{empty}</p></Reveal>}
//     </Listing>
//   );
// }

// function Steps({ section }) {
//   return (
//     <Listing section={section}>
//       <Stagger as="ol" gap={0.14} className="grid gap-x-8 gap-y-0 md:grid-cols-2 lg:grid-cols-3">
//         {section.items.map((step, index) => (
//           <Item as="li" key={`${step.title}-${index}`} className="relative flex gap-4 pb-7 lg:block lg:pt-5">
//             {/* Top line that draws itself in */}
//             <motion.span
//               aria-hidden
//               className="absolute inset-x-0 top-0 hidden h-[3px] origin-left bg-secondary/30 lg:block"
//               initial={{ scaleX: 0 }}
//               whileInView={{ scaleX: 1 }}
//               viewport={viewport}
//               transition={{ duration: 1, delay: 0.2 + index * 0.12, ease }}
//             />
//             <motion.span
//               className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-on-primary lg:mb-3"
//               aria-hidden="true"
//               initial={{ scale: 0, rotate: -90 }}
//               whileInView={{ scale: 1, rotate: 0 }}
//               viewport={viewport}
//               transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.25 + index * 0.12 }}
//               whileHover={{ rotate: 360, scale: 1.12 }}
//             >
//               {index + 1}
//             </motion.span>
//             <div>
//               <h3>{step.title}</h3>
//               <p className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{step.description}</p>
//               {step.url && <SmartLink to={step.url} className="link mt-1 inline-block text-sm">Open: {step.title}</SmartLink>}
//             </div>
//           </Item>
//         ))}
//       </Stagger>
//     </Listing>
//   );
// }

// function Impact({ section }) {
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid gap-10', section.image && 'lg:grid-cols-[3fr_2fr]')}>
//           <div>
//             <Heading section={section} id={id} />
//             <Stagger as="ul" className="rule-list border-y border-line">
//               {section.items.map((item, index) => (
//                 <Item as="li" from={-60} lift={false} key={`${item.title}-${index}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
//                   <span className="w-24 shrink-0 font-display text-2xl font-bold text-primary tabular-nums in-[.on-dark]:text-accent">{item.value}</span>
//                   <span className="min-w-0 flex-1 basis-52">
//                     <span className="block font-semibold">{item.title}</span>
//                     <span className="block text-sm text-muted in-[.on-dark]:text-white/80">{item.description}</span>
//                   </span>
//                   {item.url && <ButtonLink to={item.url} variant="secondary" size="sm" aria-label={`Donate towards ${item.title}`}>Donate</ButtonLink>}
//                 </Item>
//               ))}
//             </Stagger>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </div>
//           {section.image && (
//             <MediaReveal fromRight className="self-end">
//               <MediaImage media={section.image} ratio="aspect-[4/5]" sizes="(max-width: 1024px) 100vw, 420px" />
//             </MediaReveal>
//           )}
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Occasions({ section }) {
//   const occasions = section.data ?? [];
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid items-center gap-10', section.image && 'lg:grid-cols-2')}>
//           {section.image && (
//             <MediaReveal>
//               <MediaImage media={section.image} ratio="aspect-[16/10]" sizes="(max-width: 1024px) 100vw, 560px" />
//             </MediaReveal>
//           )}
//           <div>
//             <Heading section={section} id={id} />
//             <Stagger as="ul" gap={0.07} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
//               {occasions.map((occasion) => (
//                 <Item as="li" key={occasion}>
//                   <ButtonLink to={`/donate?occasion=${encodeURIComponent(occasion)}`} variant="secondary" className="w-full">{occasion}</ButtonLink>
//                 </Item>
//               ))}
//             </Stagger>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </div>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Banner({ section }) {
//   const visual = section.video || section.image;
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid items-center gap-10', visual && 'lg:grid-cols-2')}>
//           <Stagger gap={0.12}>
//             {section.eyebrow && <Item lift={false}><p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{section.eyebrow}</p></Item>}
//             {section.title && <Item lift={false}><h2 id={id}>{section.title}</h2></Item>}
//             <Item lift={false}><ContentBody text={section.description} className="mt-4" /></Item>
//             {section.items?.length > 0 && (
//               <Item lift={false}>
//                 <ul className="mt-5 space-y-3">
//                   {section.items.map((item, i) => (
//                     <li key={`${item.title}-${i}`}>
//                       <p className="font-semibold">{item.value && <span className="mr-2">{item.value}</span>}{item.url ? <SmartLink to={item.url} className="underline underline-offset-4">{item.title}</SmartLink> : item.title}</p>
//                       {item.description && <p className="text-sm opacity-80">{item.description}</p>}
//                       {item.image && <MediaImage media={item.image} className="mt-2 max-w-sm" />}
//                     </li>
//                   ))}
//                 </ul>
//               </Item>
//             )}
//             <Buttons buttons={section.buttons} dark={section.background === 'dark'} className="mt-7" />
//           </Stagger>
//           {section.video
//             ? <Reveal x={60} y={0} scale={0.95}><Video media={section.video} /></Reveal>
//             : section.image && <MediaReveal fromRight><MediaImage media={section.image} sizes="(max-width: 1024px) 100vw, 560px" /></MediaReveal>}
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Transparency({ section }) {
//   return (
//     <Listing section={section}>
//       <Stagger as="ul" className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
//         {section.items.map((item, index) => (
//           <Item as="li" key={`${item.title}-${index}`} className="flex gap-3 border-t border-line pt-5">
//             <motion.span
//               className="shrink-0"
//               initial={{ scale: 0, rotate: -120 }}
//               whileInView={{ scale: 1, rotate: 0 }}
//               viewport={viewport}
//               transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 + index * 0.08 }}
//               whileHover={{ rotate: 360, scale: 1.2 }}
//             >
//               <BadgeCheck className="size-6 text-secondary in-[.on-dark]:text-accent" aria-hidden="true" />
//             </motion.span>
//             <div>
//               <h3>{item.url ? <SmartLink to={item.url} className="underline underline-offset-4">{item.title}</SmartLink> : item.title}</h3>
//               <p className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{item.description}</p>
//             </div>
//           </Item>
//         ))}
//       </Stagger>
//     </Listing>
//   );
// }

// function Testimonials({ section }) {
//   const items = section.items?.filter((i) => i.description) ?? [];
//   if (!items.length) return null;
//   return (
//     <Listing section={section}>
//       <Stagger className={grid3} gap={0.14}>
//         {items.map((item, index) => (
//           <Item as="figure" key={`${item.title}-${index}`} className="relative border-t-3 border-secondary/30 pt-5">
//             <motion.span
//               aria-hidden
//               className="absolute inset-x-0 -top-[3px] h-[3px] origin-left bg-accent"
//               initial={{ scaleX: 0 }}
//               whileInView={{ scaleX: 1 }}
//               viewport={viewport}
//               transition={{ duration: 1.1, delay: 0.3 + index * 0.12, ease }}
//             />
//             <blockquote className="text-lg">“{item.description}”</blockquote>
//             <figcaption className="mt-3 text-sm font-semibold">{item.title}{item.value ? <span className="font-normal text-muted in-[.on-dark]:text-white/80">, {item.value}</span> : null}</figcaption>
//           </Item>
//         ))}
//       </Stagger>
//     </Listing>
//   );
// }

// function Social({ section }) {
//   const social = useSelector((s) => s.organization.data?.social);
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <>
//           <Heading section={section} id={id} />
//           <Reveal delay={0.15} y={24} scale={0.96}><SocialLinks social={social} className="flex flex-wrap gap-3" /></Reveal>
//           <Buttons buttons={section.buttons} className="mt-4" />
//         </>
//       )}
//     </Shell>
//   );
// }

// function Newsletter({ section }) {
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className="grid gap-8 lg:grid-cols-2">
//           <Heading section={section} id={id} />
//           <Reveal x={60} y={0} delay={0.15}>
//             <div className={section.background === 'dark' ? '' : 'on-dark rounded-brand bg-primary p-5 text-on-primary'}><NewsletterForm /></div>
//           </Reveal>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Contact({ section }) {
//   const org = useSelector((s) => s.organization.data);
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <>
//           <Heading section={section} id={id} />
//           <Stagger as="ul" className="space-y-2" gap={0.12}>
//             {org?.address && <Item as="li" from={-40} lift={false} className="flex gap-2"><MapPin className="size-5 shrink-0" aria-hidden="true" />{org.address}</Item>}
//             {org?.phone && <Item as="li" from={-40} lift={false} className="flex gap-2"><Phone className="size-5 shrink-0" aria-hidden="true" /><a href={`tel:${org.phone.replace(/[^\d+]/g, '')}`}>{org.phone}</a></Item>}
//             {org?.email && <Item as="li" from={-40} lift={false} className="flex gap-2"><Mail className="size-5 shrink-0" aria-hidden="true" /><a href={`mailto:${org.email}`}>{org.email}</a></Item>}
//           </Stagger>
//           <Buttons buttons={section.buttons} className="mt-6" />
//         </>
//       )}
//     </Shell>
//   );
// }

// export function HomeSection({ section, heroCampaign }) {
//   switch (section.type) {
//     case 'hero': return <Hero section={section} campaign={heroCampaign} />;
//     case 'intro':
//     case 'about': return <Intro section={section} />;
//     case 'stats': return <Stats section={section} />;
//     case 'campaigns': return <Cards section={section} items={section.data} empty="New campaigns will be listed here.">{(items) => <Stagger className={grid3}>{items.map((c) => <Item key={c._id}><CampaignCard campaign={c} /></Item>)}</Stagger>}</Cards>;
//     case 'steps': return <Steps section={section} />;
//     case 'impact': return <Impact section={section} />;
//     case 'occasions': return <Occasions section={section} />;
//     case 'stories': return <Cards section={section} items={section.data} empty="Stories will appear here once published.">{(items) => <Stagger className={grid3}>{items.map((a) => <Item key={a._id}><NewsCard article={a} /></Item>)}</Stagger>}</Cards>;
//     case 'events': return <Cards section={section} items={section.data} empty="There are no upcoming events at the moment.">{(items) => <Stagger className="rule-list border-y border-line" gap={0.12}>{items.map((e) => <Item key={e._id} from={-60} lift={false}><EventCard event={e} /></Item>)}</Stagger>}</Cards>;
//     case 'news': return <Cards section={section} items={section.data} empty="News will appear here once published.">{(items) => <Stagger className={grid3}>{items.map((a) => <Item key={a._id}><NewsCard article={a} /></Item>)}</Stagger>}</Cards>;
//     case 'gallery': return <Cards section={section} items={section.data} empty="Photos will appear here once published.">{(items) => <Reveal scale={0.94}><GalleryGrid items={items} /></Reveal>}</Cards>;
//     case 'testimonials': return <Testimonials section={section} />;
//     case 'transparency': return <Transparency section={section} />;
//     case 'social': return <Social section={section} />;
//     case 'newsletter': return <Newsletter section={section} />;
//     case 'contact': return <Contact section={section} />;
//     default: return <Banner section={section} />;
//   }
// }




// import { useSelector } from 'react-redux';
// import { Link } from 'react-router';
// import { motion, useReducedMotion } from 'motion/react';
// import { BadgeCheck, Mail, MapPin, Phone } from 'lucide-react';
// import { SectionHeading } from '@/components/layout/Page';
// import { ButtonLink, SmartLink } from '@/components/common/Button';
// import { MediaImage } from '@/components/common/MediaImage';
// import { ContentBody } from '@/components/common/ContentBody';
// import { Ledger } from '@/components/common/Ledger';
// import { SampleBadge } from '@/components/common/StatusBadge';
// import { CampaignCard, EventCard, NewsCard } from '@/components/cards/Cards';
// import { GalleryGrid } from '@/components/cards/GalleryGrid';
// import { SocialLinks } from '@/components/layout/Footer';
// import { NewsletterForm } from '@/features/inquiries/NewsletterForm';
// import { fileUrl } from '@/services/files';
// import { count } from '@/utils/format';
// import { cx } from '@/utils/cx';

// const backgrounds = { paper: 'bg-paper', white: 'bg-white', tint: 'bg-tint', dark: 'on-dark bg-primary text-on-primary' };

// function Buttons({ buttons, dark, className }) {
//   if (!buttons?.length) return null;
//   return (
//     <div className={cx('flex flex-wrap gap-3', className)}>
//       {buttons.map((b) => <ButtonLink key={`${b.url}-${b.label}`} to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>)}
//     </div>
//   );
// }

// function Shell({ section, children, className }) {
//   const id = `section-${section._id}`;
//   return (
//     <section aria-labelledby={section.title ? id : undefined} className={cx('section', backgrounds[section.background] ?? backgrounds.paper, className)}>
//       <div className="container-page">{children(id)}</div>
//     </section>
//   );
// }

// const Heading = ({ section, id, action }) => (section.title
//   ? <SectionHeading id={id} title={section.title} eyebrow={section.eyebrow} description={section.description} action={action} />
//   : null);

// /** A heading with the section's buttons aligned to its right on wide screens. */
// const Listing = ({ section, children }) => (
//   <Shell section={section}>
//     {(id) => (
//       <>
//         <Heading section={section} id={id} action={<Buttons buttons={section.buttons} dark={section.background === 'dark'} />} />
//         {children}
//       </>
//     )}
//   </Shell>
// );

// function Video({ media }) {
//   if (!media) return null;
//   return <video src={fileUrl(media.url)} controls preload="metadata" playsInline className="aspect-video w-full rounded-brand bg-ink" aria-label={media.caption || media.altText || 'Video'}><track kind="captions" /></video>;
// }

// import { useRef } from 'react';
// import {   useScroll, useTransform, useMotionValue, useSpring } from 'framer-motion';
// // (use 'motion/react' if that's what the rest of your project imports)

// const ease = [0.22, 1, 0.36, 1];

// function AutoVideo({ media, className }) {
//   // adjust these two keys if your media object uses different names
//   const src = media.src ?? media.url;
//   const poster = media.poster ?? media.thumbnail;
//   return (
//     <video
//       className={className}
//       src={src}
//       poster={poster}
//       autoPlay
//       loop
//       muted            // required, browsers block autoplay with sound
//       playsInline
//       preload="auto"
//       controls={false}
//       disablePictureInPicture
//       controlsList="nodownload nofullscreen noremoteplayback"
//       onContextMenu={(e) => e.preventDefault()}
//     />
//   );
// }

// function Hero({ section, campaign }) {
//   const reduced = useReducedMotion();
//   const ref = useRef(null);

//   const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
//   const textY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -30]);
//   const mediaY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 50]);
//   const blobY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 120]);

//   const mx = useMotionValue(0);
//   const my = useMotionValue(0);
//   const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), { stiffness: 120, damping: 15 });
//   const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [3, -3]), { stiffness: 120, damping: 15 });
//   const onMove = (e) => {
//     if (reduced || e.pointerType !== 'mouse') return;
//     const r = e.currentTarget.getBoundingClientRect();
//     mx.set((e.clientX - r.left) / r.width - 0.5);
//     my.set((e.clientY - r.top) / r.height - 0.5);
//   };
//   const onLeave = () => { mx.set(0); my.set(0); };

//   const rise = (delay) =>
//     reduced ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease } };

//   const words = String(section.title ?? '').split(' ');
//   const mediaClass = 'h-full w-full rounded-2xl object-cover';

//   return (
//     <section ref={ref} className={cx('relative overflow-hidden', backgrounds[section.background] ?? backgrounds.paper)}>
//       {!reduced && (
//         <motion.div style={{ y: blobY }} aria-hidden className="pointer-events-none absolute inset-0">
//           <motion.span
//             className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-secondary/15 blur-3xl"
//             animate={{ x: [0, 40, 0], y: [0, 30, 0], scale: [1, 1.15, 1] }}
//             transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
//           />
//           <motion.span
//             className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-accent/20 blur-3xl"
//             animate={{ x: [0, -40, 0], y: [0, -30, 0], scale: [1, 1.2, 1] }}
//             transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
//           />
//         </motion.div>
//       )}

//       {/* Narrow text column, wide video column */}
//       <div className="container-page relative z-10 grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-[0.72fr_1.5fr] lg:gap-10 lg:py-14">
//         {/* TEXT: compact so the video is the star */}
//         <motion.div style={{ y: textY }} className="relative z-20 lg:pr-2">
//           {section.eyebrow && (
//             <motion.p
//               {...rise(0)}
//               className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-secondary in-[.on-dark]:text-accent"
//             >
//               <span className="relative flex h-2 w-2">
//                 {!reduced && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />}
//                 <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
//               </span>
//               {section.eyebrow}
//             </motion.p>
//           )}

//           <h1
//             aria-label={section.title}
//             className="flex flex-wrap gap-x-[0.28em] !text-[clamp(1.9rem,3.4vw,3rem)] !leading-[1.1]"
//           >
//             {words.map((w, i) => (
//               <span key={i} aria-hidden className="inline-block overflow-hidden pb-1 align-bottom">
//                 <motion.span
//                   className="inline-block"
//                   initial={reduced ? false : { y: '110%', rotate: 4 }}
//                   animate={{ y: 0, rotate: 0 }}
//                   transition={{ duration: 0.7, delay: 0.1 + i * 0.07, ease }}
//                 >
//                   {w}
//                 </motion.span>
//               </span>
//             ))}
//           </h1>

//           {/* animated accent line leading the eye toward the video */}
//           {!reduced && (
//             <motion.span
//               aria-hidden
//               className="mt-4 hidden h-1 origin-left rounded-full bg-accent lg:block"
//               initial={{ scaleX: 0 }}
//               animate={{ scaleX: 1 }}
//               transition={{ duration: 0.9, delay: 0.5, ease }}
//               style={{ width: '4.5rem' }}
//             />
//           )}

//           {section.description && (
//             <motion.p {...rise(0.4)} className="mt-4 max-w-md text-base text-muted in-[.on-dark]:text-white/85 sm:text-lg">
//               {section.description}
//             </motion.p>
//           )}

//           <motion.div {...rise(0.55)}>
//             <Buttons buttons={section.buttons} dark={section.background === 'dark'} className="mt-6" />
//           </motion.div>
//         </motion.div>

//         {/* MEDIA: big, glowing, auto-playing */}
//         <motion.div
//           style={{ y: mediaY, perspective: 1200 }}
//           className="relative min-w-0"
//           onPointerMove={onMove}
//           onPointerLeave={onLeave}
//           initial={reduced ? false : { opacity: 0, x: 60 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.9, delay: 0.15, ease }}
//         >
//           {/* glow behind the video */}
//           <div aria-hidden className="absolute -inset-3 -z-10 rounded-[1.75rem] bg-gradient-to-br from-secondary/30 via-accent/20 to-transparent blur-2xl" />

//           <motion.div style={reduced ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}>
//             <motion.div
//               initial={reduced ? false : { clipPath: 'inset(0 100% 0 0 round 1rem)' }}
//               animate={{ clipPath: 'inset(0 0% 0 0 round 1rem)' }}
//               transition={{ duration: 1.1, delay: 0.3, ease }}
//               className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lift ring-1 ring-black/5 sm:aspect-video lg:aspect-auto lg:h-[min(72vh,560px)]"
//             >
//               <motion.div
//                 className="h-full w-full"
//                 initial={reduced ? false : { scale: 1.15 }}
//                 animate={{ scale: 1 }}
//                 transition={{ duration: 1.6, delay: 0.3, ease }}
//               >
//                 {section.video ? (
//                   <AutoVideo media={section.video} className={mediaClass} />
//                 ) : (
//                   section.image && (
//                     <MediaImage media={section.image} ratio="h-full" priority sizes="(max-width: 1024px) 100vw, 860px" />
//                   )
//                 )}
//               </motion.div>
//             </motion.div>

//             {campaign && (
//               <motion.div
//                 initial={reduced ? false : { opacity: 0, y: 40, scale: 0.92 }}
//                 animate={{ opacity: 1, y: 0, scale: 1 }}
//                 transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.9 }}
//                 style={{ translateZ: reduced ? 0 : 50 }}
//               >
//                 <motion.div
//                   animate={reduced ? undefined : { y: [0, -8, 0] }}
//                   transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
//                   whileHover={reduced ? undefined : { scale: 1.03 }}
//                   className="panel relative mx-3 -mt-12 p-4 text-ink shadow-lift sm:mr-auto sm:ml-6 sm:max-w-md sm:p-5"
//                 >
//                   <p className="mb-2 flex flex-wrap items-center justify-between gap-2">
//                     <Link to={`/campaigns/${campaign.slug}`} className="link font-display">{campaign.title}</Link>
//                     <SampleBadge show={campaign.isSample} />
//                   </p>
//                   <Ledger raised={campaign.raisedAmount} target={campaign.targetAmount} progress={campaign.progress} donors={campaign.donorCount} />
//                 </motion.div>
//               </motion.div>
//             )}
//           </motion.div>
//         </motion.div>
//       </div>
//     </section>
//   );
// }





// function Intro({ section }) {
//   const data = section.data ?? {};
//   const text = section.description || data.introduction;
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid gap-10', section.image && 'lg:grid-cols-[5fr_6fr] lg:gap-16')}>
//           {section.image && <MediaImage media={section.image} ratio="aspect-[4/3] lg:aspect-[4/5]" sizes="(max-width: 1024px) 100vw, 460px" />}
//           <div className="self-center">
//             {section.eyebrow && <p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{section.eyebrow}</p>}
//             <h2 id={id}>{section.title}</h2>
//             {text && <p className="mt-4 text-lg whitespace-pre-line text-muted in-[.on-dark]:text-white/85">{text}</p>}
//             <dl className="mt-6 rule-list border-y border-line">
//               {[['Mission', data.mission], ['Vision', data.vision]].filter(([, v]) => v).map(([term, value]) => (
//                 <div key={term} className="grid gap-1 py-4 sm:grid-cols-[7rem_1fr]">
//                   <dt className="font-display font-bold">{term}</dt>
//                   <dd>{value}</dd>
//                 </div>
//               ))}
//             </dl>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </div>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Stats({ section }) {
//   const items = section.data?.items ?? [];
//   if (!items.length) return null;
//   return (
//     <Listing section={section}>
//       <dl className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
//         {items.map((item) => (
//           <div key={item.label} className="flex flex-col-reverse justify-end border-l-3 border-accent pl-4">
//             <dt className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{item.label}</dt>
//             <dd className="font-display text-3xl font-bold tabular-nums sm:text-4xl">{item.prefix}{count(item.value)}{item.suffix}</dd>
//           </div>
//         ))}
//       </dl>
//       {section.data?.isSample && <p className="mt-6"><SampleBadge /> <span className="ml-1 text-sm text-muted in-[.on-dark]:text-white/75">These figures are placeholders, not real results.</span></p>}
//     </Listing>
//   );
// }

// function Cards({ section, items, empty, children }) {
//   return (
//     <Listing section={section}>
//       {items?.length ? children(items) : <p className="text-muted in-[.on-dark]:text-white/80">{empty}</p>}
//     </Listing>
//   );
// }

// function Steps({ section }) {
//   return (
//     <Listing section={section}>
//       <ol className="grid gap-x-8 gap-y-0 md:grid-cols-2 lg:grid-cols-3">
//         {section.items.map((step, index) => (
//           <li key={`${step.title}-${index}`} className="relative flex gap-4 pb-7 lg:block lg:border-t-3 lg:border-secondary/30 lg:pt-5">
//             <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-on-primary lg:mb-3" aria-hidden="true">{index + 1}</span>
//             <div>
//               <h3>{step.title}</h3>
//               <p className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{step.description}</p>
//               {step.url && <SmartLink to={step.url} className="link mt-1 inline-block text-sm">Open: {step.title}</SmartLink>}
//             </div>
//           </li>
//         ))}
//       </ol>
//     </Listing>
//   );
// }

// function Impact({ section }) {
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid gap-10', section.image && 'lg:grid-cols-[3fr_2fr]')}>
//           <div>
//             <Heading section={section} id={id} />
//             <ul className="rule-list border-y border-line">
//               {section.items.map((item, index) => (
//                 <li key={`${item.title}-${index}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
//                   <span className="w-24 shrink-0 font-display text-2xl font-bold text-primary tabular-nums in-[.on-dark]:text-accent">{item.value}</span>
//                   <span className="min-w-0 flex-1 basis-52">
//                     <span className="block font-semibold">{item.title}</span>
//                     <span className="block text-sm text-muted in-[.on-dark]:text-white/80">{item.description}</span>
//                   </span>
//                   {item.url && <ButtonLink to={item.url} variant="secondary" size="sm" aria-label={`Donate towards ${item.title}`}>Donate</ButtonLink>}
//                 </li>
//               ))}
//             </ul>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </div>
//           {section.image && <MediaImage media={section.image} ratio="aspect-[4/5]" className="self-end" sizes="(max-width: 1024px) 100vw, 420px" />}
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Occasions({ section }) {
//   const occasions = section.data ?? [];
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid items-center gap-10', section.image && 'lg:grid-cols-2')}>
//           {section.image && <MediaImage media={section.image} ratio="aspect-[16/10]" sizes="(max-width: 1024px) 100vw, 560px" />}
//           <div>
//             <Heading section={section} id={id} />
//             <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
//               {occasions.map((occasion) => (
//                 <li key={occasion}><ButtonLink to={`/donate?occasion=${encodeURIComponent(occasion)}`} variant="secondary" className="w-full">{occasion}</ButtonLink></li>
//               ))}
//             </ul>
//             <Buttons buttons={section.buttons} className="mt-6" />
//           </div>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Banner({ section }) {
//   const visual = section.video || section.image;
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className={cx('grid items-center gap-10', visual && 'lg:grid-cols-2')}>
//           <div>
//             {section.eyebrow && <p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{section.eyebrow}</p>}
//             {section.title && <h2 id={id}>{section.title}</h2>}
//             <ContentBody text={section.description} className="mt-4" />
//             {section.items?.length > 0 && (
//               <ul className="mt-5 space-y-3">
//                 {section.items.map((item, i) => (
//                   <li key={`${item.title}-${i}`}>
//                     <p className="font-semibold">{item.value && <span className="mr-2">{item.value}</span>}{item.url ? <SmartLink to={item.url} className="underline underline-offset-4">{item.title}</SmartLink> : item.title}</p>
//                     {item.description && <p className="text-sm opacity-80">{item.description}</p>}
//                     {item.image && <MediaImage media={item.image} className="mt-2 max-w-sm" />}
//                   </li>
//                 ))}
//               </ul>
//             )}
//             <Buttons buttons={section.buttons} dark={section.background === 'dark'} className="mt-7" />
//           </div>
//           {section.video ? <Video media={section.video} /> : section.image && <MediaImage media={section.image} sizes="(max-width: 1024px) 100vw, 560px" />}
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Transparency({ section }) {
//   return (
//     <Listing section={section}>
//       <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
//         {section.items.map((item, index) => (
//           <li key={`${item.title}-${index}`} className="flex gap-3 border-t border-line pt-5">
//             <BadgeCheck className="size-6 shrink-0 text-secondary in-[.on-dark]:text-accent" aria-hidden="true" />
//             <div>
//               <h3>{item.url ? <SmartLink to={item.url} className="underline underline-offset-4">{item.title}</SmartLink> : item.title}</h3>
//               <p className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{item.description}</p>
//             </div>
//           </li>
//         ))}
//       </ul>
//     </Listing>
//   );
// }

// function Testimonials({ section }) {
//   const items = section.items?.filter((i) => i.description) ?? [];
//   if (!items.length) return null;
//   return (
//     <Listing section={section}>
//       <div className={grid3}>
//         {items.map((item, index) => (
//           <figure key={`${item.title}-${index}`} className="border-t-3 border-secondary/30 pt-5">
//             <blockquote className="text-lg">“{item.description}”</blockquote>
//             <figcaption className="mt-3 text-sm font-semibold">{item.title}{item.value ? <span className="font-normal text-muted in-[.on-dark]:text-white/80">, {item.value}</span> : null}</figcaption>
//           </figure>
//         ))}
//       </div>
//     </Listing>
//   );
// }

// function Social({ section }) {
//   const social = useSelector((s) => s.organization.data?.social);
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <>
//           <Heading section={section} id={id} />
//           <SocialLinks social={social} className="flex flex-wrap gap-3" />
//           <Buttons buttons={section.buttons} className="mt-4" />
//         </>
//       )}
//     </Shell>
//   );
// }

// function Newsletter({ section }) {
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <div className="grid gap-8 lg:grid-cols-2">
//           <Heading section={section} id={id} />
//           <div className={section.background === 'dark' ? '' : 'on-dark rounded-brand bg-primary p-5 text-on-primary'}><NewsletterForm /></div>
//         </div>
//       )}
//     </Shell>
//   );
// }

// function Contact({ section }) {
//   const org = useSelector((s) => s.organization.data);
//   return (
//     <Shell section={section}>
//       {(id) => (
//         <>
//           <Heading section={section} id={id} />
//           <ul className="space-y-2">
//             {org?.address && <li className="flex gap-2"><MapPin className="size-5 shrink-0" aria-hidden="true" />{org.address}</li>}
//             {org?.phone && <li className="flex gap-2"><Phone className="size-5 shrink-0" aria-hidden="true" /><a href={`tel:${org.phone.replace(/[^\d+]/g, '')}`}>{org.phone}</a></li>}
//             {org?.email && <li className="flex gap-2"><Mail className="size-5 shrink-0" aria-hidden="true" /><a href={`mailto:${org.email}`}>{org.email}</a></li>}
//           </ul>
//           <Buttons buttons={section.buttons} className="mt-6" />
//         </>
//       )}
//     </Shell>
//   );
// }

// const grid3 = 'grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3';

// export function HomeSection({ section, heroCampaign }) {
//   switch (section.type) {
//     case 'hero': return <Hero section={section} campaign={heroCampaign} />;
//     case 'intro':
//     case 'about': return <Intro section={section} />;
//     case 'stats': return <Stats section={section} />;
//     case 'campaigns': return <Cards section={section} items={section.data} empty="New campaigns will be listed here.">{(items) => <div className={grid3}>{items.map((c) => <CampaignCard key={c._id} campaign={c} />)}</div>}</Cards>;
//     case 'steps': return <Steps section={section} />;
//     case 'impact': return <Impact section={section} />;
//     case 'occasions': return <Occasions section={section} />;
//     case 'stories': return <Cards section={section} items={section.data} empty="Stories will appear here once published.">{(items) => <div className={grid3}>{items.map((a) => <NewsCard key={a._id} article={a} />)}</div>}</Cards>;
//     case 'events': return <Cards section={section} items={section.data} empty="There are no upcoming events at the moment.">{(items) => <div className="rule-list border-y border-line">{items.map((e) => <EventCard key={e._id} event={e} />)}</div>}</Cards>;
//     case 'news': return <Cards section={section} items={section.data} empty="News will appear here once published.">{(items) => <div className={grid3}>{items.map((a) => <NewsCard key={a._id} article={a} />)}</div>}</Cards>;
//     case 'gallery': return <Cards section={section} items={section.data} empty="Photos will appear here once published.">{(items) => <GalleryGrid items={items} />}</Cards>;
//     case 'testimonials': return <Testimonials section={section} />;
//     case 'transparency': return <Transparency section={section} />;
//     case 'social': return <Social section={section} />;
//     case 'newsletter': return <Newsletter section={section} />;
//     case 'contact': return <Contact section={section} />;
//     default: return <Banner section={section} />;
//   }
// }
import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router';
import {
  motion,
  animate,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  useMotionValue,
  useMotionTemplate,
  useSpring,
} from 'motion/react';
import { BadgeCheck, Mail, MapPin, Phone } from 'lucide-react';
import { SectionHeading } from '@/components/layout/Page';
import { ButtonLink, SmartLink } from '@/components/common/Button';
import { MediaImage } from '@/components/common/MediaImage';
import { ContentBody } from '@/components/common/ContentBody';
import { Ledger } from '@/components/common/Ledger';
import { SampleBadge } from '@/components/common/StatusBadge';
import { CampaignCard, EventCard, NewsCard } from '@/components/cards/Cards';
import { GalleryGrid } from '@/components/cards/GalleryGrid';
import { SocialLinks } from '@/components/layout/Footer';
import { NewsletterForm } from '@/features/inquiries/NewsletterForm';
import { fileUrl } from '@/services/files';
import { count } from '@/utils/format';
import { cx } from '@/utils/cx';
import { Reels } from './Reels';
import { Donors } from './Donors';
import { Reviews } from './Reviews';
import { Registrations } from './Registrations';
import { Slider, isFeaturedSet } from './Slider';

const backgrounds = { paper: 'bg-paper', white: 'bg-white', tint: 'bg-tint', dark: 'on-dark bg-primary text-on-primary' };
const grid3 = 'grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3';
const ease = [0.22, 1, 0.36, 1];
const viewport = { once: true, margin: '-80px' };

/* =====================================================================
   ANIMATION HELPERS (shared by every section)
   Only motion/layout — all colors still come from your theme tokens.
   ===================================================================== */

/** Fade + slide + un-blur when scrolled into view. */
function Reveal({ children, className, delay = 0, x = 0, y = 36, scale = 1 }) {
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

/** Parent that staggers its <Item> children in when scrolled into view. */
function Stagger({ as: Tag = 'div', className, children, gap = 0.1 }) {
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

/** Child of <Stagger>: springs up (or in from the side) and lifts on hover. */
function Item({ as: Tag = 'div', from = 0, lift = true, className, children }) {
  const reduced = useReducedMotion();
  const M = motion[Tag];
  if (reduced) return <Tag className={className}>{children}</Tag>;
  return (
    <M
      className={className}
      variants={{
        hidden: { opacity: 0, x: from, y: from ? 0 : 44, scale: 0.94 },
        show: { opacity: 1, x: 0, y: 0, scale: 1, transition: { duration: 0.75, ease } },
      }}
      whileHover={lift ? { y: -6 } : undefined}
    >
      {children}
    </M>
  );
}

/** Image/video frame with curtain reveal, zoom-settle and hover zoom. */
function MediaReveal({ children, className, fromRight = false }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={cx('overflow-hidden rounded-brand', className)}
      initial={{ clipPath: fromRight ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', opacity: 0.4 }}
      whileInView={{ clipPath: 'inset(0 0% 0 0%)', opacity: 1 }}
      viewport={viewport}
      transition={{ duration: 1.1, ease }}
    >
      <motion.div
        className="h-full w-full"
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

/** Number that counts up when it scrolls into view. */
function CountUp({ value, prefix, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const reduced = useReducedMotion();
  const target = Number(value);
  const numeric = Number.isFinite(target);
  const [n, setN] = useState(reduced || !numeric ? value : 0);
  useEffect(() => {
    if (!inView || reduced || !numeric) return undefined;
    const controls = animate(0, target, { duration: 2, ease, onUpdate: (v) => setN(Math.round(v)) });
    return () => controls.stop();
  }, [inView, reduced, numeric, target]);
  return <span ref={ref}>{prefix}{count(n)}{suffix}</span>;
}

/** Buttons spring in one after another, lift on hover, press on tap. */
function Buttons({ buttons, dark, className }) {
  const reduced = useReducedMotion();
  if (!buttons?.length) return null;
  return (
    <div className={cx('flex flex-wrap gap-3', className)}>
      {buttons.map((b, i) => (
        <motion.div
          key={`${b.url}-${b.label}`}
          {...(reduced
            ? {}
            : {
                initial: { opacity: 0, y: 20, scale: 0.9 },
                whileInView: { opacity: 1, y: 0, scale: 1 },
                viewport,
                transition: { type: 'spring', stiffness: 140, damping: 14, delay: 0.2 + i * 0.1 },
                whileHover: { y: -3, scale: 1.04 },
                whileTap: { scale: 0.97 },
              })}
        >
          <ButtonLink to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>
        </motion.div>
      ))}
    </div>
  );
}

/** Section wrapper: drifting parallax blobs + dotted grid behind the content. */
function Shell({ section, children, className }) {
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -90]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 90]);
  const id = `section-${section._id}`;
  return (
    <section
      ref={ref}
      aria-labelledby={section.title ? id : undefined}
      className={cx('section relative isolate overflow-hidden', backgrounds[section.background] ?? backgrounds.paper, className)}
    >
      {!reduced && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <motion.div
            style={{ y: y2 }}
            className="absolute inset-0 text-secondary/15 in-[.on-dark]:text-white/10 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
          />
          <motion.span
            style={{ y: y1 }}
            className="absolute -left-24 top-10 h-64 w-64 rounded-full bg-secondary/10 blur-3xl"
            animate={{ x: [0, 40, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.span
            style={{ y: y2 }}
            className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
            animate={{ x: [0, -40, 0], scale: [1, 1.2, 1] }}
            transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      )}
      <div className="container-page">{children(id)}</div>
    </section>
  );
}

const Heading = ({ section, id, action }) => (section.title
  ? <Reveal y={28}><SectionHeading id={id} title={section.title} eyebrow={section.eyebrow} description={section.description} action={action} /></Reveal>
  : null);

/** A heading with the section's buttons aligned to its right on wide screens. */
const Listing = ({ section, children }) => (
  <Shell section={section}>
    {(id) => (
      <>
        <Heading section={section} id={id} action={<Buttons buttons={section.buttons} dark={section.background === 'dark'} />} />
        {children}
      </>
    )}
  </Shell>
);

function Video({ media }) {
  if (!media) return null;
  return <video src={fileUrl(media.url)} controls preload="metadata" playsInline className="aspect-video w-full rounded-brand bg-ink" aria-label={media.caption || media.altText || 'Video'}><track kind="captions" /></video>;
}

/* =====================================================================
   HERO (unchanged animation)
   ===================================================================== */

function AutoVideo({ media, className }) {
  return (
    <video
      className={className}
      src={fileUrl(media.url)}
      poster={media.poster ? fileUrl(media.poster) : undefined}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      controls={false}
      disablePictureInPicture
      controlsList="nodownload nofullscreen noremoteplayback"
      onContextMenu={(e) => e.preventDefault()}
      aria-label={media.caption || media.altText || 'Video'}
    />
  );
}

function HeroButtons({ buttons, dark, reduced, delay }) {
  if (!buttons?.length) return null;
  return (
    <div className="mt-7 flex flex-wrap gap-3">
      {buttons.map((b, i) => (
        <motion.div
          key={`${b.url}-${b.label}`}
          {...(reduced
            ? {}
            : {
                initial: { opacity: 0, y: 18, scale: 0.9 },
                animate: { opacity: 1, y: 0, scale: 1 },
                transition: { type: 'spring', stiffness: 140, damping: 14, delay: delay + i * 0.1 },
                whileHover: { y: -3, scale: 1.04 },
                whileTap: { scale: 0.97 },
              })}
        >
          <ButtonLink to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>
        </motion.div>
      ))}
    </div>
  );
}

function Hero({ section, campaign }) {
  const reduced = useReducedMotion();
  const ref = useRef(null);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -40]);
  const mediaY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 60]);
  const blobY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 140]);
  const gridY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 60]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-5, 5]), { stiffness: 120, damping: 16 });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), { stiffness: 120, damping: 16 });
  const onMediaMove = (e) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onMediaLeave = () => { mx.set(0); my.set(0); };

  const sx = useMotionValue(-600);
  const sy = useMotionValue(-600);
  const spotlight = useMotionTemplate`radial-gradient(460px circle at ${sx}px ${sy}px, currentColor, transparent 70%)`;
  const onSectionMove = (e) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    sx.set(e.clientX - r.left);
    sy.set(e.clientY - r.top);
  };

  const rise = (delay) =>
    reduced ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease } };

  const words = String(section.title ?? '').split(' ').filter(Boolean);
  const titleEnd = 0.15 + words.length * 0.08;
  const mediaClass = 'h-full w-full rounded-2xl object-cover';

  return (
    <section
      ref={ref}
      onPointerMove={onSectionMove}
      className={cx('relative isolate overflow-hidden', backgrounds[section.background] ?? backgrounds.paper)}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <motion.div
          style={{ y: gridY }}
          className="absolute inset-0 text-secondary/25 in-[.on-dark]:text-white/15 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        />

        {!reduced && (
          <>
            <motion.div style={{ background: spotlight }} className="absolute inset-0 text-secondary/20 in-[.on-dark]:text-white/10" />

            <motion.div style={{ y: blobY }} className="absolute inset-0">
              <motion.span
                className="absolute -left-24 top-8 h-72 w-72 rounded-full bg-secondary/15 blur-3xl"
                animate={{ x: [0, 50, 0], y: [0, 36, 0], scale: [1, 1.18, 1] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.span
                className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-accent/20 blur-3xl"
                animate={{ x: [0, -50, 0], y: [0, -36, 0], scale: [1, 1.22, 1] }}
                transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.span
                className="absolute left-1/3 top-1/2 h-56 w-56 rounded-full bg-secondary/10 blur-3xl"
                animate={{ x: [0, -40, 30, 0], y: [0, 40, -20, 0] }}
                transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.div>

            <motion.span
              className="absolute -left-16 bottom-16 hidden size-44 rounded-full border-2 border-dashed border-secondary/30 lg:block"
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
            />
            <motion.span
              className="absolute right-[8%] top-10 hidden size-20 rounded-2xl border-2 border-accent/50 lg:block"
              animate={{ rotate: [12, 192, 372], y: [0, -14, 0] }}
              transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            />
          </>
        )}
      </div>

      <div className="container-page relative z-10 grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-[0.72fr_1.5fr] lg:gap-10 lg:py-14">
        <motion.div style={{ y: textY }} className="relative z-20 lg:pr-2">
          {section.eyebrow && (
            <motion.p
              {...rise(0)}
              className="mb-4 inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-secondary/10 px-3 py-1 text-sm font-semibold text-secondary in-[.on-dark]:border-accent/40 in-[.on-dark]:bg-accent/10 in-[.on-dark]:text-accent"
            >
              <span className="relative flex size-2">
                {!reduced && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />}
                <span className="relative inline-flex size-2 rounded-full bg-accent" />
              </span>
              {section.eyebrow}
            </motion.p>
          )}

          <h1
            aria-label={section.title}
            className="flex flex-wrap gap-x-[0.28em] !text-[clamp(1.9rem,3.4vw,3rem)] !leading-[1.1]"
          >
            {words.map((w, i) => {
              const last = i === words.length - 1;
              return (
                <span key={i} aria-hidden className="relative inline-block overflow-hidden pb-1.5 align-bottom">
                  <motion.span
                    className="relative z-10 inline-block"
                    initial={reduced ? false : { y: '115%', rotate: 5, opacity: 0 }}
                    animate={{ y: 0, rotate: 0, opacity: 1 }}
                    transition={{ duration: 0.75, delay: 0.1 + i * 0.08, ease }}
                  >
                    {w}
                  </motion.span>
                  {last && !reduced && (
                    <motion.span
                      className="absolute inset-x-0 bottom-0.5 z-0 h-[0.16em] origin-left rounded-full bg-accent/70"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.8, delay: titleEnd + 0.1, ease }}
                    />
                  )}
                </span>
              );
            })}
          </h1>

          {section.description && (
            <motion.p {...rise(titleEnd)} className="mt-4 max-w-md text-base text-muted in-[.on-dark]:text-white/85 sm:text-lg">
              {section.description}
            </motion.p>
          )}

          <HeroButtons buttons={section.buttons} dark={section.background === 'dark'} reduced={reduced} delay={titleEnd + 0.25} />
        </motion.div>

        <motion.div
          style={{ y: mediaY, perspective: 1200 }}
          className="relative min-w-0"
          onPointerMove={onMediaMove}
          onPointerLeave={onMediaLeave}
          initial={reduced ? false : { opacity: 0, x: 70 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.95, delay: 0.15, ease }}
        >
          <motion.div
            aria-hidden
            className="absolute -inset-3 -z-10 rounded-[1.75rem] bg-gradient-to-br from-secondary/30 via-accent/20 to-transparent blur-2xl"
            animate={reduced ? undefined : { opacity: [0.7, 1, 0.7], scale: [1, 1.03, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          />

          {!reduced && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute -right-5 -top-5 z-30 hidden size-14 lg:block"
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            >
              <span className="absolute left-1/2 top-0 size-3 -translate-x-1/2 rounded-full bg-accent shadow-lift" />
              <span className="absolute inset-1 rounded-full border border-dashed border-accent/50" />
            </motion.span>
          )}

          <motion.div style={reduced ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}>
            <motion.div
              initial={reduced ? false : { clipPath: 'inset(0 100% 0 0 round 1rem)' }}
              animate={{ clipPath: 'inset(0 0% 0 0 round 1rem)' }}
              transition={{ duration: 1.2, delay: 0.3, ease }}
              className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lift ring-1 ring-black/5 sm:aspect-video lg:aspect-auto lg:h-[min(72vh,560px)]"
            >
              <motion.div
                className="h-full w-full"
                initial={reduced ? false : { scale: 1.2 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.8, delay: 0.3, ease }}
              >
                {section.video ? (
                  <AutoVideo media={section.video} className={mediaClass} />
                ) : (
                  section.image && (
                    <MediaImage media={section.image} ratio="h-full" priority sizes="(max-width: 1024px) 100vw, 860px" />
                  )
                )}
              </motion.div>

              {!reduced && (
                <motion.span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                  initial={{ x: '-150%' }}
                  animate={{ x: ['-150%', '380%'] }}
                  transition={{ duration: 2.2, delay: 1.8, repeat: Infinity, repeatDelay: 5, ease: 'easeInOut' }}
                />
              )}

              {!reduced && (
                <>
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-3 size-8 rounded-tl-lg border-l-2 border-t-2 border-accent"
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6, delay: 1.4, ease }}
                  />
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute bottom-3 right-3 size-8 rounded-br-lg border-b-2 border-r-2 border-accent"
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6, delay: 1.55, ease }}
                  />
                </>
              )}
            </motion.div>

            {campaign && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 1 }}
                style={{ translateZ: reduced ? 0 : 60 }}
              >
                <motion.div
                  animate={reduced ? undefined : { y: [0, -8, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                  whileHover={reduced ? undefined : { scale: 1.03 }}
                  className="panel relative mx-3 -mt-12 overflow-hidden p-4 text-ink shadow-lift sm:mr-auto sm:ml-6 sm:max-w-md sm:p-5"
                >
                  {!reduced && (
                    <motion.span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                      initial={{ x: '-150%' }}
                      animate={{ x: ['-150%', '400%'] }}
                      transition={{ duration: 1.8, delay: 2.4, repeat: Infinity, repeatDelay: 6, ease: 'easeInOut' }}
                    />
                  )}
                  <p className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <Link to={`/campaigns/${campaign.slug}`} className="link font-display">{campaign.title}</Link>
                    <SampleBadge show={campaign.isSample} />
                  </p>
                  <Ledger raised={campaign.raisedAmount} target={campaign.targetAmount} progress={campaign.progress} donors={campaign.donorCount} />
                </motion.div>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      </div>

      {!reduced && (
        <motion.div
          aria-hidden
          style={{ opacity: cueOpacity }}
          className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 text-muted in-[.on-dark]:text-white/70 xl:block"
        >
          <span className="flex h-8 w-5 justify-center rounded-full border-2 border-current pt-1.5">
            <motion.span
              className="block size-1.5 rounded-full bg-current"
              animate={{ y: [0, 10, 0], opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </span>
        </motion.div>
      )}
    </section>
  );
}

/* =====================================================================
   OTHER SECTIONS — now animated
   ===================================================================== */

function Intro({ section }) {
  const data = section.data ?? {};
  const text = section.description || data.introduction;
  return (
    <Shell section={section}>
      {(id) => (
        <div className={cx('grid gap-10', section.image && 'lg:grid-cols-[5fr_6fr] lg:gap-16')}>
          {section.image && (
            <MediaReveal>
              <MediaImage media={section.image} ratio="aspect-[4/3] lg:aspect-[4/5]" sizes="(max-width: 1024px) 100vw, 460px" />
            </MediaReveal>
          )}
          <Stagger className="self-center" gap={0.12}>
            {section.eyebrow && <Item lift={false}><p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{section.eyebrow}</p></Item>}
            <Item lift={false}><h2 id={id}>{section.title}</h2></Item>
            {text && <Item lift={false}><p className="mt-4 text-lg whitespace-pre-line text-muted in-[.on-dark]:text-white/85">{text}</p></Item>}
            <Item lift={false}>
              <dl className="mt-6 rule-list border-y border-line">
                {[['Mission', data.mission], ['Vision', data.vision]].filter(([, v]) => v).map(([term, value]) => (
                  <div key={term} className="grid gap-1 py-4 sm:grid-cols-[7rem_1fr]">
                    <dt className="font-display font-bold">{term}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </Item>
            <Buttons buttons={section.buttons} className="mt-6" />
          </Stagger>
        </div>
      )}
    </Shell>
  );
}

function Stats({ section }) {
  const items = section.data?.items ?? [];
  if (!items.length) return null;
  return (
    <Listing section={section}>
      <Stagger as="dl" className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
        {items.map((item) => (
          <Item key={item.label} className="flex flex-col-reverse justify-end border-l-3 border-accent pl-4">
            <dt className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{item.label}</dt>
            <dd className="font-display text-3xl font-bold tabular-nums sm:text-4xl"><CountUp value={item.value} prefix={item.prefix} suffix={item.suffix} /></dd>
          </Item>
        ))}
      </Stagger>
      {section.data?.isSample && <Reveal><p className="mt-6"><SampleBadge /> <span className="ml-1 text-sm text-muted in-[.on-dark]:text-white/75">These figures are placeholders, not real results.</span></p></Reveal>}
    </Listing>
  );
}

function Cards({ section, items, empty, children }) {
  return (
    <Listing section={section}>
      {items?.length ? children(items) : <Reveal><p className="text-muted in-[.on-dark]:text-white/80">{empty}</p></Reveal>}
    </Listing>
  );
}

function Steps({ section }) {
  return (
    <Listing section={section}>
      <Stagger as="ol" gap={0.14} className="grid gap-x-8 gap-y-0 md:grid-cols-2 lg:grid-cols-3">
        {section.items.map((step, index) => (
          <Item as="li" key={`${step.title}-${index}`} className="relative flex gap-4 pb-7 lg:block lg:pt-5">
            {/* Top line that draws itself in */}
            <motion.span
              aria-hidden
              className="absolute inset-x-0 top-0 hidden h-[3px] origin-left bg-secondary/30 lg:block"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={viewport}
              transition={{ duration: 1, delay: 0.2 + index * 0.12, ease }}
            />
            <motion.span
              className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-on-primary lg:mb-3"
              aria-hidden="true"
              // Animates on mount instead of on scroll: the scroll trigger left the numbers stuck at zero size on phones.
              initial={{ scale: 0.4, opacity: 0, rotate: -90 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.25 + index * 0.12 }}
              whileHover={{ rotate: 360, scale: 1.12 }}
            >
              {index + 1}
            </motion.span>
            <div>
              <h3>{step.title}</h3>
              <p className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{step.description}</p>
              {step.url && <SmartLink to={step.url} className="link mt-1 inline-block text-sm">Open: {step.title}</SmartLink>}
            </div>
          </Item>
        ))}
      </Stagger>
    </Listing>
  );
}

function Impact({ section }) {
  return (
    <Shell section={section}>
      {(id) => (
        <div className={cx('grid gap-10', section.image && 'lg:grid-cols-[3fr_2fr]')}>
          <div>
            <Heading section={section} id={id} />
            <Stagger as="ul" className="rule-list border-y border-line">
              {section.items.map((item, index) => (
                <Item as="li" from={-60} lift={false} key={`${item.title}-${index}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
                  <span className="w-24 shrink-0 font-display text-2xl font-bold text-primary tabular-nums in-[.on-dark]:text-accent">{item.value}</span>
                  <span className="min-w-0 flex-1 basis-52">
                    <span className="block font-semibold">{item.title}</span>
                    <span className="block text-sm text-muted in-[.on-dark]:text-white/80">{item.description}</span>
                  </span>
                  {item.url && <ButtonLink to={item.url} variant="secondary" size="sm" aria-label={`Donate towards ${item.title}`}>Donate</ButtonLink>}
                </Item>
              ))}
            </Stagger>
            <Buttons buttons={section.buttons} className="mt-6" />
          </div>
          {section.image && (
            <MediaReveal fromRight className="self-end">
              <MediaImage media={section.image} ratio="aspect-[4/5]" sizes="(max-width: 1024px) 100vw, 420px" />
            </MediaReveal>
          )}
        </div>
      )}
    </Shell>
  );
}

function Occasions({ section }) {
  const occasions = section.data ?? [];
  return (
    <Shell section={section}>
      {(id) => (
        <div className={cx('grid items-center gap-10', section.image && 'lg:grid-cols-2')}>
          {section.image && (
            <MediaReveal>
              <MediaImage media={section.image} ratio="aspect-[16/10]" sizes="(max-width: 1024px) 100vw, 560px" />
            </MediaReveal>
          )}
          <div>
            <Heading section={section} id={id} />
            <Stagger as="ul" gap={0.07} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {occasions.map((occasion) => (
                <Item as="li" key={occasion}>
                  <ButtonLink to={`/donate?occasion=${encodeURIComponent(occasion)}`} variant="secondary" className="w-full">{occasion}</ButtonLink>
                </Item>
              ))}
            </Stagger>
            <Buttons buttons={section.buttons} className="mt-6" />
          </div>
        </div>
      )}
    </Shell>
  );
}

function Banner({ section }) {
  const visual = section.video || section.image;
  return (
    <Shell section={section}>
      {(id) => (
        <div className={cx('grid items-center gap-10', visual && 'lg:grid-cols-2')}>
          <Stagger gap={0.12}>
            {section.eyebrow && <Item lift={false}><p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{section.eyebrow}</p></Item>}
            {section.title && <Item lift={false}><h2 id={id}>{section.title}</h2></Item>}
            <Item lift={false}><ContentBody text={section.description} className="mt-4" /></Item>
            {section.items?.length > 0 && (
              <Item lift={false}>
                <ul className="mt-5 space-y-3">
                  {section.items.map((item, i) => (
                    <li key={`${item.title}-${i}`}>
                      <p className="font-semibold">{item.value && <span className="mr-2">{item.value}</span>}{item.url ? <SmartLink to={item.url} className="underline underline-offset-4">{item.title}</SmartLink> : item.title}</p>
                      {item.description && <p className="text-sm opacity-80">{item.description}</p>}
                      {item.image && <MediaImage media={item.image} className="mt-2 max-w-sm" />}
                    </li>
                  ))}
                </ul>
              </Item>
            )}
            <Buttons buttons={section.buttons} dark={section.background === 'dark'} className="mt-7" />
          </Stagger>
          {section.video
            ? <Reveal x={60} y={0} scale={0.95}><Video media={section.video} /></Reveal>
            : section.image && <MediaReveal fromRight><MediaImage media={section.image} sizes="(max-width: 1024px) 100vw, 560px" /></MediaReveal>}
        </div>
      )}
    </Shell>
  );
}

function Transparency({ section }) {
  return (
    <Listing section={section}>
      <Stagger as="ul" className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {section.items.map((item, index) => (
          <Item as="li" key={`${item.title}-${index}`} className="flex gap-3 border-t border-line pt-5">
            <motion.span
              className="shrink-0"
              initial={{ scale: 0, rotate: -120 }}
              whileInView={{ scale: 1, rotate: 0 }}
              viewport={viewport}
              transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 + index * 0.08 }}
              whileHover={{ rotate: 360, scale: 1.2 }}
            >
              <BadgeCheck className="size-6 text-secondary in-[.on-dark]:text-accent" aria-hidden="true" />
            </motion.span>
            <div>
              <h3>{item.url ? <SmartLink to={item.url} className="underline underline-offset-4">{item.title}</SmartLink> : item.title}</h3>
              <p className="mt-1 text-sm text-muted in-[.on-dark]:text-white/80">{item.description}</p>
            </div>
          </Item>
        ))}
      </Stagger>
    </Listing>
  );
}

function Testimonials({ section }) {
  const items = section.items?.filter((i) => i.description) ?? [];
  if (!items.length) return null;
  return (
    <Listing section={section}>
      <Stagger className={grid3} gap={0.14}>
        {items.map((item, index) => (
          <Item as="figure" key={`${item.title}-${index}`} className="relative border-t-3 border-secondary/30 pt-5">
            <motion.span
              aria-hidden
              className="absolute inset-x-0 -top-[3px] h-[3px] origin-left bg-accent"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={viewport}
              transition={{ duration: 1.1, delay: 0.3 + index * 0.12, ease }}
            />
            <blockquote className="text-lg">“{item.description}”</blockquote>
            <figcaption className="mt-3 text-sm font-semibold">{item.title}{item.value ? <span className="font-normal text-muted in-[.on-dark]:text-white/80">, {item.value}</span> : null}</figcaption>
          </Item>
        ))}
      </Stagger>
    </Listing>
  );
}

function Social({ section }) {
  const social = useSelector((s) => s.organization.data?.social);
  return (
    <Shell section={section}>
      {(id) => (
        <>
          <Heading section={section} id={id} />
          <Reveal delay={0.15} y={24} scale={0.96}><SocialLinks social={social} className="flex flex-wrap gap-3" /></Reveal>
          <Buttons buttons={section.buttons} className="mt-4" />
        </>
      )}
    </Shell>
  );
}

function Newsletter({ section }) {
  return (
    <Shell section={section}>
      {(id) => (
        <div className="grid gap-8 lg:grid-cols-2">
          <Heading section={section} id={id} />
          <Reveal x={60} y={0} delay={0.15}>
            <div className={section.background === 'dark' ? '' : 'on-dark rounded-brand bg-primary p-5 text-on-primary'}><NewsletterForm /></div>
          </Reveal>
        </div>
      )}
    </Shell>
  );
}

function Contact({ section }) {
  const org = useSelector((s) => s.organization.data);
  return (
    <Shell section={section}>
      {(id) => (
        <>
          <Heading section={section} id={id} />
          <Stagger as="ul" className="space-y-2" gap={0.12}>
            {org?.address && <Item as="li" from={-40} lift={false} className="flex gap-2"><MapPin className="size-5 shrink-0" aria-hidden="true" />{org.address}</Item>}
            {org?.phone && <Item as="li" from={-40} lift={false} className="flex gap-2"><Phone className="size-5 shrink-0" aria-hidden="true" /><a href={`tel:${org.phone.replace(/[^\d+]/g, '')}`}>{org.phone}</a></Item>}
            {org?.email && <Item as="li" from={-40} lift={false} className="flex gap-2"><Mail className="size-5 shrink-0" aria-hidden="true" /><a href={`mailto:${org.email}`}>{org.email}</a></Item>}
          </Stagger>
          <Buttons buttons={section.buttons} className="mt-6" />
        </>
      )}
    </Shell>
  );
}

export function HomeSection({ section, heroCampaign }) {
  switch (section.type) {
    case 'hero': return <Hero section={section} campaign={heroCampaign} />;
    case 'intro':
    case 'about': return <Intro section={section} />;
    case 'stats': return <Stats section={section} />;
    case 'campaigns': return <Cards section={section} items={section.data} empty="New campaigns will be listed here.">{(items) => (isFeaturedSet(section, items)
      ? <Reveal><Slider label="featured campaigns">{items.map((c) => <CampaignCard key={c._id} campaign={c} />)}</Slider></Reveal>
      : <Stagger className={grid3}>{items.map((c) => <Item key={c._id}><CampaignCard campaign={c} /></Item>)}</Stagger>)}</Cards>;
    case 'steps': return <Steps section={section} />;
    case 'impact': return <Impact section={section} />;
    case 'occasions': return <Occasions section={section} />;
    case 'stories': return <Cards section={section} items={section.data} empty="Stories will appear here once published.">{(items) => <Stagger className={grid3}>{items.map((a) => <Item key={a._id}><NewsCard article={a} /></Item>)}</Stagger>}</Cards>;
    case 'events': return <Cards section={section} items={section.data} empty="There are no upcoming events at the moment.">{(items) => (isFeaturedSet(section, items)
      ? <Reveal><Slider label="featured events">{items.map((e) => <div key={e._id} className="h-full rounded-2xl bg-white p-5 text-ink shadow-lift ring-1 ring-black/5 [&>article]:py-0 sm:[&>article]:flex-col sm:[&>article>div:last-child]:flex-row"><EventCard event={e} /></div>)}</Slider></Reveal>
      : <Stagger className="rule-list border-y border-line" gap={0.12}>{items.map((e) => <Item key={e._id} from={-60} lift={false}><EventCard event={e} /></Item>)}</Stagger>)}</Cards>;
    case 'news': return <Cards section={section} items={section.data} empty="News will appear here once published.">{(items) => (isFeaturedSet(section, items)
      ? <Reveal><Slider label="featured news">{items.map((a) => <NewsCard key={a._id} article={a} />)}</Slider></Reveal>
      : <Stagger className={grid3}>{items.map((a) => <Item key={a._id}><NewsCard article={a} /></Item>)}</Stagger>)}</Cards>;
    case 'gallery': return <Cards section={section} items={section.data} empty="Photos will appear here once published.">{(items) => <Reveal scale={0.94}><GalleryGrid items={items} /></Reveal>}</Cards>;
    case 'testimonials': return <Testimonials section={section} />;
    case 'reels': return <Reels section={section} />;
    case 'donors': return <Donors section={section} />;
    case 'reviews': return <Reviews section={section} />;
    case 'registrations': return <Registrations section={section} />;
    case 'transparency': return <Transparency section={section} />;
    case 'social': return <Social section={section} />;
    case 'newsletter': return <Newsletter section={section} />;
    case 'contact': return <Contact section={section} />;
    default: return <Banner section={section} />;
  }
}