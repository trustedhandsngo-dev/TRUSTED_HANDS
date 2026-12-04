// import { Link } from 'react-router';
// import { PageContainer, PageHeader } from '@/components/layout/Page';
// import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
// import { ButtonLink } from '@/components/common/Button';
// import { ApplicationForm } from '@/features/volunteers/ApplicationForm';
// import { useAuth } from '@/hooks/useAuth';
// import { useApi } from '@/hooks/useApi';

// export default function VolunteerRegisterPage() {
//   const { user, status } = useAuth();
//   const volunteer = user?.userType === 'volunteer';
//   const mine = useApi('/volunteer-applications/mine', { enabled: volunteer });
//   const open = mine.data?.find((a) => a.status !== 'Rejected');

//   let content;
//   if (status === 'loading' || (volunteer && !mine.data && !mine.error)) content = <LoadingSkeleton count={6} />;
//   else if (user?.userType === 'staff') content = <Notice tone="warning" title="You are signed in as an administrator">Sign out before submitting a volunteer application.</Notice>;
//   else if (mine.error) content = <ErrorDisplay error={mine.error} onRetry={mine.reload} />;
//   else if (open) content = <Notice title="You already have an application"><p>Its status is {open.status}.</p><ButtonLink to="/volunteer/dashboard" size="sm" className="mt-3">View my dashboard</ButtonLink></Notice>;
//   else content = <ApplicationForm key={user?._id ?? 'guest'} user={volunteer ? user : null} />;

//   return (
//     <>
//       <PageHeader title="Volunteer application" description="Fields marked with an asterisk are required." crumbs={[{ label: 'Volunteer', to: '/volunteer' }, { label: 'Apply' }]} />
//       <PageContainer narrow>
//         {!user && status !== 'loading' && <p className="mb-6 text-sm">Already applied? <Link to="/volunteer/login" className="link">Sign in to check your status</Link>.</p>}
//         {content}
//       </PageContainer>
//     </>
//   );
// }


import { Link } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { ButtonLink } from '@/components/common/Button';
import { ApplicationForm } from '@/features/volunteers/ApplicationForm';
import { useAuth } from '@/hooks/useAuth';
import { useApi } from '@/hooks/useApi';

/* =====================================================================
   ANIMATION HELPERS — motion only; all colors still come from theme tokens
   (same helpers as the other pages; move to a shared file if you like)
   ===================================================================== */
const ease = [0.22, 1, 0.36, 1];

/** Fade + slide + un-blur on load. */
function Reveal({ children, className, delay = 0, x = 0, y = 28 }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x, y, filter: 'blur(8px)' }}
      animate={{ opacity: 1, x: 0, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.85, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

/** Swaps between loading / notice / error / form with a smooth cross-slide. */
function Swap({ id, children }) {
  const reduced = useReducedMotion();
  if (reduced) return <div>{children}</div>;
  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, y: 36, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.98 }}
      transition={{ duration: 0.55, ease }}
    >
      {children}
    </motion.div>
  );
}

/** Button springs in, lifts on hover, presses on tap. */
function Pop({ children, delay = 0.4 }) {
  const reduced = useReducedMotion();
  if (reduced) return children;
  return (
    <motion.div
      className="inline-block"
      initial={{ opacity: 0, y: 16, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 140, damping: 14, delay }}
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

export default function VolunteerRegisterPage() {
  const { user, status } = useAuth();
  const volunteer = user?.userType === 'volunteer';
  const mine = useApi('/volunteer-applications/mine', { enabled: volunteer });
  const open = mine.data?.find((a) => a.status !== 'Rejected');

  let content;
  let contentKey;
  if (status === 'loading' || (volunteer && !mine.data && !mine.error)) { contentKey = 'loading'; content = <LoadingSkeleton count={6} />; }
  else if (user?.userType === 'staff') { contentKey = 'staff'; content = <Notice tone="warning" title="You are signed in as an administrator">Sign out before submitting a volunteer application.</Notice>; }
  else if (mine.error) { contentKey = 'error'; content = <ErrorDisplay error={mine.error} onRetry={mine.reload} />; }
  else if (open) { contentKey = 'open'; content = <Notice title="You already have an application"><p>Its status is {open.status}.</p><Pop delay={0.35}><ButtonLink to="/volunteer/dashboard" size="sm" className="mt-3">View my dashboard</ButtonLink></Pop></Notice>; }
  else { contentKey = `form-${user?._id ?? 'guest'}`; content = <ApplicationForm key={user?._id ?? 'guest'} user={volunteer ? user : null} />; }

  return (
    <>
      <PageHeader title="Volunteer application" description="Fields marked with an asterisk are required." crumbs={[{ label: 'Volunteer', to: '/volunteer' }, { label: 'Apply' }]} />
      <div className="relative isolate">
        <Backdrop />
        <PageContainer narrow>
          {!user && status !== 'loading' && (
            <Reveal x={-40} y={0} delay={0.15}>
              <p className="mb-6 text-sm">Already applied? <Link to="/volunteer/login" className="link">Sign in to check your status</Link>.</p>
            </Reveal>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <Swap id={contentKey} key={contentKey}>{content}</Swap>
          </AnimatePresence>
        </PageContainer>
      </div>
    </>
  );
}