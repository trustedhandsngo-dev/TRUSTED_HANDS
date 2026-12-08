import { Link } from 'react-router';
import { CalendarDays, Clock, Download, FileText, Mail, MapPin, ExternalLink } from 'lucide-react';
import { MediaImage } from '@/components/common/MediaImage';
import { Ledger } from '@/components/common/Ledger';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';
import { Button, ButtonLink } from '@/components/common/Button';
import { date, dateRange, fileSize, initials, plural } from '@/utils/format';
import { safeLink } from '@/utils/safeUrl';
import { socialIcons, socialLabels } from '@/components/common/SocialIcons';

const stretched = 'rounded-sm underline-offset-4 hover:underline';

export function CampaignCard({ campaign, heading: Heading = 'h3' }) {
  const to = `/campaigns/${campaign.slug}`;
  return (
    <article className="flex min-w-0 flex-col">
      <Link to={to} tabIndex={-1} aria-hidden="true"><MediaImage media={campaign.coverImage} alt="" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px" /></Link>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-[0.8125rem] font-semibold text-secondary">
        {campaign.category?.name}
        {!['Published'].includes(campaign.status) && <StatusBadge status={campaign.status} />}
        <SampleBadge show={campaign.isSample} />
      </p>
      <Heading className="mt-1 text-xl"><Link to={to} className={stretched}>{campaign.title}</Link></Heading>
      <p className="mt-1.5 mb-4 line-clamp-3 text-sm text-muted">{campaign.shortDescription}</p>
      <div className="mt-auto">
        <Ledger raised={campaign.raisedAmount} target={campaign.targetAmount} progress={campaign.progress} donors={campaign.donorCount} />
        <div className="mt-4 flex flex-wrap gap-2">
          {campaign.acceptingDonations && <ButtonLink to={`/donate?campaign=${campaign.slug}`} size="sm" aria-label={`Donate to ${campaign.title}`}>Donate</ButtonLink>}
          <ButtonLink to={to} variant="secondary" size="sm" aria-label={`Read about ${campaign.title}`}>Read more</ButtonLink>
        </div>
      </div>
    </article>
  );
}

function DateBlock({ value }) {
  const d = new Date(value);
  return (
    <time dateTime={d.toISOString()} className="grid h-18 w-16 shrink-0 content-center rounded-brand bg-primary text-center text-on-primary">
      <span className="font-display text-2xl leading-none font-bold">{d.toLocaleDateString('en-IN', { day: '2-digit', timeZone: 'Asia/Kolkata' })}</span>
      <span className="mt-1 text-xs">{d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'Asia/Kolkata' })}</span>
    </time>
  );
}

export function EventCard({ event, heading: Heading = 'h3' }) {
  const to = `/events/${event.slug}`;
  return (
    <article className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start">
      <DateBlock value={event.startDate} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] font-semibold text-secondary">
          {event.category}
          {event.status !== 'Scheduled' && <StatusBadge status={event.status} />}
          <SampleBadge show={event.isSample} />
        </p>
        <Heading className="mt-0.5 text-xl"><Link to={to} className={stretched}>{event.title}</Link></Heading>
        <p className="mt-1 max-w-[65ch] text-sm text-muted">{event.shortDescription}</p>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <li className="flex items-center gap-1.5"><Clock className="size-4 text-muted" aria-hidden="true" />{dateRange(event.startDate, event.endDate)}</li>
          {event.location && <li className="flex items-center gap-1.5"><MapPin className="size-4 text-muted" aria-hidden="true" />{event.location}</li>}
          {event.registrationOpen && event.seatsLeft !== null && event.seatsLeft !== undefined && <li className="flex items-center gap-1.5"><CalendarDays className="size-4 text-muted" aria-hidden="true" />{plural(event.seatsLeft, 'seat')} left</li>}
        </ul>
      </div>
      <div className="flex shrink-0 gap-2 sm:flex-col">
        {event.registrationOpen && <ButtonLink to={`${to}#register`} size="sm" aria-label={`Register for ${event.title}`}>Register</ButtonLink>}
        <ButtonLink to={to} variant="secondary" size="sm" aria-label={`Details of ${event.title}`}>Details</ButtonLink>
      </div>
    </article>
  );
}

export function NewsCard({ article, heading: Heading = 'h3', layout = 'stack' }) {
  const to = `/news/${article.slug}`;
  const row = layout === 'row';
  return (
    <article className={row ? 'grid gap-4 py-5 sm:grid-cols-[11rem_1fr]' : 'flex min-w-0 flex-col'}>
      <Link to={to} tabIndex={-1} aria-hidden="true"><MediaImage media={article.featuredImage} alt="" sizes={row ? '176px' : '(max-width: 640px) 100vw, 380px'} /></Link>
      <div className={row ? 'min-w-0' : 'mt-3'}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-muted">
          <span className="font-semibold text-secondary">{article.category}</span>
          <time dateTime={article.publishedAt}>{date(article.publishedAt)}</time>
          <SampleBadge show={article.isSample} />
        </p>
        <Heading className="mt-1 text-lg"><Link to={to} className={stretched}>{article.title}</Link></Heading>
        <p className="mt-1.5 line-clamp-3 text-sm text-muted">{article.excerpt}</p>
      </div>
    </article>
  );
}

export function TeamCard({ member, heading: Heading = 'h3' }) {
  const links = member.socialLinks ?? {};
  const networks = Object.keys(socialLabels).filter((key) => safeLink(links[key]));
  const iconLink = 'grid size-9 place-items-center rounded-brand text-primary hover:bg-tint';
  return (
    <article className="flex h-full min-w-0 gap-4 rounded-2xl bg-white p-4 text-ink ring-1 ring-line sm:gap-5 sm:p-5">
      <div className="w-28 shrink-0 sm:w-36">
        {member.photograph
          ? <MediaImage media={member.photograph} alt={member.name} ratio="aspect-[4/5]" sizes="(max-width: 640px) 112px, 144px" />
          : <span className="grid aspect-[4/5] place-items-center rounded-brand bg-tint font-display text-4xl text-primary" aria-hidden="true">{initials(member.name)}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <Heading className="text-base">{member.name}</Heading>
        <p className="text-sm font-semibold text-secondary">{member.designation}</p>
        {member.department && <p className="text-[0.8125rem] text-muted">{member.department}</p>}
        {member.biography && <p className="mt-2 whitespace-pre-line text-sm text-muted">{member.biography}</p>}
        {(networks.length > 0 || links.email) && (
          <p className="mt-2 -ml-2 flex flex-wrap gap-1">
            {networks.map((key) => {
              const Icon = socialIcons[key];
              return (
                <a key={key} className={iconLink} href={links[key]} target="_blank" rel="noopener noreferrer" aria-label={`${member.name} on ${socialLabels[key]}`}>
                  <Icon className="size-5" />
                </a>
              );
            })}
            {links.email && <a className={iconLink} href={`mailto:${links.email}`} aria-label={`Email ${member.name}`}><Mail className="size-5" aria-hidden="true" /></a>}
          </p>
        )}
      </div>
    </article>
  );
}

export function DocumentRow({ document: item, onPreview, onDownload, busy }) {
  return (
    <article className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center">
      <FileText className="size-8 shrink-0 text-secondary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <h3 className="text-base">{item.title}</h3>
        {item.description && <p className="mt-0.5 text-sm text-muted">{item.description}</p>}
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem] text-muted">
          <span className="font-semibold text-secondary">{item.category}</span>
          <span>{date(item.publicationDate)}</span>
          <span>{item.fileType?.split('/').pop()?.toUpperCase().slice(0, 5)}, {fileSize(item.fileSize)}</span>
          <SampleBadge show={item.isSample} />
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        {item.previewable && onPreview && <Button variant="secondary" size="sm" onClick={() => onPreview(item)} aria-label={`Preview ${item.title}`}>Preview</Button>}
        {item.downloadEnabled
          ? <Button size="sm" icon={Download} loading={busy} onClick={() => onDownload(item)} aria-label={`Download ${item.title}`}>Download</Button>
          : <span className="self-center text-[0.8125rem] text-muted">View only</span>}
      </div>
    </article>
  );
}
