import { describe, expect, it } from 'vitest';
import { MB, IMAGE_TYPES, email, fileProblem, linkTarget, pan, password, pastOrToday, phone, slug, text, url } from '@/utils/validation';

const message = (schema, value) => schema.safeParse(value).error?.issues[0]?.message;
const accepts = (schema, ...values) => values.forEach((value) => expect(schema.safeParse(value).success, String(value)).toBe(true));
const refuses = (schema, ...values) => values.forEach((value) => expect(schema.safeParse(value).success, String(value)).toBe(false));

describe('form field rules', () => {
  it('names the missing or short field', () => {
    expect(message(text('your name'), '   ')).toBe('Enter your name');
    expect(message(text('your name', 2), 'a')).toBe('Your name must be at least 2 characters');
    expect(message(text('a title', 1, 5), 'abcdef')).toBe('Use 5 characters or fewer');
  });

  it('checks email addresses', () => {
    expect(message(email, '')).toBe('Enter an email address');
    expect(message(email, 'someone@')).toBe('Enter a valid email address');
    expect(email.parse('  person@example.org ')).toBe('person@example.org');
  });

  it('checks phone numbers', () => {
    accepts(phone, '+91 98765 43210', '(022) 2345-6789'.replace(/^\(/, '0('), '9876543210');
    refuses(phone, '12345', 'call me', '+91-abc-defg');
  });

  it('only lets safe link targets through', () => {
    accepts(linkTarget, '', '/donate', 'https://example.org/a', 'mailto:a@example.org', 'tel:+910000000000', '#faq');
    refuses(linkTarget, 'javascript:alert(1)', '//attacker.example', 'data:text/html,x', 'donate');
    accepts(url, '', 'https://example.org');
    refuses(url, 'example.org', 'ftp://example.org');
  });

  it('checks web addresses, passwords and PAN', () => {
    accepts(slug, '', 'warm-meals-2026');
    refuses(slug, 'Warm Meals', '-a', 'a--b');
    accepts(password, 'Long-enough-1');
    expect(message(password, 'short1A')).toBe('Use at least 10 characters');
    expect(message(password, 'alllowercase1')).toBe('Add an uppercase letter');
    accepts(pan, '', 'ABCDE1234F', 'abcde1234f');
    refuses(pan, 'ABCDE12345', 'AB1234567F');
  });

  it('refuses dates in the future where a past date is required', () => {
    expect(message(pastOrToday('payment date'), '')).toBe('Choose the payment date');
    expect(message(pastOrToday('payment date'), '2999-01-01')).toBe('The payment date cannot be in the future');
    accepts(pastOrToday('payment date'), '2020-01-01');
  });
});

describe('chosen files', () => {
  const rules = { types: IMAGE_TYPES, maxBytes: 5 * MB };
  it('checks the type and the size', () => {
    expect(fileProblem(null, rules)).toBeNull();
    expect(fileProblem({ type: 'image/png', size: MB }, rules)).toBeNull();
    expect(fileProblem({ type: 'image/svg+xml', size: 10 }, rules)).toBe('That file type is not accepted');
    expect(fileProblem({ type: 'image/png', size: 5 * MB + 1 }, rules)).toBe('The file is larger than 5 MB');
  });
});
