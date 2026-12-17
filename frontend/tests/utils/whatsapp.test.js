import { describe, expect, it } from 'vitest';
import { whatsappLink, whatsappNumber } from '@/utils/whatsapp';

describe('whatsapp link', () => {
  it.each([
    ['+91 98765 43210', '919876543210'],
    ['98765-43210', '919876543210'],
    ['09876543210', '919876543210'],
    ['(+91) 9876543210', '919876543210'],
    ['+1 415 555 0132', '14155550132'],
  ])('cleans %s', (input, expected) => expect(whatsappNumber(input)).toBe(expected));

  it.each(['', undefined, 'call us', '12345', '0381 2345678 9999 99999'])('rejects %j', (input) => expect(whatsappNumber(input)).toBe(''));

  it('opens a chat with the message Hi', () => {
    expect(whatsappLink('98765 43210')).toBe('https://wa.me/919876543210?text=Hi');
    expect(whatsappLink('')).toBe('');
  });
});
