import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Clock, MapPin, Star, Users } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Seo, breadcrumbLd } from '@/components/common/Seo';
import { MediaImage } from '@/components/common/MediaImage';
import { ContentBody } from '@/components/common/ContentBody';
import { ShareButtons } from '@/components/common/ShareButtons';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';
import { ButtonLink } from '@/components/common/Button';
import { GalleryGrid } from '@/components/cards/GalleryGrid';
import { RegistrationForm } from '@/features/events/RegistrationForm';
import { NotFound } from './NotFoundPage';
import { absoluteUrl } from '@/hooks/useMeta';
import { imageUrl } from '@/services/files';
import { dateRange, dateTime, plural } from '@/utils/format';

const Block = ({ title, children }) => <section className="mt-12"><h2 className="mb-4 text-2xl">{title}</h2>{children}</section>;
const isEmbed = (value) => /^https:\/\/(www\.)?google\.com\/maps\/embed|^https:\/\/maps\.google\.com\/maps\?.*output=embed/.test(value ?? '');

export default function EventDetailPage() {
  const { slug } = useParams();
  const { pathname, hash } = useLocation();
  const { user } = useAuth();
  const { data, error, reload } = useApi(`/events/${encodeURIComponent(slug)}`);
  const wantsForm = pathname.endsWith('/register') || hash === '#register';
  const loaded = Boolean(data);

  useEffect(() => {
    if (loaded && wantsForm) document.getElementById('register')?.scrollIntoView({ block: 'start' });
  }, [loaded, wantsForm]);

  if (error?.status === 404) return <NotFound title="Event not found" message="It may have been removed or renamed." action={{ to: '/events', label: 'See all events' }} />;
  if (error) return <div className="container-page py-12"><ErrorDisplay error={error} onRetry={reload} /></div>;
  if (!data) return <div className="container-page py-12"><LoadingSkeleton count={8} /></div>;

  const { event, albums, feedback } = data;
  const path = `/events/${event.slug}`;
  const crumbs = [{ label: 'Home', to: '/' }, { label: 'Events', to: '/events' }, { label: event.title }];
  const address = [event.location, event.address].filter(Boolean).join(', ');
  const ended = new Date(event.endDate) < new Date();
  const jsonLd = [breadcrumbLd(crumbs), {
    '@context': 'https://schema.org', '@type': 'Event', name: event.title, description: event.shortDescription || undefined,
    startDate: event.startDate, endDate: event.endDate, url: absoluteUrl(path),
    eventStatus: `https://schema.org/${event.status === 'Cancelled' ? 'EventCancelled' : 'EventScheduled'}`,
    location: { '@type': 'Place', name: event.location, address: event.address || event.location },
    image: event.coverImage ? [absoluteUrl(imageUrl(event.coverImage, 1600))] : undefined,
  }];

  return (
    <div className="container-page py-8">
      <Seo title={event.seoTitle || event.title} description={event.seoDescription || event.shortDescription} image={event.coverImage} path={path} jsonLd={jsonLd} />
      <Breadcrumbs items={crumbs} className="mb-5" />
      <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-secondary">{event.category}<StatusBadge status={event.status} /><SampleBadge show={event.isSample} /></p>
      <h1 className="max-w-4xl">{event.title}</h1>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        <li className="flex items-center gap-2"><Clock className="size-5 text-secondary" aria-hidden="true" />{dateRange(event.startDate, event.endDate)}</li>
        <li className="flex items-center gap-2"><MapPin className="size-5 text-secondary" aria-hidden="true" />{event.location}</li>
        {event.capacity > 0 && !ended && <li className="flex items-center gap-2"><Users className="size-5 text-secondary" aria-hidden="true" />{plural(event.seatsLeft, 'seat')} left of {event.capacity}</li>}
      </ul>
      {event.status === 'Cancelled' && <Notice tone="danger" className="mt-5" title="This event is cancelled">{event.cancellationReason}</Notice>}

      <div className="mt-7 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <MediaImage media={event.coverImage} priority sizes="(max-width: 1024px) 100vw, 760px" />
          <ContentBody text={event.description || event.shortDescription} className="mt-8" />
          {event.campaign && <p className="mt-6">Part of the campaign <Link className="link" to={`/campaigns/${event.campaign.slug}`}>{event.campaign.title}</Link>.</p>}
          {event.speakers?.length > 0 && (
            <Block title="Speakers and facilitators">
              <ul className="grid gap-6 sm:grid-cols-2">
                {event.speakers.map((s) => (
                  <li key={s.name} className="flex gap-4">
                    {s.photo && <MediaImage media={s.photo} alt={s.name} ratio="aspect-square" className="w-20 shrink-0 self-start" sizes="80px" />}
                    <div><h3 className="text-base">{s.name}</h3><p className="text-sm font-semibold text-secondary">{s.title}</p><p className="mt-1 text-sm text-muted">{s.bio}</p></div>
                  </li>
                ))}
              </ul>
            </Block>
          )}
          <Block title="Venue">
            <p>{address}</p>
            {isEmbed(event.mapLocation) && <iframe src={event.mapLocation} title={`Map of ${event.location}`} className="mt-3 aspect-video w-full rounded-brand border border-line" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
            <ButtonLink variant="secondary" size="sm" className="mt-3" to={event.mapLocation && !isEmbed(event.mapLocation) ? event.mapLocation : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}>Open in maps</ButtonLink>
          </Block>
          {event.gallery?.length > 0 && <Block title="Photos and videos"><GalleryGrid items={event.gallery.filter(Boolean)} className="!grid-cols-2 md:!grid-cols-3" /></Block>}
          {albums?.length > 0 && <Block title="Albums"><ul className="flex flex-wrap gap-2">{albums.map((a) => <li key={a._id}><ButtonLink variant="secondary" size="sm" to={`/gallery/${a.slug}`}>{a.title}</ButtonLink></li>)}</ul></Block>}
          {feedback?.length > 0 && (
            <Block title="What participants said">
              <ul className="rule-list border-y border-line">
                {feedback.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="py-4">
                    <p className="flex items-center gap-1" role="img" aria-label={`${f.rating} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= f.rating ? 'fill-accent text-accent' : 'text-line'}`} aria-hidden="true" />)}</p>
                    {f.comment && <p className="mt-1">{f.comment}</p>}
                    <p className="text-sm text-muted">{f.name}</p>
                  </li>
                ))}
              </ul>
            </Block>
          )}
        </div>
        <aside aria-label="Registration" className="space-y-6">
          <div id="register" className="panel scroll-mt-24 p-5">
            <h2 className="mb-1 text-xl">Registration</h2>
            {event.registrationDeadline && event.registrationOpen && <p className="mb-4 text-sm text-muted">Closes {dateTime(event.registrationDeadline)}</p>}
            <RegistrationForm key={event.slug} event={event} user={user?.userType === 'volunteer' ? user : null} onRegistered={reload} />
          </div>
          <ShareButtons title={event.title} path={path} label="Share this event" />
        </aside>
      </div>
    </div>
  );
}
