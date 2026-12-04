import { describe, expect, it } from 'vitest';
import { parseContent } from '@/utils/content';
import { isInternal, safeLink } from '@/utils/safeUrl';
import { applyBrandColors, contrast, readableOn } from '@/utils/colors';
import { fileUrl, imageUrl } from '@/services/files';

describe('editorial text', () => {
  it('reads headings, lists and paragraphs', () => {
    expect(parseContent('## Our work\r\nFirst line\nsecond line\n\n- one\n- two\nAfter the list')).toEqual([
      { type: 'heading', text: 'Our work' },
      { type: 'paragraph', text: 'First line\nsecond line' },
      { type: 'list', items: ['one', 'two'] },
      { type: 'paragraph', text: 'After the list' },
    ]);
  });

  it('returns nothing for empty text', () => {
    expect(parseContent('')).toEqual([]);
    expect(parseContent(undefined)).toEqual([]);
  });
});

describe('links from managed content', () => {
  it('drops anything that could run script or leave the site unexpectedly', () => {
    for (const bad of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', 'vbscript:x', '//attacker.example', 'donate', '']) expect(safeLink(bad), bad).toBe('');
  });

  it('keeps paths, web, mail and phone links', () => {
    for (const good of ['/donate', '#faq', 'https://example.org', 'mailto:a@example.org', 'tel:+910000000000']) expect(safeLink(good)).toBe(good);
  });

  it('routes only application pages inside the app', () => {
    expect(isInternal('/events')).toBe(true);
    expect(isInternal('/api/v1/library/1/file')).toBe(false);
    expect(isInternal('https://example.org')).toBe(false);
  });
});

describe('media addresses', () => {
  it('asks for a smaller copy of images only', () => {
    expect(imageUrl({ url: '/api/v1/media/1/file', resourceType: 'image' }, 640)).toBe('/api/v1/media/1/file?w=640');
    expect(imageUrl({ url: 'https://cdn.example/a.mp4', resourceType: 'video' }, 640)).toBe('https://cdn.example/a.mp4');
    expect(imageUrl(null, 640)).toBe('');
    expect(fileUrl('blob:abc')).toBe('blob:abc');
  });
});

describe('brand colours', () => {
  it('chooses readable text for a background', () => {
    expect(readableOn('#174D3C')).toBe('#ffffff');
    expect(readableOn('#E8B85C')).toBe('#202b26');
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });

  it('applies valid colours and ignores anything else', () => {
    const root = document.createElement('div');
    applyBrandColors({ primary: '#123456', secondary: 'red; display:none', accent: '' }, root);
    expect(root.style.getPropertyValue('--brand-primary')).toBe('#123456');
    expect(root.style.getPropertyValue('--on-primary')).toBe('#ffffff');
    expect(root.style.getPropertyValue('--brand-secondary')).toBe('');
    applyBrandColors({}, root);
    expect(root.style.getPropertyValue('--brand-primary')).toBe('');
  });
});
