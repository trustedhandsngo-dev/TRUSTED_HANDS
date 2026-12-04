import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

describe('Modal', () => {
  it('is labelled by its title and description, and closes from the close button', async () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} title="New event" description="Details of the event">Body</Modal>);
    expect(screen.getByRole('dialog', { name: 'New event' })).toHaveAccessibleDescription('Details of the event');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders nothing while closed and releases the page scroll afterwards', () => {
    const { rerender } = render(<Modal open={false} onClose={() => {}} title="Hidden">Body</Modal>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    rerender(<Modal open onClose={() => {}} title="Shown">Body</Modal>);
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<Modal open={false} onClose={() => {}} title="Shown">Body</Modal>);
    expect(document.body.style.overflow).toBe('');
  });
});

describe('ConfirmDialog', () => {
  const setup = (props) => {
    const onClose = vi.fn();
    const onConfirm = vi.fn().mockResolvedValue();
    render(<ConfirmDialog open onClose={onClose} onConfirm={onConfirm} title="Reject payment?" message="The donor is told why." confirmLabel="Reject" {...props} />);
    return { onClose, onConfirm, user: userEvent.setup() };
  };

  it('needs a long enough reason before it can be confirmed', async () => {
    const { onConfirm, onClose, user } = setup({ reason: { label: 'Reason for rejection', minLength: 5 } });
    const confirm = screen.getByRole('button', { name: 'Reject' });
    await user.type(screen.getByRole('textbox', { name: /Reason for rejection/ }), 'no ');
    expect(confirm).toBeDisabled();
    await user.type(screen.getByRole('textbox'), 'match ');
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith({ reason: 'no match' });
    expect(onClose).toHaveBeenCalled();
  });

  it('needs the acknowledgement to be ticked', async () => {
    const { onConfirm, user } = setup({ acknowledge: 'I checked the bank statement' });
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'I checked the bank statement' }));
    await user.click(screen.getByRole('button', { name: 'Reject' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('stays open and shows the server explanation when the action is refused', async () => {
    const failure = { response: { status: 409, data: { message: 'This donation was already verified' } } };
    const { onClose, user } = setup({ onConfirm: vi.fn().mockRejectedValue(failure) });
    await user.click(screen.getByRole('button', { name: 'Reject' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This donation was already verified');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('runs the action once even when clicked repeatedly', async () => {
    let finish;
    const onConfirm = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
    const { user } = setup({ onConfirm });
    const confirm = screen.getByRole('button', { name: 'Reject' });
    await user.click(confirm);
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Keep as it is' })).toBeDisabled();
    finish();
  });
});
