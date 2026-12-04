import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NewsletterForm } from '@/features/inquiries/NewsletterForm';
import { RegistrationForm } from '@/features/events/RegistrationForm';
import { ApplicationForm } from '@/features/volunteers/ApplicationForm';
import EventDetailPage from '@/pages/public/EventDetailPage';
import { mockApi, ok, refused, renderApp } from '../helpers';

describe('newsletter sign-up', () => {
  it('needs an address and consent', async () => {
    const calls = mockApi(() => ok({}));
    const { user } = renderApp(<NewsletterForm />);
    await user.click(screen.getByRole('button', { name: 'Subscribe' }));
    expect(await screen.findByText('Enter an email address')).toBeInTheDocument();
    expect(screen.getByText('Tick the box to agree to receive emails')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('subscribes and clears the form', async () => {
    const calls = mockApi(() => ({ body: { success: true, message: 'You are subscribed', data: {} } }));
    const { user } = renderApp(<NewsletterForm />);
    await user.type(screen.getByRole('textbox', { name: 'Email address' }), 'reader@example.org');
    await user.click(screen.getByRole('checkbox', { name: 'I agree to receive email updates.' }));
    await user.click(screen.getByRole('button', { name: 'Subscribe' }));
    expect(await screen.findByText('You are subscribed')).toBeInTheDocument();
    expect(calls[0].body).toEqual({ email: 'reader@example.org', consent: true, website: '' });
    expect(screen.getByRole('textbox', { name: 'Email address' })).toHaveValue('');
  });
});

describe('event registration', () => {
  const event = { slug: 'clean-up', registrationOpen: true };

  async function register(user) {
    await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Asha Rao');
    await user.type(screen.getByRole('textbox', { name: 'Email address' }), 'asha@example.org');
    await user.type(screen.getByRole('textbox', { name: 'Phone number' }), '9876543210');
    await user.click(screen.getByRole('checkbox', { name: /used to organise this event/ }));
    await user.click(screen.getByRole('button', { name: 'Register' }));
  }

  it('does not claim an email was sent when it was not', async () => {
    mockApi(() => ok({ emailStatus: 'logged' }));
    const { user } = renderApp(<RegistrationForm event={event} />);
    await register(user);
    expect(await screen.findByText('You are registered')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('could not confirm that an email was delivered');
  });

  it('keeps the confirmation after the last seat has been taken', async () => {
    let seats = 1;
    const calls = mockApi((call) => {
      if (call.method === 'POST') { seats = 0; return ok({ emailStatus: 'sent' }); }
      return ok({
        event: { slug: 'clean-up', title: 'River clean-up', location: 'River bank', startDate: '2030-03-10T02:00:00Z', endDate: '2030-03-10T05:00:00Z', capacity: 1, seatsLeft: seats, registrationOpen: seats > 0, closedReason: 'All places are taken' },
        albums: [], feedback: [],
      });
    });
    const { user } = renderApp(<EventDetailPage />, { path: '/events/clean-up', pattern: '/events/:slug' });
    await screen.findByRole('heading', { level: 1, name: 'River clean-up' });
    await register(user);
    // The page reloads the event, which is now full.
    expect(await screen.findByText('0 seats left of 1')).toBeInTheDocument();
    expect(calls.filter((call) => call.method === 'GET').length).toBeGreaterThan(1);
    expect(screen.getByText('You are registered')).toBeInTheDocument();
    expect(screen.queryByText('All places are taken')).not.toBeInTheDocument();
  });

  it('explains why registration is closed', () => {
    renderApp(<RegistrationForm event={{ ...event, registrationOpen: false, closedReason: 'All places are taken' }} />);
    expect(screen.getByText('All places are taken')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Register' })).not.toBeInTheDocument();
  });

  it('shows the server reason for a refusal and keeps the entries', async () => {
    mockApi(() => refused(409, 'This email address is already registered'));
    const { user } = renderApp(<RegistrationForm event={event} />);
    await register(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('This email address is already registered');
    expect(screen.getByRole('textbox', { name: 'Full name' })).toHaveValue('Asha Rao');
  });
});

describe('volunteer application', () => {
  it('asks for matching passwords, a motivation and acceptance of the guidelines', async () => {
    const calls = mockApi(() => ok({}));
    const { user } = renderApp(<ApplicationForm />);
    await user.type(screen.getByLabelText(/^Password/), 'Long-enough-1');
    await user.type(screen.getByLabelText(/^Repeat the password/), 'Long-enough-2');
    await user.type(screen.getByRole('textbox', { name: 'Why do you want to volunteer?' }), 'Too short');
    await user.click(screen.getByRole('button', { name: 'Send application' }));
    await waitFor(() => expect(screen.getByText('Accept the guidelines and privacy policy to apply')).toBeInTheDocument());
    expect(screen.getByText('Why you want to volunteer must be at least 20 characters')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('does not ask a signed-in person for a new password', () => {
    renderApp(<ApplicationForm user={{ name: 'Asha', email: 'asha@example.org' }} />);
    expect(screen.queryByLabelText(/^Password/)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Email address' })).toHaveAttribute('readonly');
  });
});
