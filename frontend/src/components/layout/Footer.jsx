

// import { useEffect } from 'react';
// import { useDispatch, useSelector } from 'react-redux';
// import { motion, useReducedMotion } from 'motion/react';
// import { ArrowUp, Clock, Mail, MapPin, Phone } from 'lucide-react';
// import { Brand } from './Brand';
// import { useNavigationLinks } from './Header';
// import { SmartLink } from '@/components/common/Button';
// import { NewsletterForm } from '@/features/inquiries/NewsletterForm';
// import { fetchCampaignOptions } from '@/store/slices/campaignSlice';

// const socialNames = { facebook: 'Facebook', instagram: 'Instagram', x: 'X', youtube: 'YouTube', linkedin: 'LinkedIn', whatsapp: 'WhatsApp' };

// /* Link style: same as before, plus a small nudge to the right on hover (pure CSS). */
// const footLink = 'inline-flex min-h-8 items-center rounded-sm text-sm text-white/85 underline-offset-4 transition-transform duration-200 hover:translate-x-1 hover:text-white hover:underline';

// /* ---------- Social icons (inline SVG, no extra package needed) ---------- */

// const svg = (children) => function SocialIcon(props) {
//   return (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
//       {children}
//     </svg>
//   );
// };

// const socialIcons = {
//   facebook: svg(<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />),
//   instagram: svg(
//     <>
//       <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
//       <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
//       <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
//     </>,
//   ),
//   x: svg(
//     <>
//       <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
//       <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
//     </>,
//   ),
//   youtube: svg(
//     <>
//       <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
//       <path d="m10 15 5-3-5-3z" />
//     </>,
//   ),
//   linkedin: svg(
//     <>
//       <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
//       <rect width="4" height="12" x="2" y="9" />
//       <circle cx="4" cy="4" r="2" />
//     </>,
//   ),
//   whatsapp: svg(
//     <>
//       <path d="M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9" />
//       <path d="M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1" />
//     </>,
//   ),
// };

// /* ---------- Motion helpers (white tints and theme tokens only) ---------- */

// const ease = [0.22, 1, 0.36, 1];
// const inView = { once: true, amount: 0.12 };

// const reveal = (reduced, { x = 0, y = 24 } = {}) => ({
//   hidden: reduced ? {} : { opacity: 0, x, y },
//   show: { opacity: 1, x: 0, y: 0, transition: { duration: 0.6, ease } },
// });

// const stagger = (reduced, gap = 0.08, delay = 0.05) => ({
//   hidden: {},
//   show: { transition: reduced ? {} : { staggerChildren: gap, delayChildren: delay } },
// });

// function useMotionSet() {
//   const reduced = useReducedMotion();
//   return {
//     reduced,
//     col: reveal(reduced, { y: 28 }),
//     list: stagger(reduced, 0.05, 0.12),
//     li: reveal(reduced, { x: -14, y: 0 }),
//   };
// }

// /* ---------- Social links ---------- */

// export function SocialLinks({ social, className }) {
//   const reduced = useReducedMotion();
//   const entries = Object.entries(social ?? {}).filter(([key, value]) => socialNames[key] && value);
//   if (!entries.length) return null;

//   const pop = {
//     hidden: reduced ? {} : { opacity: 0, scale: 0.4, y: 14 },
//     show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 220, damping: 14 } },
//   };

//   return (
//     <motion.ul
//       className={className ?? 'mt-5 flex flex-wrap gap-3'}
//       variants={stagger(reduced, 0.08, 0.1)}
//       initial="hidden"
//       whileInView="show"
//       viewport={inView}
//     >
//       {entries.map(([key, value]) => {
//         const href = key === 'whatsapp' && !/^https?:/i.test(value) ? `https://wa.me/${value.replace(/\D/g, '')}` : value;
//         const Icon = socialIcons[key];
//         return (
//           <motion.li
//             key={key}
//             variants={pop}
//             whileHover={reduced ? undefined : { y: -4, scale: 1.12 }}
//             whileTap={reduced ? undefined : { scale: 0.94 }}
//           >
//             <SmartLink
//               to={href}
//               title={socialNames[key]}
//               className={className
//                 ? 'btn btn-secondary btn-sm'
//                 : 'grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25'}
//             >
//               <Icon className={className ? 'size-4' : 'size-5'} />
//               <span className="sr-only">{socialNames[key]}</span>
//             </SmartLink>
//           </motion.li>
//         );
//       })}
//     </motion.ul>
//   );
// }

// /* ---------- Fallbacks: used only when the server sends nothing ---------- */

// // Put your real details between the quotes. Details saved in the admin panel take priority.
// const FALLBACK_CONTACT = {
//   address: '',
//   phone: '',
//   email: '',
//   officeHours: '',
// };

// const FALLBACK_QUICK = [
//   { label: 'About us', url: '/about' },
//   { label: 'Campaigns', url: '/campaigns' },
//   { label: 'Donate', url: '/donate' },
//   { label: 'Volunteer', url: '/volunteer' },
//   { label: 'Digital library', url: '/library' },
//   { label: 'Contact', url: '/contact' },
// ];

// const FALLBACK_LEGAL = [
//   { label: 'Privacy Policy', url: '/privacy-policy' },
//   { label: 'Terms', url: '/terms' },
//   { label: 'Donation Policy', url: '/donation-policy' },
//   { label: 'Refund Policy', url: '/refund-policy' },
//   { label: 'Volunteer Guidelines', url: '/volunteer-guidelines' },
//   { label: 'Disclaimer', url: '/disclaimer' },
//   { label: 'FAQ', url: '/faq' },
// ];

// /* ---------- Footer ---------- */

// function Column({ title, children }) {
//   const { col } = useMotionSet();
//   return <motion.div variants={col}><h2 className="mb-3 text-base">{title}</h2>{children}</motion.div>;
// }

// export function Footer() {
//   const dispatch = useDispatch();
//   const organization = useSelector((s) => s.organization.data);
//   const campaigns = useSelector((s) => s.campaign.data);
//   const managedQuick = useNavigationLinks('footer');
//   const managedLegal = useNavigationLinks('legal');
//   const quick = managedQuick.length ? managedQuick : FALLBACK_QUICK;
//   const legal = managedLegal.length ? managedLegal : FALLBACK_LEGAL;
//   const contact = Object.fromEntries(Object.entries(FALLBACK_CONTACT).map(([key, value]) => [key, organization?.[key] || value]));
//   const { reduced, col, list, li } = useMotionSet();
//   useEffect(() => { dispatch(fetchCampaignOptions()); }, [dispatch]);

//   const toTop = () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
//   const iconHover = 'mt-0.5 size-4 shrink-0 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-125';

//   return (
//     <footer className="on-dark relative isolate overflow-hidden bg-primary text-on-primary">
//       {/* Background layers (decorative) */}
//       <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
//         <div className="absolute inset-0 text-white/10 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]" />
//         {!reduced && (
//           <>
//             <motion.span
//               className="absolute -left-24 top-10 size-80 rounded-full bg-white/5 blur-3xl"
//               animate={{ x: [0, 50, 0], y: [0, 30, 0], scale: [1, 1.15, 1] }}
//               transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
//             />
//             <motion.span
//               className="absolute -right-24 bottom-0 size-96 rounded-full bg-accent/15 blur-3xl"
//               animate={{ x: [0, -50, 0], y: [0, -30, 0], scale: [1, 1.2, 1] }}
//               transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
//             />
//           </>
//         )}
//       </div>

//       {/* Accent line that draws across the top edge */}
//       <motion.span
//         aria-hidden
//         className="absolute inset-x-0 top-0 h-1 origin-left bg-accent"
//         initial={reduced ? false : { scaleX: 0 }}
//         whileInView={{ scaleX: 1 }}
//         viewport={{ once: true }}
//         transition={{ duration: 1.2, ease }}
//       />

//       <motion.div
//         className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1.3fr]"
//         variants={stagger(reduced, 0.12, 0.1)}
//         initial="hidden"
//         whileInView="show"
//         viewport={inView}
//       >
//         <motion.div variants={col}>
//           <Brand variant="footer" />
//           {organization?.footerText && <p className="mt-4 max-w-sm text-sm text-white/80">{organization.footerText}</p>}
//           <motion.ul className="mt-4 space-y-2 text-sm text-white/85" variants={list}>
//             {contact.address && <motion.li variants={li} className="group flex gap-2"><MapPin className={iconHover} aria-hidden="true" /><span>{contact.address}</span></motion.li>}
//             {contact.phone && <motion.li variants={li} className="group flex gap-2"><Phone className={iconHover} aria-hidden="true" /><a className="hover:underline" href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a></motion.li>}
//             {contact.email && <motion.li variants={li} className="group flex gap-2"><Mail className={iconHover} aria-hidden="true" /><a className="break-all hover:underline" href={`mailto:${contact.email}`}>{contact.email}</a></motion.li>}
//             {contact.officeHours && <motion.li variants={li} className="group flex gap-2"><Clock className={iconHover} aria-hidden="true" /><span>{contact.officeHours}</span></motion.li>}
//           </motion.ul>
//           <SocialLinks social={organization?.social} className={undefined} />
//         </motion.div>

//         <Column title="Quick links">
//           <motion.ul variants={list}>
//             {quick.map((link) => <motion.li key={link.url} variants={li}><SmartLink to={link.url} className={footLink}>{link.label}</SmartLink></motion.li>)}
//             <motion.li variants={li}><SmartLink to="/volunteer/login" className={footLink}>Volunteer sign in</SmartLink></motion.li>
//             <motion.li variants={li}><SmartLink to="/donate/confirmation" className={footLink}>Check donation status</SmartLink></motion.li>
//             <motion.li variants={li}><SmartLink to="/admin/login" className={footLink}>Admin login</SmartLink></motion.li>
//           </motion.ul>
//         </Column>

//         <Column title="Campaigns">
//           <motion.ul variants={list}>
//             {(campaigns ?? []).slice(0, 6).map((c) => <motion.li key={c._id} variants={li}><SmartLink to={`/campaigns/${c.slug}`} className={footLink}>{c.title}</SmartLink></motion.li>)}
//             <motion.li variants={li}><SmartLink to="/campaigns" className={footLink}>See all campaigns</SmartLink></motion.li>
//           </motion.ul>
//         </Column>

//         <Column title="Newsletter">
//           <p className="mb-3 text-sm text-white/80">Occasional updates about our work. Unsubscribe whenever you like.</p>
//           <NewsletterForm />
//         </Column>
//       </motion.div>

//       <motion.div
//         className="border-t border-white/15"
//         variants={reveal(reduced, { y: 16 })}
//         initial="hidden"
//         whileInView="show"
//         viewport={{ once: true, amount: 0.5 }}
//       >
//         <div className="container-page flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
//           <p className="text-[0.8125rem] text-white/75">© {new Date().getFullYear()} {organization?.copyrightText || organization?.name}</p>
//           <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
//             <ul className="flex flex-wrap gap-x-4">
//               {legal.map((link) => <li key={link.url}><SmartLink to={link.url} className={`${footLink} !text-[0.8125rem]`}>{link.label}</SmartLink></li>)}
//             </ul>
//             <motion.button
//               type="button"
//               onClick={toTop}
//               aria-label="Back to top"
//               className="grid size-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
//               whileHover={reduced ? undefined : { y: -4, scale: 1.1 }}
//               whileTap={reduced ? undefined : { scale: 0.92 }}
//             >
//               <motion.span
//                 className="grid place-items-center"
//                 animate={reduced ? undefined : { y: [0, -3, 0] }}
//                 transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
//               >
//                 <ArrowUp className="size-4" aria-hidden="true" />
//               </motion.span>
//             </motion.button>
//           </div>
//         </div>
//       </motion.div>
//     </footer>
//   );
// }


import { useEffect, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUp, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Brand } from './Brand';
import { useNavigationLinks } from './Header';
import { SmartLink } from '@/components/common/Button';
import { NewsletterForm } from '@/features/inquiries/NewsletterForm';
import { fetchCampaignOptions } from '@/store/slices/campaignSlice';

const socialNames = { facebook: 'Facebook', instagram: 'Instagram', x: 'X', youtube: 'YouTube', linkedin: 'LinkedIn', whatsapp: 'WhatsApp' };

/* Link style: same as before, plus a small nudge to the right on hover (pure CSS). */
const footLink = 'inline-flex min-h-8 items-center rounded-sm text-sm text-white/85 underline-offset-4 transition-transform duration-200 hover:translate-x-1 hover:text-white hover:underline';

/* ---------- Social icons (inline SVG, no extra package needed) ---------- */

const svg = (children) => function SocialIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {children}
    </svg>
  );
};

const socialIcons = {
  facebook: svg(<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />),
  instagram: svg(
    <>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </>,
  ),
  x: svg(
    <>
      <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
      <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
    </>,
  ),
  youtube: svg(
    <>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </>,
  ),
  linkedin: svg(
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </>,
  ),
  whatsapp: svg(
    <>
      <path d="M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9" />
      <path d="M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1" />
    </>,
  ),
};

/* ---------- Motion helpers (white tints and theme tokens only) ---------- */

const ease = [0.22, 1, 0.36, 1];
//const inView = { once: true, amount: 0.12 };

const reveal = (reduced, { x = 0, y = 24 } = {}) => ({
  hidden: reduced ? {} : { opacity: 0, x, y },
  show: { opacity: 1, x: 0, y: 0, transition: { duration: 0.6, ease } },
});

const stagger = (reduced, gap = 0.08, delay = 0.05) => ({
  hidden: {},
  show: { transition: reduced ? {} : { staggerChildren: gap, delayChildren: delay } },
});

function useMotionSet() {
  const reduced = useReducedMotion();
  return {
    reduced,
    col: reveal(reduced, { y: 28 }),
    list: stagger(reduced, 0.05, 0.12),
    li: reveal(reduced, { x: -14, y: 0 }),
  };
}

/*
 * ROOT-CAUSE FIX
 * --------------
 * Data-driven lists (contact details, campaigns, managed links) mount AFTER the
 * parent's "whileInView" animation may already have finished. Items mounted
 * late never received the "show" signal and stayed at opacity 0.
 *
 * AnimatedList is self-contained: it starts hidden and animates itself to
 * "show" on mount (no dependency on the parent or on scroll position).
 * `listKey` remounts it whenever the data changes so new items always animate in.
 * Animation can never leave links invisible.
 */
function AnimatedList({ children, className, listKey }) {
  const { list } = useMotionSet();
  return (
    <motion.ul
      key={listKey}
      className={className}
      variants={list}
      initial="hidden"
      animate="show"
    >
      {children}
    </motion.ul>
  );
}

/* Keeps the last non-empty value so a refetch that briefly returns empty data never wipes the UI. */
function useLastNonEmpty(value, isEmpty) {
  const ref = useRef(value);
  if (!isEmpty(value)) ref.current = value;
  return isEmpty(value) ? ref.current : value;
}

/* ---------- Social links ---------- */

export function SocialLinks({ social, className }) {
  const reduced = useReducedMotion();
  const entries = Object.entries(social ?? {}).filter(([key, value]) => socialNames[key] && value);
  if (!entries.length) return null;

  const pop = {
    hidden: reduced ? {} : { opacity: 0, scale: 0.4, y: 14 },
    show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 220, damping: 14 } },
  };

  return (
    <motion.ul
      key={entries.map(([key]) => key).join(',')}
      className={className ?? 'mt-5 flex flex-wrap gap-3'}
      variants={stagger(reduced, 0.08, 0.1)}
      initial="hidden"
      animate="show"
    >
      {entries.map(([key, value]) => {
        const href = key === 'whatsapp' && !/^https?:/i.test(value) ? `https://wa.me/${String(value).replace(/\D/g, '')}` : value;
        const Icon = socialIcons[key];
        return (
          <motion.li
            key={key}
            variants={pop}
            whileHover={reduced ? undefined : { y: -4, scale: 1.12 }}
            whileTap={reduced ? undefined : { scale: 0.94 }}
          >
            <SmartLink
              to={href}
              title={socialNames[key]}
              className={className
                ? 'btn btn-secondary btn-sm'
                : 'grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25'}
            >
              <Icon className={className ? 'size-4' : 'size-5'} />
              <span className="sr-only">{socialNames[key]}</span>
            </SmartLink>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

/* ---------- Fallbacks: used only when the server sends nothing ---------- */

// Put your real details between the quotes. Details saved in the admin panel take priority.
const FALLBACK_CONTACT = {
  address: '',
  phone: '',
  email: '',
  officeHours: '',
};

const FALLBACK_QUICK = [
  { label: 'About us', url: '/about' },
  { label: 'Campaigns', url: '/campaigns' },
  { label: 'Donate', url: '/donate' },
  { label: 'Volunteer', url: '/volunteer' },
  { label: 'Digital library', url: '/library' },
  { label: 'Contact', url: '/contact' },
];

const FALLBACK_LEGAL = [
  { label: 'Privacy Policy', url: '/privacy-policy' },
  { label: 'Terms', url: '/terms' },
  { label: 'Donation Policy', url: '/donation-policy' },
  { label: 'Refund Policy', url: '/refund-policy' },
  { label: 'Volunteer Guidelines', url: '/volunteer-guidelines' },
  { label: 'Disclaimer', url: '/disclaimer' },
  { label: 'FAQ', url: '/faq' },
];

/* ---------- Footer ---------- */

function Column({ title, children }) {
  const { col } = useMotionSet();
  return <motion.div variants={col}><h2 className="mb-3 text-base">{title}</h2>{children}</motion.div>;
}

const isEmptyList = (v) => !Array.isArray(v) || v.length === 0;
const isEmptyObject = (v) => !v || typeof v !== 'object' || Object.keys(v).length === 0;

export function Footer() {
  const dispatch = useDispatch();
  const organizationRaw = useSelector((s) => s.organization?.data);
  const campaignsRaw = useSelector((s) => s.campaign?.data);
  const managedQuick = useNavigationLinks('footer');
  const managedLegal = useNavigationLinks('legal');

  // Remember the last good data so a refetch / loading state never blanks the footer.
  const organization = useLastNonEmpty(organizationRaw, isEmptyObject);

  // Accept either an array or a wrapped shape like { items: [...] }.
  const campaignList = Array.isArray(campaignsRaw) ? campaignsRaw : (campaignsRaw?.items ?? campaignsRaw?.data ?? []);
  const campaigns = useLastNonEmpty(campaignList, isEmptyList);

  const quick = Array.isArray(managedQuick) && managedQuick.length ? managedQuick : FALLBACK_QUICK;
  const legal = Array.isArray(managedLegal) && managedLegal.length ? managedLegal : FALLBACK_LEGAL;

  const contact = useMemo(
    () => Object.fromEntries(Object.entries(FALLBACK_CONTACT).map(([key, value]) => [key, organization?.[key] || value])),
    [organization],
  );

  const visibleCampaigns = useMemo(
    () => (campaigns ?? []).filter((c) => c && c.slug && c.title).slice(0, 6),
    [campaigns],
  );

  const { reduced, col, li } = useMotionSet();
  useEffect(() => { dispatch(fetchCampaignOptions()); }, [dispatch]);

  const toTop = () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  const iconHover = 'mt-0.5 size-4 shrink-0 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-125';

  return (
    <footer className="on-dark relative isolate overflow-hidden bg-primary text-on-primary">
      {/* Background layers (decorative) */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 text-white/10 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]" />
        {!reduced && (
          <>
            <motion.span
              className="absolute -left-24 top-10 size-80 rounded-full bg-white/5 blur-3xl"
              animate={{ x: [0, 50, 0], y: [0, 30, 0], scale: [1, 1.15, 1] }}
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.span
              className="absolute -right-24 bottom-0 size-96 rounded-full bg-accent/15 blur-3xl"
              animate={{ x: [0, -50, 0], y: [0, -30, 0], scale: [1, 1.2, 1] }}
              transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            />
          </>
        )}
      </div>

      {/* Accent line that draws across the top edge */}
      <motion.span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 origin-left bg-accent"
        initial={reduced ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, ease }}
      />

      {/* Columns animate on mount (not on scroll) so content can never stay hidden */}
      <motion.div
        className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1.3fr]"
        variants={stagger(reduced, 0.12, 0.1)}
        initial="hidden"
        animate="show"
      >
        <motion.div variants={col}>
          <Brand variant="footer" />
          {organization?.footerText && <p className="mt-4 max-w-sm text-sm text-white/80">{organization.footerText}</p>}
          <AnimatedList
            className="mt-4 space-y-2 text-sm text-white/85"
            listKey={`${contact.address}|${contact.phone}|${contact.email}|${contact.officeHours}`}
          >
            {contact.address && <motion.li variants={li} className="group flex gap-2"><MapPin className={iconHover} aria-hidden="true" /><span>{contact.address}</span></motion.li>}
            {contact.phone && <motion.li variants={li} className="group flex gap-2"><Phone className={iconHover} aria-hidden="true" /><a className="hover:underline" href={`tel:${String(contact.phone).replace(/[^\d+]/g, '')}`}>{contact.phone}</a></motion.li>}
            {contact.email && <motion.li variants={li} className="group flex gap-2"><Mail className={iconHover} aria-hidden="true" /><a className="break-all hover:underline" href={`mailto:${contact.email}`}>{contact.email}</a></motion.li>}
            {contact.officeHours && <motion.li variants={li} className="group flex gap-2"><Clock className={iconHover} aria-hidden="true" /><span>{contact.officeHours}</span></motion.li>}
          </AnimatedList>
          <SocialLinks social={organization?.social} className={undefined} />
        </motion.div>

        <Column title="Quick links">
          <AnimatedList listKey={quick.map((l) => l.url).join(',')}>
            {quick.map((link) => <motion.li key={link.url} variants={li}><SmartLink to={link.url} className={footLink}>{link.label}</SmartLink></motion.li>)}
            <motion.li variants={li}><SmartLink to="/volunteer/login" className={footLink}>Volunteer sign in</SmartLink></motion.li>
            <motion.li variants={li}><SmartLink to="/donate/confirmation" className={footLink}>Check donation status</SmartLink></motion.li>
            <motion.li variants={li}><SmartLink to="/admin/login" className={footLink}>Admin login</SmartLink></motion.li>
          </AnimatedList>
        </Column>

        <Column title="Campaigns">
          <AnimatedList listKey={visibleCampaigns.map((c) => c._id ?? c.slug).join(',')}>
            {visibleCampaigns.map((c) => <motion.li key={c._id ?? c.slug} variants={li}><SmartLink to={`/campaigns/${c.slug}`} className={footLink}>{c.title}</SmartLink></motion.li>)}
            <motion.li variants={li}><SmartLink to="/campaigns" className={footLink}>See all campaigns</SmartLink></motion.li>
          </AnimatedList>
        </Column>

        <Column title="Newsletter">
          <p className="mb-3 text-sm text-white/80">Occasional updates about our work. Unsubscribe whenever you like.</p>
          <NewsletterForm />
        </Column>
      </motion.div>

      <motion.div
        className="border-t border-white/15"
        variants={reveal(reduced, { y: 16 })}
        initial="hidden"
        animate="show"
      >
        <div className="container-page flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
          <p className="text-[0.8125rem] text-white/75">© {new Date().getFullYear()} {organization?.copyrightText || organization?.name}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ul className="flex flex-wrap gap-x-4">
              {legal.map((link) => <li key={link.url}><SmartLink to={link.url} className={`${footLink} !text-[0.8125rem]`}>{link.label}</SmartLink></li>)}
            </ul>
            <motion.button
              type="button"
              onClick={toTop}
              aria-label="Back to top"
              className="grid size-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
              whileHover={reduced ? undefined : { y: -4, scale: 1.1 }}
              whileTap={reduced ? undefined : { scale: 0.92 }}
            >
              <motion.span
                className="grid place-items-center"
                animate={reduced ? undefined : { y: [0, -3, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </motion.span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </footer>
  );
}