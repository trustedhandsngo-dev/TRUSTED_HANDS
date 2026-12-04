import { describe, expect, it } from 'vitest';
import { auditPhrase, count, date, dateRange, dateTime, fileSize, fromDateTimeInput, initials, money, plural, titleCase, toDateInput, toDateTimeInput } from '@/utils/format';

describe('money and counts', () => {
  it('uses the Indian digit grouping', () => {
    expect(money(1234567)).toBe('₹12,34,567');
    expect(money(99.5)).toBe('₹99.5');
    expect(count(1000000)).toBe('10,00,000');
  });

  it('treats a missing amount as zero', () => {
    expect(money(undefined)).toBe('₹0');
    expect(count('not a number')).toBe('0');
  });
});

describe('dates are shown in India time', () => {
  it('moves a late evening UTC moment to the next Indian day', () => {
    expect(date('2026-03-04T20:00:00Z')).toBe('5 Mar 2026');
    expect(dateTime('2026-03-04T20:00:00Z')).toMatch(/^5 Mar 2026, 1:30/);
  });

  it('shows a placeholder instead of "Invalid Date"', () => {
    expect(date('')).toBe('—');
    expect(date('nonsense', 'Not set')).toBe('Not set');
    expect(dateRange(null, null)).toBe('');
  });

  it('shortens a range within one day', () => {
    expect(dateRange('2030-03-10T02:00:00Z', '2030-03-10T05:00:00Z')).toMatch(/^10 Mar 2030, 7:30.* to 10:30/);
    expect(dateRange('2030-03-10T02:00:00Z', '2030-03-12T05:00:00Z')).toBe('10 Mar 2030 to 12 Mar 2030');
  });

  it('returns an edited date and time to exactly the same moment', () => {
    const moment = '2030-03-10T02:00:00.000Z';
    expect(toDateTimeInput(moment)).toBe('2030-03-10T07:30');
    expect(fromDateTimeInput(toDateTimeInput(moment))).toBe(moment);
    expect(toDateInput('2030-03-10T00:00:00Z')).toBe('2030-03-10');
    expect(toDateInput(null)).toBe('');
  });
});

describe('text helpers', () => {
  it('formats sizes, plurals, initials and titles', () => {
    expect([fileSize(512), fileSize(2048), fileSize(5 * 1048576)]).toEqual(['512 B', '2 KB', '5.0 MB']);
    expect([plural(1, 'seat'), plural(0, 'seat'), plural(2, 'entry', 'entries')]).toEqual(['1 seat', '0 seats', '2 entries']);
    expect(initials('asha devi rao')).toBe('AD');
    expect(titleCase('super-admin')).toBe('Super Admin');
  });

  it('writes readable audit lines', () => {
    expect(auditPhrase({ action: 'login', resource: 'auth' })).toBe('Signed in');
    expect(auditPhrase({ action: 'verify', resource: 'donation' })).toBe('Verify: donation');
  });
});
