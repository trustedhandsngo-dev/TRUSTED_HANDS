import { screen } from '@testing-library/react';
import { matchRoutes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { RoleRoute } from '@/routes/RoleRoute';
import { ADMIN_ITEMS, ADMIN_NAV } from '@/routes/adminNav';
import { routes } from '@/routes/AppRoutes';
import { createStore } from '@/store';
import { passwordChangeRequired, restoreSession, sessionEnded } from '@/store/slices/authSlice';
import { mockApi, ok, refused, renderApp, signedIn, signedOut } from '../helpers';

const staff = (permissions) => signedIn({ name: 'Staff', userType: 'staff', permissions });
const volunteer = signedIn({ name: 'Vol', userType: 'volunteer', permissions: [] });

const guarded = (auth, element, path = '/admin/users') => renderApp(element, {
  path,
  auth,
  routes: [
    { path: '/admin/login', element: <p>Staff sign-in</p> },
    { path: '/volunteer/login', element: <p>Volunteer sign-in</p> },
  ],
});

describe('guards', () => {
  const adminOnly = <ProtectedRoute portal="admin"><RoleRoute userType="staff" permissions={['users.manage']}><p>User list</p></RoleRoute></ProtectedRoute>;

  it('sends a visitor to the right sign-in page and remembers the destination', () => {
    const { router } = guarded(signedOut, adminOnly);
    expect(screen.getByText('Staff sign-in')).toBeInTheDocument();
    expect(router.state.location.state).toEqual({ from: '/admin/users' });
  });

  it('waits while the session is being restored', () => {
    guarded({ status: 'loading', user: null }, adminOnly);
    expect(screen.getByRole('status')).toHaveTextContent('Checking your session');
    expect(screen.queryByText('User list')).not.toBeInTheDocument();
  });

  it('keeps volunteers out of the admin area', () => {
    guarded(volunteer, adminOnly);
    expect(screen.getByText('Staff sign-in')).toBeInTheDocument();
  });

  it('refuses staff who lack the permission', () => {
    guarded(staff(['news.manage']), adminOnly);
    expect(screen.getByRole('heading', { name: 'You do not have access' })).toBeInTheDocument();
    expect(screen.queryByText('User list')).not.toBeInTheDocument();
  });

  it('admits the Super Admin and holders of the permission', () => {
    guarded(staff(['*']), adminOnly);
    expect(screen.getByText('User list')).toBeInTheDocument();
  });
});

describe('route table', () => {
  const resolves = (path) => {
    const matched = matchRoutes(routes, path);
    return Boolean(matched) && matched.at(-1).route.path !== '*';
  };

  it('has a page for every required public address', () => {
    const required = ['/', '/about', '/donate', '/campaigns', '/campaigns/x', '/volunteer', '/volunteer/register', '/volunteer/login', '/volunteer/dashboard', '/events', '/events/x',
      '/news', '/news/x', '/gallery', '/contact', '/library', '/privacy-policy', '/terms', '/donation-policy', '/refund-policy', '/volunteer-guidelines', '/disclaimer', '/faq', '/admin/login'];
    expect(required.filter((path) => !resolves(path))).toEqual([]);
  });

  it('gives every sidebar entry a screen and a permission', () => {
    expect(ADMIN_ITEMS.filter((item) => !resolves(`/admin/${item.path}`)).map((item) => item.path)).toEqual([]);
    expect(ADMIN_ITEMS.every((item) => item.any.length > 0)).toBe(true);
    expect(ADMIN_NAV.length).toBeGreaterThan(1);
  });

  it('can load every admin screen it links to', async () => {
    const screens = await Promise.all(ADMIN_ITEMS.map((item) => item.loader()));
    expect(screens.every((module) => typeof module.default === 'function')).toBe(true);
  }, 60_000);

  it('can load every public and volunteer page', async () => {
    const lazy = [];
    const walk = (list) => list.forEach((route) => { if (route.lazy) lazy.push(route.lazy); if (route.children) walk(route.children); });
    walk(routes);
    const loaded = await Promise.all(lazy.map((load) => load()));
    expect(loaded.length).toBeGreaterThan(ADMIN_ITEMS.length);
    expect(loaded.every((result) => result.element)).toBe(true);
  }, 60_000);
});

describe('session state', () => {
  it('restores a session from the refresh cookie', async () => {
    mockApi(() => ok({ accessToken: 't', user: { name: 'Admin', userType: 'staff' } }));
    const store = createStore();
    await store.dispatch(restoreSession());
    expect(store.getState().auth).toMatchObject({ status: 'authenticated', user: { name: 'Admin' } });
  });

  it('is anonymous when there is no session', async () => {
    mockApi(() => refused(401, 'No session', { code: 'NO_SESSION' }));
    const store = createStore();
    await store.dispatch(restoreSession());
    expect(store.getState().auth).toMatchObject({ status: 'anonymous', user: null });
  });

  it('asks the server only once', async () => {
    const calls = mockApi(() => ok({ accessToken: 't', user: { name: 'A' } }));
    const store = createStore();
    await Promise.all([store.dispatch(restoreSession()), store.dispatch(restoreSession())]);
    await store.dispatch(restoreSession());
    expect(calls).toHaveLength(1);
  });

  it('clears personal data when the session ends and flags a required password change', () => {
    const store = createStore({ auth: signedIn({ name: 'A' }) });
    store.dispatch(passwordChangeRequired());
    expect(store.getState().auth.user.mustChangePassword).toBe(true);
    store.dispatch(sessionEnded());
    expect(store.getState().auth).toEqual({ status: 'anonymous', user: null, mustEnrollTwoFactor: false });
  });
});
