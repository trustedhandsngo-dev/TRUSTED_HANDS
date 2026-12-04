import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DonationForm } from '@/features/donations/DonationForm';
import { donationSchema } from '@/features/donations/schema';
import { mockApi, ok, refused, renderApp } from '../helpers';

const details = {
  upi: { id: 'sample@upi', name: 'Sample Foundation' },
  bank: { accountHolder: 'Sample Foundation', bankName: 'Sample Bank', accountNumber: '0000000000', ifsc: 'SAMP0000000' },
  minimumAmount: 100, purposes: ['General', 'Education'], suggestedAmounts: [500, 1000], isSample: true,
};
const campaigns = [{ _id: 'c1', title: 'Warm meals' }];
const packages = [{ _id: 'p1', name: 'One meal kit', unitAmount: 150, unitLabel: 'kit', allowQuantity: true, campaign: { _id: 'c1' } }];
const initial = { campaign: '', packageId: '', amount: '', purpose: '', occasion: '' };

const setup = (props = {}) => renderApp(
  <DonationForm details={details} campaigns={campaigns} packages={packages} initial={initial} user={null} {...props} />,
  { path: '/donate' },
);
const proof = () => new File(['proof'], 'payment.png', { type: 'image/png' });
const submitButton = () => screen.getByRole('button', { name: /^Submit / });

async function fill(user) {
  await user.click(screen.getByRole('button', { name: '₹500' }));
  await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Test Donor');
  await user.type(screen.getByRole('textbox', { name: 'Email address' }), 'donor@example.org');
  await user.type(screen.getByRole('textbox', { name: 'Phone number' }), '+91 98765 43210');
  await user.type(screen.getByRole('textbox', { name: 'UPI transaction ID or UTR' }), '412233445566');
  await user.click(screen.getByRole('checkbox', { name: /I have made this payment/ }));
}

describe('donation form', () => {
  it('lists every problem and sends nothing when it is incomplete', async () => {
    const calls = mockApi(() => ok({}));
    const { user } = setup();
    await user.click(submitButton());
    for (const message of ['Enter an amount', 'Your full name must be at least 2 characters', 'Enter an email address', 'Accept the privacy notice to continue', 'Attach a screenshot or PDF of your payment']) {
      expect(await screen.findByText(message)).toBeInTheDocument();
    }
    expect(calls).toHaveLength(0);
  });

  it('enforces the minimum amount', async () => {
    const { user } = setup();
    await user.type(screen.getByRole('textbox', { name: 'Amount (₹)' }), '50');
    await user.click(submitButton());
    expect(await screen.findByText('The minimum donation is ₹100')).toBeInTheDocument();
  });

  it('warns not to pay sample details and never asks for a PIN or OTP', () => {
    setup();
    expect(screen.getByText(/Do not send money to these details/)).toBeInTheDocument();
    expect(screen.getByText(/never ask for your UPI PIN/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /PIN|OTP|card/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Open your UPI app/ })).not.toBeInTheDocument();
  });

  it('shows bank details when bank transfer is chosen', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('radio', { name: 'Bank Transfer' }));
    expect(screen.getByText('SAMP0000000')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Bank transaction reference or UTR' })).toBeInTheDocument();
  });

  it('prices a package by quantity and locks the amount', async () => {
    const { user } = setup({ initial: { ...initial, campaign: 'c1' } });
    await user.click(screen.getByRole('button', { name: /One meal kit/ }));
    await user.click(screen.getByRole('button', { name: 'One more' }));
    const amount = screen.getByRole('textbox', { name: 'Amount (₹)' });
    expect(amount).toHaveValue('300');
    expect(amount).toHaveAttribute('readonly');
  });

  it('submits the details with the proof and moves to the status page', async () => {
    const calls = mockApi(() => ok({ reference: 'DON-2026-00001', status: 'Pending Verification' }));
    const { user, router, store } = setup();
    await fill(user);
    await user.upload(screen.getByLabelText(/^Payment screenshot or proof/), proof());
    await user.click(submitButton());
    await waitFor(() => expect(router.state.location.pathname).toBe('/donate/confirmation'));
    expect(router.state.location.search).toBe('?reference=DON-2026-00001');
    const sent = calls[0].body;
    expect(calls[0]).toMatchObject({ method: 'POST', url: '/donations' });
    expect(sent.get('amount')).toBe('500');
    expect(sent.get('paymentMethod')).toBe('UPI');
    expect(sent.get('screenshot').name).toBe('payment.png');
    expect(sent.has('status')).toBe(false);
    expect(store.getState().donation).toMatchObject({ lastSubmission: expect.objectContaining({ reference: 'DON-2026-00001' }) });
  });

  it('keeps what was typed when the server refuses, and shows why beside the field', async () => {
    mockApi(() => refused(409, 'This transaction reference was already submitted', { errors: [{ field: 'transactionReference', message: 'Already submitted' }] }));
    const { user, router } = setup();
    await fill(user);
    await user.upload(screen.getByLabelText(/^Payment screenshot or proof/), proof());
    await user.click(submitButton());
    expect(await screen.findByText('Your donation was not submitted')).toBeInTheDocument();
    expect(screen.getByText('Already submitted')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Full name' })).toHaveValue('Test Donor');
    expect(router.state.location.pathname).toBe('/donate');
  });

  it('refuses a proof file of the wrong type', async () => {
    setup();
    const input = screen.getByLabelText(/^Payment screenshot or proof/);
    await userEvent.setup({ applyAccept: false }).upload(input, new File(['x'], 'run.exe', { type: 'application/x-msdownload' }));
    expect(screen.getByText('That file type is not accepted')).toBeInTheDocument();
  });

  it('says donations are closed when no payment details are published', () => {
    setup({ details: { ...details, upi: null, bank: null } });
    expect(screen.getByText('Donations are not open yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Submit/ })).not.toBeInTheDocument();
  });
});

describe('donation rules', () => {
  const field = (name, value) => donationSchema(1).shape[name].safeParse(value).success;

  it('checks amounts, references and dates', () => {
    expect(['1', '250.50'].every((v) => field('amount', v))).toBe(true);
    expect(['0', '-5', '1.234', 'abc', '1e9', '2000000000'].some((v) => field('amount', v))).toBe(false);
    expect(field('transactionReference', '12345')).toBe(false);
    expect(field('transactionReference', 'ref<script>')).toBe(false);
    expect(field('transactionDate', '2999-01-01')).toBe(false);
    expect(field('transactionDate', '2001-01-01')).toBe(false);
  });

  it('accepts today in India during the hours when the UTC date is still yesterday', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T19:44:00Z')); // 01:14 on 2 December in India
    try {
      expect(field('transactionDate', '2026-12-02')).toBe(true);
      expect(field('transactionDate', '2026-12-03')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
