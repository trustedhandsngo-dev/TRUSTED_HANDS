import { BadgeCheck } from 'lucide-react';
import { useSelector } from 'react-redux';
import { SectionHeading } from '@/components/layout/Page';
import { cx } from '@/utils/cx';

const backgrounds = { paper: 'bg-paper', white: 'bg-white', tint: 'bg-tint', dark: 'on-dark bg-primary text-on-primary' };

function Chip({ item, dark }) {
  return (
    <li className={cx('flex shrink-0 items-center gap-3 rounded-full px-5 py-3 shadow-lift ring-1', dark ? 'bg-white/10 ring-white/20' : 'bg-white text-ink ring-black/5')}>
      <BadgeCheck className={cx('size-6 shrink-0', dark ? 'text-accent' : 'text-primary')} aria-hidden="true" />
      <span className="leading-tight">
        <span className="block whitespace-nowrap font-semibold">{item.label}</span>
        {item.number && <span className={cx('block whitespace-nowrap text-xs', dark ? 'text-white/75' : 'text-muted')}>{item.number}</span>}
      </span>
    </li>
  );
}

/**
 * A slow, endless strip of the registrations and certificates marked "Show on the website" on the Organization page.
 * The strip is drawn twice and slid by half its width, so the loop never shows a gap. It pauses on hover and focus,
 * and visitors who prefer less motion get a strip they scroll by hand instead.
 */
export function Registrations({ section }) {
  const registrations = useSelector((s) => s.organization.data?.registrations) ?? [];
  const dark = section.background === 'dark';
  const id = `section-${section._id}`;
  if (!registrations.length) return null;
  // Enough copies that one half of the strip is wider than a large screen.
  const strip = Array.from({ length: Math.ceil(12 / registrations.length) }, () => registrations).flat();
  const seconds = Math.max(24, strip.length * 4);

  return (
    <section aria-labelledby={section.title ? id : undefined} className={cx('section overflow-hidden', backgrounds[section.background] ?? backgrounds.paper)}>
      <div className="container-page">
        {section.title && <SectionHeading id={id} title={section.title} eyebrow={section.eyebrow} description={section.description} />}
      </div>
      <div className="marquee mt-2 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]" tabIndex={0} aria-label="Our registrations and certificates">
        <div className="marquee-track py-3" style={{ '--marquee-seconds': `${seconds}s` }}>
          <ul className="flex shrink-0 gap-4 pr-4">{strip.map((item, i) => <Chip key={`${item.label}-${i}`} item={item} dark={dark} />)}</ul>
          <ul className="flex shrink-0 gap-4 pr-4" aria-hidden="true">{strip.map((item, i) => <Chip key={`${item.label}-${i}`} item={item} dark={dark} />)}</ul>
        </div>
      </div>
    </section>
  );
}
