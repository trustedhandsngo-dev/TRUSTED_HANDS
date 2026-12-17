import { Star, PenLine, ExternalLink } from 'lucide-react';
import { SectionHeading } from '@/components/layout/Page';
import { ButtonLink } from '@/components/common/Button';
import { Slider } from './Slider';
import { cx } from '@/utils/cx';

const backgrounds = { paper: 'bg-paper', white: 'bg-white', tint: 'bg-tint', dark: 'on-dark bg-primary text-on-primary' };

function Stars({ value, className }) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  return (
    <span className={cx('flex gap-0.5', className)} role="img" aria-label={`${filled} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden="true" className={cx('size-4', n <= filled ? 'fill-amber-400 text-amber-400' : 'text-ink/20')} />)}
    </span>
  );
}

/**
 * Reviews people have left about the organisation. The heading, text, rating summary, review cards and both
 * links are set in the admin Homepage page; reviews are copied in by hand, so nothing here calls Google.
 */
export function Reviews({ section }) {
  const reviews = section.items?.filter((r) => r.description) ?? [];
  const dark = section.background === 'dark';
  const id = `section-${section._id}`;
  const readUrl = section.reviewsUrl;
  const writeUrl = section.reviewWriteUrl || readUrl;
  const rating = Number(section.rating) || 0;
  if (!reviews.length && !rating && !readUrl && !writeUrl) return null;

  return (
    <section aria-labelledby={section.title ? id : undefined} className={cx('section', backgrounds[section.background] ?? backgrounds.paper)}>
      <div className="container-page">
        {section.title && <SectionHeading id={id} title={section.title} eyebrow={section.eyebrow} description={section.description} />}
        {rating > 0 && (
          <p className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display text-4xl font-bold">{rating.toFixed(1)}</span>
            <Stars value={rating} />
            <span className="text-sm text-muted in-[.on-dark]:text-white/80">
              out of 5{section.reviewCount > 0 ? ` · ${section.reviewCount.toLocaleString('en-IN')} Google reviews` : ''}
            </span>
          </p>
        )}
        {reviews.length > 0 && (
          <Slider label="reviews">
            {reviews.map((review, i) => (
              <figure key={`${review.title}-${i}`} className="flex h-full flex-col rounded-2xl bg-white p-6 text-ink shadow-lift ring-1 ring-black/5">
                <Stars value={review.value} />
                <blockquote className="mt-3 line-clamp-8 flex-1 text-base leading-relaxed">“{review.description}”</blockquote>
                <figcaption className="mt-4 text-sm font-semibold">{review.title}</figcaption>
              </figure>
            ))}
          </Slider>
        )}
        {(readUrl || writeUrl || section.buttons?.length > 0) && (
          <div className="mt-8 flex flex-wrap gap-3">
            {readUrl && <ButtonLink to={readUrl} variant={dark ? 'accent' : 'primary'} icon={ExternalLink}>Read all reviews</ButtonLink>}
            {writeUrl && <ButtonLink to={writeUrl} variant="secondary" icon={PenLine}>Share your review</ButtonLink>}
            {section.buttons?.map((b) => <ButtonLink key={`${b.url}-${b.label}`} to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>)}
          </div>
        )}
      </div>
    </section>
  );
}
