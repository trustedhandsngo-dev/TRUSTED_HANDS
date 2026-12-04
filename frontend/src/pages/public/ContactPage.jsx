// import { useState } from 'react';
// import { Link } from 'react-router';
// import { useSelector } from 'react-redux';
// import { useForm } from 'react-hook-form';
// import { zodResolver } from '@hookform/resolvers/zod';
// import { z } from 'zod';
// import { Clock, Mail, MapPin, Phone, Siren } from 'lucide-react';
// import { api } from '@/services/api';
// import { PageContainer, PageHeader } from '@/components/layout/Page';
// import { SocialLinks } from '@/components/layout/Footer';
// import { CheckboxField, Honeypot, TextAreaField, TextField } from '@/components/forms/Fields';
// import { Button, ButtonLink } from '@/components/common/Button';
// import { Notice } from '@/components/common/Feedback';
// import { applyServerError } from '@/utils/forms';
// import { email, optionalPhone, text } from '@/utils/validation';

// export const inquirySchema = z.object({
//   name: text('your name', 2, 120),
//   email,
//   phone: optionalPhone,
//   subject: text('a subject', 3, 200),
//   message: text('your message', 10, 5000),
//   consent: z.literal(true, { error: 'Accept the privacy notice to send your message' }),
//   website: z.string().optional(),
// });

// export function ContactForm() {
//   const [sent, setSent] = useState('');
//   const [failure, setFailure] = useState('');
//   const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(inquirySchema), defaultValues: { name: '', email: '', phone: '', subject: '', message: '', consent: false, website: '' } });
//   const submit = handleSubmit(async (values) => {
//     setSent('');
//     setFailure('');
//     try {
//       const response = await api.post('/inquiries', values);
//       setSent(response.data.message);
//       reset();
//     } catch (error) {
//       setFailure(applyServerError(error, setError).message);
//     }
//   });
//   return (
//     <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
//       <TextField label="Name" required autoComplete="name" registration={register('name')} error={errors.name} />
//       <TextField label="Email address" required type="email" autoComplete="email" registration={register('email')} error={errors.email} />
//       <TextField label="Phone number" type="tel" autoComplete="tel" registration={register('phone')} error={errors.phone} />
//       <TextField label="Subject" required registration={register('subject')} error={errors.subject} />
//       <TextAreaField label="Message" required rows={6} className="sm:col-span-2" registration={register('message')} error={errors.message} />
//       <CheckboxField className="sm:col-span-2" label={<>I agree that my details are used to answer this message, as set out in the <Link className="link" to="/privacy-policy" target="_blank">privacy policy</Link>.</>} registration={register('consent')} error={errors.consent} />
//       <Honeypot registration={register('website')} />
//       {failure && <Notice tone="danger" className="sm:col-span-2" title="Your message was not sent">{failure}</Notice>}
//       <div className="sm:col-span-2" aria-live="polite">
//         <Button type="submit" loading={isSubmitting}>Send message</Button>
//         {sent && <Notice tone="success" className="mt-4">{sent}</Notice>}
//       </div>
//     </form>
//   );
// }

// export default function ContactPage() {
//   const org = useSelector((s) => s.organization.data);
//   const rows = [
//     [MapPin, 'Address', org?.address],
//     [Phone, 'Phone', org?.phone, org?.phone && `tel:${org.phone.replace(/[^\d+]/g, '')}`],
//     [Mail, 'Email', org?.email, org?.email && `mailto:${org.email}`],
//     [Clock, 'Office hours', org?.officeHours],
//     [Siren, 'Emergency contact', org?.emergencyContact],
//   ].filter((r) => r[2]);
//   return (
//     <>
//       <PageHeader title="Contact us" description="Questions about donating, volunteering, events or partnership are welcome." />
//       <PageContainer>
//         <div className="grid gap-12 lg:grid-cols-[2fr_3fr]">
//           <div>
//             <h2 className="mb-4 text-2xl">Reach us</h2>
//             <dl className="rule-list border-y border-line">
//               {rows.map(([Icon, label, value, href]) => (
//                 <div key={label} className="flex gap-3 py-4">
//                   <Icon className="mt-0.5 size-5 shrink-0 text-secondary" aria-hidden="true" />
//                   <div className="min-w-0"><dt className="text-[0.8125rem] text-muted">{label}</dt><dd className="font-semibold break-words whitespace-pre-line">{href ? <a className="link" href={href}>{value}</a> : value}</dd></div>
//                 </div>
//               ))}
//             </dl>
//             <SocialLinks social={org?.social} className="mt-5 flex flex-wrap gap-2" />
//             <p className="mt-5 text-sm">Common questions are answered on the <Link className="link" to="/faq">FAQ page</Link>.</p>
//           </div>
//           <div>
//             <h2 className="mb-4 text-2xl">Send a message</h2>
//             <ContactForm />
//           </div>
//         </div>
//         {(org?.mapEmbedUrl || org?.mapLink) && (
//           <section className="mt-12">
//             <h2 className="mb-4 text-2xl">Find us</h2>
//             {org.mapEmbedUrl && <iframe src={org.mapEmbedUrl} title="Map showing our location" className="h-80 w-full rounded-brand border border-line" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
//             {org.mapLink && <ButtonLink to={org.mapLink} variant="secondary" size="sm" className="mt-3">Open in maps</ButtonLink>}
//           </section>
//         )}
//       </PageContainer>
//     </>
//   );
// }

import { useState } from 'react';
import { Link } from 'react-router';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Clock, Mail, MapPin, Phone, Siren } from 'lucide-react';
import { api } from '@/services/api';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { SocialLinks } from '@/components/layout/Footer';
import { CheckboxField, Honeypot, TextAreaField, TextField } from '@/components/forms/Fields';
import { Button, ButtonLink } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import LocationMap from './LocationMap';
import { applyServerError } from '@/utils/forms';
import { email, optionalPhone, text } from '@/utils/validation';

export const inquirySchema = z.object({
  name: text('your name', 2, 120),
  email,
  phone: optionalPhone,
  subject: text('a subject', 3, 200),
  message: text('your message', 10, 5000),
  consent: z.literal(true, { error: 'Accept the privacy notice to send your message' }),
  website: z.string().optional(),
});

/* ---------- Motion helpers (colors are untouched; theme tokens only) ---------- */

const ease = [0.22, 1, 0.36, 1];
const inView = { once: true, amount: 0.15 };

/** Fade + slide variants. With reduced motion the hidden state equals the visible one. */
const reveal = (reduced, { x = 0, y = 24 } = {}) => ({
  hidden: reduced ? {} : { opacity: 0, x, y },
  show: { opacity: 1, x: 0, y: 0, transition: { duration: 0.6, ease } },
});

const stagger = (reduced, gap = 0.08, delay = 0.05) => ({
  hidden: {},
  show: { transition: reduced ? {} : { staggerChildren: gap, delayChildren: delay } },
});

/** Section heading with an accent bar that draws itself in. */
function SectionTitle({ children, reduced, className = 'mb-5' }) {
  return (
    <motion.div
      className={className}
      variants={stagger(reduced, 0.1, 0)}
      initial="hidden"
      whileInView="show"
      viewport={inView}
    >
      <motion.h2 variants={reveal(reduced, { y: 16 })} className="text-2xl">{children}</motion.h2>
      <motion.span
        aria-hidden
        className="mt-2 block h-1 w-12 origin-left rounded-full bg-accent"
        variants={{ hidden: reduced ? {} : { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.7, ease } } }}
      />
    </motion.div>
  );
}

/* ---------- Form ---------- */

export function ContactForm() {
  const reduced = useReducedMotion();
  const [sent, setSent] = useState('');
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(inquirySchema), defaultValues: { name: '', email: '', phone: '', subject: '', message: '', consent: false, website: '' } });
  const submit = handleSubmit(async (values) => {
    setSent('');
    setFailure('');
    try {
      const response = await api.post('/inquiries', values);
      setSent(response.data.message);
      reset();
    } catch (error) {
      setFailure(applyServerError(error, setError).message);
    }
  });

  const item = reveal(reduced, { y: 22 });

  return (
    <motion.form
      onSubmit={submit}
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      variants={stagger(reduced, 0.08, 0.1)}
      initial="hidden"
      whileInView="show"
      viewport={inView}
    >
      <motion.div variants={item}><TextField label="Name" required autoComplete="name" registration={register('name')} error={errors.name} /></motion.div>
      <motion.div variants={item}><TextField label="Email address" required type="email" autoComplete="email" registration={register('email')} error={errors.email} /></motion.div>
      <motion.div variants={item}><TextField label="Phone number" type="tel" autoComplete="tel" registration={register('phone')} error={errors.phone} /></motion.div>
      <motion.div variants={item}><TextField label="Subject" required registration={register('subject')} error={errors.subject} /></motion.div>
      <motion.div variants={item} className="sm:col-span-2"><TextAreaField label="Message" required rows={6} registration={register('message')} error={errors.message} /></motion.div>
      <motion.div variants={item} className="sm:col-span-2">
        <CheckboxField label={<>I agree that my details are used to answer this message, as set out in the <Link className="link" to="/privacy-policy" target="_blank">privacy policy</Link>.</>} registration={register('consent')} error={errors.consent} />
      </motion.div>
      <Honeypot registration={register('website')} />

      {/* Error: expands in with a short shake */}
      <AnimatePresence>
        {failure && (
          <motion.div
            key="failure"
            className="overflow-hidden sm:col-span-2"
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={reduced ? { opacity: 1, height: 'auto' } : { opacity: 1, height: 'auto', x: [0, -8, 8, -5, 5, 0] }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.5, ease }}
          >
            <Notice tone="danger" title="Your message was not sent">{failure}</Notice>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div variants={item} className="sm:col-span-2" aria-live="polite">
        <motion.div
          className="inline-block"
          whileHover={reduced ? undefined : { y: -3, scale: 1.03 }}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18 }}
        >
          <Button type="submit" loading={isSubmitting}>Send message</Button>
        </motion.div>

        {/* Success: springs in */}
        <AnimatePresence>
          {sent && (
            <motion.div
              key="sent"
              className="mt-4"
              initial={reduced ? false : { opacity: 0, scale: 0.9, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            >
              <Notice tone="success">{sent}</Notice>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.form>
  );
}

/* ---------- Page ---------- */

export default function ContactPage() {
  const org = useSelector((s) => s.organization.data);
  const reduced = useReducedMotion();
  const rows = [
    [MapPin, 'Address', org?.address],
    [Phone, 'Phone', org?.phone, org?.phone && `tel:${org.phone.replace(/[^\d+]/g, '')}`],
    [Mail, 'Email', org?.email, org?.email && `mailto:${org.email}`],
    [Clock, 'Office hours', org?.officeHours],
    [Siren, 'Emergency contact', org?.emergencyContact],
  ].filter((r) => r[2]);

  const rowVariant = reveal(reduced, { x: -32, y: 0 });

  return (
    <>
      <PageHeader title="Contact us" description="Questions about donating, volunteering, events or partnership are welcome." />

      <div className="relative isolate overflow-hidden">
        {/* Decorative background: dotted grid + drifting blobs */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 text-secondary/20 bg-[radial-gradient(currentColor_1.2px,transparent_1.2px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
          {!reduced && (
            <>
              <motion.span
                className="absolute -left-24 top-16 size-72 rounded-full bg-secondary/10 blur-3xl"
                animate={{ x: [0, 50, 0], y: [0, 36, 0], scale: [1, 1.15, 1] }}
                transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.span
                className="absolute -right-24 bottom-10 size-96 rounded-full bg-accent/15 blur-3xl"
                animate={{ x: [0, -50, 0], y: [0, -36, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
              />
            </>
          )}
        </div>

        <PageContainer>
          <div className="grid gap-12 lg:grid-cols-[2fr_3fr]">
            {/* LEFT: contact details */}
            <div>
              <SectionTitle reduced={reduced}>Reach us</SectionTitle>

              <motion.dl
                className="rule-list border-y border-line"
                variants={stagger(reduced, 0.1, 0.15)}
                initial="hidden"
                whileInView="show"
                viewport={inView}
              >
                {rows.map(([Icon, label, value, href]) => (
                  <motion.div
                    key={label}
                    variants={rowVariant}
                    whileHover={reduced ? undefined : { x: 6 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                    className="group flex gap-3 py-4"
                  >
                    <motion.span
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary/10"
                      whileHover={reduced ? undefined : { scale: 1.15, rotate: -8 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                    >
                      <motion.span
                        className="grid place-items-center"
                        animate={reduced || label !== 'Emergency contact' ? undefined : { scale: [1, 1.2, 1] }}
                        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      >
                        <Icon className="size-5 shrink-0 text-secondary" aria-hidden="true" />
                      </motion.span>
                    </motion.span>
                    <div className="min-w-0">
                      <dt className="text-[0.8125rem] text-muted">{label}</dt>
                      <dd className="font-semibold break-words whitespace-pre-line">{href ? <a className="link" href={href}>{value}</a> : value}</dd>
                    </div>
                  </motion.div>
                ))}
              </motion.dl>

              <motion.div
                variants={reveal(reduced, { y: 18 })}
                initial="hidden"
                whileInView="show"
                viewport={inView}
                transition={{ delay: 0.3 }}
              >
                <SocialLinks social={org?.social} className="mt-5 flex flex-wrap gap-2" />
                <p className="mt-5 text-sm">Common questions are answered on the <Link className="link" to="/faq">FAQ page</Link>.</p>
              </motion.div>
            </div>

            {/* RIGHT: form */}
            <div>
              <SectionTitle reduced={reduced}>Send a message</SectionTitle>
              <ContactForm />
            </div>
          </div>

          {/* Map: Agartala, Tripura */}
          <section className="mt-12">
            <SectionTitle reduced={reduced}>Find us</SectionTitle>

            <div className="overflow-hidden rounded-brand border border-line">
              <LocationMap />
            </div>

            {org?.mapLink && (
              <motion.div
                className="mt-3 inline-block"
                whileHover={reduced ? undefined : { y: -3, scale: 1.03 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
              >
                <ButtonLink to={org.mapLink} variant="secondary" size="sm">Open in maps</ButtonLink>
              </motion.div>
            )}
          </section>
        </PageContainer>
      </div>
    </>
  );
}