import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoginForm } from '@/features/auth/LoginForm';
import { getAccessToken } from '@/services/api';
import { mockApi, ok, refused, renderApp } from '../helpers';

const user_ = { name: 'Admin', userType: 'staff', permissions: ['*'] };

async function signInWith(user, email = 'admin@example.org', password = 'Passw0rd-long') {
  await user.type(screen.getByRole('textbox', { name: 'Email address' }), email);
  await user.type(screen.getByLabelText(/^Password/), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('sign-in form', () => {
  it('asks for both fields', async () => {
    const calls = mockApi(() => ok({}));
    const { user } = renderApp(<LoginForm portal="admin" />);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter an email address')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('signs in, holding the access token in memory only', async () => {
    const calls = mockApi(() => ok({ accessToken: 'access-1', user: user_ }));
    const { user, store } = renderApp(<LoginForm portal="admin" />);
    await signInWith(user);
    await waitFor(() => expect(store.getState().auth.status).toBe('authenticated'));
    expect(calls[0].body).toEqual({ email: 'admin@example.org', password: 'Passw0rd-long', portal: 'admin' });
    expect(getAccessToken()).toBe('access-1');
    expect(JSON.stringify([{ ...window.localStorage }, { ...window.sessionStorage }])).not.toContain('access-1');
    expect(JSON.stringify(store.getState())).not.toContain('access-1');
  });

  it('shows why sign-in failed', async () => {
    mockApi(() => refused(401, 'Email or password is incorrect', { code: 'BAD_CREDENTIALS' }));
    const { user, store } = renderApp(<LoginForm portal="volunteer" />);
    await signInWith(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
    expect(store.getState().auth.status).toBe('anonymous');
  });

  it('asks for the second factor before signing in', async () => {
    const calls = mockApi((call) => (call.url === '/auth/login' ? ok({ twoFactorRequired: true, challenge: 'challenge-1' }) : ok({ accessToken: 'access-2', user: user_ })));
    const { user, store } = renderApp(<LoginForm portal="admin" />);
    await signInWith(user);
    const code = await screen.findByRole('textbox', { name: 'Authentication code' });
    expect(store.getState().auth.status).toBe('anonymous');
    await user.type(code, '123456');
    await user.click(screen.getByRole('button', { name: 'Verify code' }));
    await waitFor(() => expect(store.getState().auth.status).toBe('authenticated'));
    expect(calls[1]).toMatchObject({ url: '/auth/2fa/verify', body: { challenge: 'challenge-1', code: '123456' } });
  });

  it('starts again when the second step has expired', async () => {
    mockApi((call) => (call.url === '/auth/login' ? ok({ twoFactorRequired: true, challenge: 'c' }) : refused(401, 'That sign-in step expired', { code: 'CHALLENGE_EXPIRED' })));
    const { user } = renderApp(<LoginForm portal="admin" />);
    await signInWith(user);
    await user.type(await screen.findByRole('textbox', { name: 'Authentication code' }), '123456');
    await user.click(screen.getByRole('button', { name: 'Verify code' }));
    expect(await screen.findByRole('textbox', { name: 'Email address' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('That sign-in step expired');
  });
});
