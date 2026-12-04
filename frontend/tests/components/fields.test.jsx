import { act, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CheckboxField, Honeypot, SelectField, TextField } from '@/components/forms/Fields';
import { useFileInput } from '@/components/forms/useFileInput';

describe('form fields', () => {
  it('connects the label, hint and error to the input', () => {
    render(<TextField label="Email address" required hint="Your receipt is sent here." error={{ message: 'Enter an email address' }} />);
    const input = screen.getByRole('textbox', { name: 'Email address' });
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Your receipt is sent here. Enter an email address');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an email address');
  });

  it('is not marked invalid without an error', () => {
    render(<><SelectField label="Purpose" placeholder="Choose" options={['General', { value: 'x', label: 'Special' }]} /><CheckboxField label="I agree" /></>);
    expect(screen.getByRole('combobox', { name: 'Purpose' })).not.toHaveAttribute('aria-invalid');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Choose', 'General', 'Special']);
    expect(screen.getByRole('checkbox', { name: 'I agree' })).not.toHaveAttribute('aria-invalid');
  });

  it('hides the spam trap from people', () => {
    render(<Honeypot />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Leave this field empty')).toHaveAttribute('tabindex', '-1');
  });
});

describe('useFileInput', () => {
  const rules = { types: ['image/png'], maxBytes: 1048576 };

  it('keeps an acceptable file and refuses the others with a reason', () => {
    const { result } = renderHook(() => useFileInput(rules));
    act(() => result.current.select(new File(['x'], 'a.png', { type: 'image/png' })));
    expect(result.current.file.name).toBe('a.png');
    act(() => result.current.select(new File(['x'], 'a.exe', { type: 'application/x-msdownload' })));
    expect(result.current).toMatchObject({ file: null, error: 'That file type is not accepted' });
    const key = result.current.key;
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ file: null, error: '', key: key + 1 });
  });
});
