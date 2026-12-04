// import { useState } from 'react';
// import { NavLink, useLocation } from 'react-router';
// import { useSelector } from 'react-redux';
// import { Heart, Menu, UserRound } from 'lucide-react';
// import { Brand } from './Brand';
// import { MobileNav } from './MobileNav';
// import { ButtonLink } from '@/components/common/Button';
// import { useAuth } from '@/hooks/useAuth';
// import { isInternal, safeLink } from '@/utils/safeUrl';

// export function useNavigationLinks(area) {
//   const links = useSelector((s) => s.settings.data?.navigation?.[area]);
//   return (links ?? []).filter((link) => link.visible !== false && safeLink(link.url));
// }

// export function accountLink(user) {
//   if (user?.userType === 'staff') return { label: 'Admin dashboard', url: '/admin/dashboard' };
//   if (user?.userType === 'volunteer') return { label: 'My dashboard', url: '/volunteer/dashboard' };
//   return { label: 'Volunteer sign in', url: '/volunteer/login' };
// }

// export function Header() {
//   const managed = useNavigationLinks('header');
//   const links = managed.some((l) => l.url === '/') ? managed : [{ label: 'Home', url: '/' }, ...managed];
//   const { user } = useAuth();
//   const { pathname } = useLocation();
//   const [openOn, setOpenOn] = useState(null);
//   // The menu belongs to the page it was opened on, so navigating closes it.
//   const open = openOn === pathname;
//   const account = accountLink(user);

//   return (
//     <header className="sticky top-0 z-30 border-b border-line bg-white">
//       <div className="container-page flex h-17 items-center justify-between gap-3 max-w-[84rem]">
//         <Brand />
//         <nav aria-label="Main" className="hidden xl:block">
//           <ul className="flex items-center">
//             {links.map((link) => (
//               <li key={`${link.url}-${link.label}`}>
//                 {isInternal(link.url)
//                   ? <NavLink to={link.url} end={link.url === '/'} className={({ isActive }) => `block border-b-2 px-2.5 py-5.5 text-sm font-semibold whitespace-nowrap ${isActive ? 'border-secondary text-primary' : 'border-transparent hover:border-line'}`}>{link.label}</NavLink>
//                   : <a href={link.url} className="block border-b-2 border-transparent px-2.5 py-5.5 text-sm font-semibold whitespace-nowrap hover:border-line">{link.label}</a>}
//               </li>
//             ))}
//           </ul>
//         </nav>
//         <div className="flex shrink-0 items-center gap-2">
//           <ButtonLink to={account.url} variant="ghost" size="sm" className="hidden 2xl:inline-flex" icon={UserRound}>{account.label}</ButtonLink>
//           <ButtonLink to="/donate" size="sm" icon={Heart} className="min-h-10"><span className="max-[400px]:hidden">Donate now</span><span className="min-[401px]:hidden">Donate</span></ButtonLink>
//           <button type="button" className="grid size-11 place-items-center rounded-brand text-primary hover:bg-tint xl:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpenOn(pathname)}>
//             <Menu className="size-6" aria-hidden="true" />
//           </button>
//         </div>
//       </div>
//       <MobileNav open={open} onClose={() => setOpenOn(null)} links={links} account={account} />
//     </header>
//   );
// }


import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useSelector } from 'react-redux';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { Heart, Menu, UserRound } from 'lucide-react';
import { Brand } from './Brand';
import { MobileNav } from './MobileNav';
import { ButtonLink } from '@/components/common/Button';
import { useAuth } from '@/hooks/useAuth';
import { isInternal, safeLink } from '@/utils/safeUrl';

export function useNavigationLinks(area) {
  const links = useSelector((s) => s.settings.data?.navigation?.[area]);
  return (links ?? []).filter((link) => link.visible !== false && safeLink(link.url));
}

export function accountLink(user) {
  if (user?.userType === 'staff') return { label: 'Admin dashboard', url: '/admin/dashboard' };
  if (user?.userType === 'volunteer') return { label: 'My dashboard', url: '/volunteer/dashboard' };
  return { label: 'Volunteer sign in', url: '/volunteer/login' };
}

/* ---------- Motion helpers (theme tokens only, no new colors) ---------- */

const ease = [0.22, 1, 0.36, 1];

/** Heart that beats every few seconds. Receives the size classes ButtonLink passes to its icon. */
function BeatingHeart(props) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex"
      animate={reduced ? undefined : { scale: [1, 1.3, 1, 1.22, 1] }}
      transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2, ease: 'easeInOut' }}
    >
      <Heart {...props} />
    </motion.span>
  );
}

/** One desktop nav link: label, a bar that grows on hover, and a shared underline that glides to the active link. */
function NavItem({ link, reduced }) {
  const base = 'group relative block px-2.5 py-5.5 text-sm font-semibold whitespace-nowrap transition-colors';
  const hoverBar = (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-2 bottom-0 h-0.5 origin-center scale-x-0 rounded-full bg-secondary/40 transition-transform duration-300 group-hover:scale-x-100"
    />
  );

  if (!isInternal(link.url)) {
    return (
      <a href={link.url} className={`${base} hover:text-primary`}>
        {link.label}
        {hoverBar}
      </a>
    );
  }

  return (
    <NavLink
      to={link.url}
      end={link.url === '/'}
      className={({ isActive }) => `${base} ${isActive ? 'text-primary' : 'hover:text-primary'}`}
    >
      {({ isActive }) => (
        <>
          {link.label}
          {isActive ? (
            <motion.span
              layoutId="header-active-link"
              aria-hidden
              className="pointer-events-none absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-secondary"
              transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }}
            />
          ) : hoverBar}
        </>
      )}
    </NavLink>
  );
}

export function Header() {
  const reduced = useReducedMotion();
  const managed = useNavigationLinks('header');
  const links = managed.some((l) => l.url === '/') ? managed : [{ label: 'Home', url: '/' }, ...managed];
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [openOn, setOpenOn] = useState(null);
  // The menu belongs to the page it was opened on, so navigating closes it.
  const open = openOn === pathname;
  const account = accountLink(user);

  /* Scroll: shadow once you leave the top + a thin progress bar along the top edge */
  const [scrolled, setScrolled] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 8));
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });

  const navList = {
    hidden: {},
    show: { transition: reduced ? {} : { staggerChildren: 0.06, delayChildren: 0.25 } },
  };
  const navItem = {
    hidden: reduced ? {} : { opacity: 0, y: -14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
  };

  return (
    <header className={`sticky top-0 z-30 border-b border-line bg-white transition-shadow duration-300 ${scrolled ? 'shadow-lift' : ''}`}>
      {/* Reading-progress bar */}
      {!reduced && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 origin-left bg-accent"
          style={{ scaleX: progress }}
        />
      )}

      <motion.div
        className="container-page flex h-17 items-center justify-between gap-3 max-w-[84rem]"
        initial={reduced ? false : { opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease }}
      >
        <motion.div
          initial={reduced ? false : { opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease }}
          whileHover={reduced ? undefined : { scale: 1.03 }}
        >
          <Brand />
        </motion.div>

        <nav aria-label="Main" className="hidden xl:block">
          <motion.ul className="flex items-center" variants={navList} initial="hidden" animate="show">
            {links.map((link) => (
              <motion.li key={`${link.url}-${link.label}`} variants={navItem} whileHover={reduced ? undefined : { y: -1 }}>
                <NavItem link={link} reduced={reduced} />
              </motion.li>
            ))}
          </motion.ul>
        </nav>

        <motion.div
          className="flex shrink-0 items-center gap-2"
          initial={reduced ? false : { opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease }}
        >
          <motion.div
            className="hidden 2xl:block"
            whileHover={reduced ? undefined : { y: -2 }}
            whileTap={reduced ? undefined : { scale: 0.97 }}
          >
            <ButtonLink to={account.url} variant="ghost" size="sm" icon={UserRound}>{account.label}</ButtonLink>
          </motion.div>

          {/* Donate: beating heart + a ring that pulses outward every few seconds */}
          <motion.div
            className="relative"
            whileHover={reduced ? undefined : { y: -2, scale: 1.04 }}
            whileTap={reduced ? undefined : { scale: 0.96 }}
          >
            {!reduced && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-brand border-2 border-accent"
                animate={{ scale: [1, 1.25], opacity: [0.7, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.2, ease: 'easeOut' }}
              />
            )}
            <ButtonLink to="/donate" size="sm" icon={BeatingHeart} className="relative min-h-10"><span className="max-[400px]:hidden">Donate now</span><span className="min-[401px]:hidden">Donate</span></ButtonLink>
          </motion.div>

          <motion.button
            type="button"
            className="grid size-11 place-items-center rounded-brand text-primary hover:bg-tint xl:hidden"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpenOn(pathname)}
            whileTap={reduced ? undefined : { scale: 0.88, rotate: 90 }}
            transition={{ type: 'spring', stiffness: 400, damping: 18 }}
          >
            <Menu className="size-6" aria-hidden="true" />
          </motion.button>
        </motion.div>
      </motion.div>

      <MobileNav open={open} onClose={() => setOpenOn(null)} links={links} account={account} />
    </header>
  );
}