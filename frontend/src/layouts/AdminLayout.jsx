import { Suspense, useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, ExternalLink, LogOut, Menu, UserRound } from 'lucide-react';
import { logout } from '@/store/slices/authSlice';
import { fetchNotifications } from '@/store/slices/notificationSlice';
import { useAuth } from '@/hooks/useAuth';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Notice, Spinner } from '@/components/common/Feedback';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Brand } from '@/components/layout/Brand';
import { Seo } from '@/components/common/Seo';
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm';
import { TwoFactorPanel } from '@/features/auth/TwoFactorPanel';
import { Dropdown } from '@/features/admin/Dropdown';
import { GlobalSearch } from '@/features/admin/GlobalSearch';
import { ADMIN_NAV, findAdminItem } from '@/routes/adminNav';
import { SkipLink } from './PublicLayout';
import { count, initials } from '@/utils/format';

function Navigation({ onNavigate }) {
  const { can } = useAuth();
  return (
    <nav aria-label="Admin" className="space-y-4 px-3 py-4">
      {ADMIN_NAV.map((section) => {
        const items = section.items.filter((entry) => can(...entry.any));
        if (!items.length) return null;
        return (
          <div key={section.group || 'main'}>
            {section.group && <p className="mb-1 px-3 text-xs font-semibold text-muted">{section.group}</p>}
            <ul>
              {items.map(({ path, label, icon: Icon }) => (
                <li key={path}>
                  <NavLink to={`/admin/${path}`} onClick={onNavigate}
                    className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-brand px-3 text-sm font-medium ${isActive ? 'bg-primary text-white' : 'text-ink hover:bg-tint'}`}>
                    <Icon className="size-4.5 shrink-0" aria-hidden="true" />{label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function Notifications() {
  const dispatch = useDispatch();
  const { items, total } = useSelector((s) => s.notification);
  return (
    <Dropdown label={total ? `Notifications, ${total} waiting` : 'Notifications'} onOpen={() => dispatch(fetchNotifications())}
      trigger={<span className="relative"><Bell className="size-5" aria-hidden="true" />{total > 0 && <span className="absolute -top-2 -right-2.5 min-w-4.5 rounded-full bg-accent px-1 text-center text-[0.6875rem] leading-4.5 font-bold text-on-accent" aria-hidden="true">{total > 99 ? '99+' : total}</span>}</span>}>
      <p className="px-3 py-1.5 text-sm font-semibold">Waiting for attention</p>
      {items.filter((i) => i.count > 0).length === 0 && <p className="px-3 pb-2 text-sm text-muted">Nothing is waiting.</p>}
      <ul>
        {items.filter((i) => i.count > 0).map((entry) => (
          <li key={entry.url}><Link to={entry.url} className="flex items-center justify-between gap-3 rounded-brand px-3 py-2 text-sm hover:bg-tint"><span>{entry.label}</span><span className="font-bold tabular-nums">{count(entry.count)}</span></Link></li>
        ))}
      </ul>
    </Dropdown>
  );
}

function ProfileMenu({ onSignOut }) {
  const { user } = useAuth();
  const row = 'flex min-h-10 w-full items-center gap-3 rounded-brand px-3 text-left text-sm hover:bg-tint';
  return (
    <Dropdown label="Your account" trigger={<><span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-bold text-white" aria-hidden="true">{initials(user.name)}</span><span className="hidden max-w-32 truncate text-sm font-semibold md:block">{user.name}</span></>}>
      <div className="border-b border-line px-3 pt-1 pb-2"><p className="text-sm font-semibold break-words">{user.name}</p><p className="text-xs break-all text-muted">{user.email}</p><p className="mt-0.5 text-xs text-muted">{user.role?.name}</p></div>
      <div className="pt-1">
        <Link to="/admin/account" className={row}><UserRound className="size-4" aria-hidden="true" />Account and security</Link>
        <Link to="/" className={row}><ExternalLink className="size-4" aria-hidden="true" />View website</Link>
        <button type="button" className={row} onClick={onSignOut}><LogOut className="size-4" aria-hidden="true" />Sign out</button>
      </div>
    </Dropdown>
  );
}

/** Screens that must be completed before any other admin work is allowed. */
function Gate({ title, message, onSignOut, children }) {
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <Seo title={title} noindex />
      <h1 className="mb-3 !text-2xl">{title}</h1>
      <Notice tone="warning" className="mb-5">{message}</Notice>
      <div className="panel p-5">{children}</div>
      <Button variant="ghost" icon={LogOut} className="mt-4" onClick={onSignOut}>Sign out</Button>
    </main>
  );
}

export default function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, mustEnrollTwoFactor } = useAuth();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const segments = pathname.split('/').filter(Boolean);
  const current = findAdminItem(segments[1]);
  const blocked = user.mustChangePassword || (mustEnrollTwoFactor && !user.twoFactorEnabled);
  const signOut = useCallback(async () => { await dispatch(logout()); navigate('/admin/login', { replace: true }); }, [dispatch, navigate]);

  useEffect(() => {
    if (blocked) return undefined;
    dispatch(fetchNotifications());
    const timer = setInterval(() => { if (!document.hidden) dispatch(fetchNotifications()); }, 60000);
    return () => clearInterval(timer);
  }, [dispatch, blocked, pathname]);

  if (user.mustChangePassword) {
    return <Gate title="Choose a new password" onSignOut={signOut} message="Your account uses a temporary password. Replace it before continuing."><ChangePasswordForm currentLabel="Temporary password" /></Gate>;
  }
  if (blocked) {
    return <Gate title="Set up two-factor authentication" onSignOut={signOut} message="This organization requires staff to use two-factor authentication."><TwoFactorPanel /></Gate>;
  }

  const crumbs = [{ label: 'Admin', to: '/admin/dashboard' }];
  if (current) crumbs.push({ label: current.label, to: segments.length > 2 ? `/admin/${current.path}` : undefined });
  else if (segments[1] === 'account') crumbs.push({ label: 'Account' });
  if (segments.length > 2) crumbs.push({ label: 'Details' });

  return (
    <div className="min-h-dvh lg:pl-64">
      <SkipLink />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 overflow-y-auto border-r border-line bg-white lg:block">
        <div className="border-b border-line px-5 py-3"><Brand to="/admin/dashboard" /></div>
        <Navigation />
      </aside>
      <Modal open={menu} onClose={() => setMenu(false)} title="Admin menu" side="left">
        <div className="-mx-5 -my-4"><Navigation onNavigate={() => setMenu(false)} /></div>
      </Modal>
      <header className="sticky top-0 z-20 flex min-h-16 items-center gap-1.5 border-b border-line bg-white px-3 sm:gap-3 sm:px-6">
        <button type="button" className="grid size-11 shrink-0 place-items-center rounded-brand hover:bg-tint lg:hidden" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><Menu className="size-5" aria-hidden="true" /></button>
        <GlobalSearch />
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Notifications />
          <ProfileMenu onSignOut={signOut} />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {crumbs.length > 1 && <div className="mb-3"><Breadcrumbs items={crumbs} /></div>}
        <Suspense fallback={<Spinner />}><Outlet /></Suspense>
      </main>
    </div>
  );
}
