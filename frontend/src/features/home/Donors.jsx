import { SectionHeading } from '@/components/layout/Page';
import { ButtonLink } from '@/components/common/Button';
import { imageUrl } from '@/services/files';
import { initials, money, plural } from '@/utils/format';
import { cx } from '@/utils/cx';

const backgrounds = { paper: 'bg-paper', white: 'bg-white', tint: 'bg-tint', dark: 'on-dark bg-primary text-on-primary' };

function Avatar({ donor }) {
  if (donor.photo?.url) {
    return <img src={imageUrl(donor.photo, 320)} alt="" loading="lazy" decoding="async" className="size-20 rounded-full object-cover ring-2 ring-tint" />;
  }
  return (
    <span aria-hidden="true" className="grid size-20 place-items-center rounded-full bg-tint font-display text-2xl font-bold text-primary">
      {initials(donor.name) || '♥'}
    </span>
  );
}

/** Verified supporters who did not ask for privacy. Heading, order, count and buttons are set in the admin Homepage page. */
export function Donors({ section }) {
  const donors = section.data ?? [];
  const dark = section.background === 'dark';
  const id = `section-${section._id}`;
  return (
    <section aria-labelledby={section.title ? id : undefined} className={cx('section', backgrounds[section.background] ?? backgrounds.paper)}>
      <div className="container-page">
        {section.title && <SectionHeading id={id} title={section.title} eyebrow={section.eyebrow} description={section.description} />}
        {donors.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {donors.map((donor, i) => (
              <li key={`${donor.name}-${i}`} className="flex flex-col items-center rounded-2xl bg-white p-5 text-center text-ink shadow-lift ring-1 ring-black/5">
                <Avatar donor={donor} />
                <p className="mt-3 w-full break-words font-semibold">{donor.name}</p>
                <p className="font-display text-xl font-bold text-primary">{money(donor.amount)}</p>
                {donor.gifts > 1 && <p className="text-xs text-muted">{plural(donor.gifts, 'gift')}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted in-[.on-dark]:text-white/80">Our supporters will be thanked here once their donations are verified.</p>
        )}
        {section.buttons?.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-3">
            {section.buttons.map((b) => <ButtonLink key={`${b.url}-${b.label}`} to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>)}
          </div>
        )}
      </div>
    </section>
  );
}
