import { useParams } from 'react-router';
import { useApi } from '@/hooks/useApi';
import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Seo, breadcrumbLd } from '@/components/common/Seo';
import { MediaImage } from '@/components/common/MediaImage';
import { ContentBody } from '@/components/common/ContentBody';
import { Ledger } from '@/components/common/Ledger';
import { ShareButtons } from '@/components/common/ShareButtons';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';
import { ButtonLink } from '@/components/common/Button';
import { GalleryGrid } from '@/components/cards/GalleryGrid';
import { CampaignCard, NewsCard } from '@/components/cards/Cards';
import { NotFound } from './NotFoundPage';
import { count, date, money, plural } from '@/utils/format';

const Block = ({ title, children, id }) => <section id={id} className="mt-12"><h2 className="mb-4 text-2xl">{title}</h2>{children}</section>;

export default function CampaignDetailPage() {
  const { slug } = useParams();
  const { data, error, reload } = useApi(`/campaigns/${encodeURIComponent(slug)}`);

  if (error?.status === 404) return <NotFound title="Campaign not found" message="It may have ended or been renamed." action={{ to: '/campaigns', label: 'See all campaigns' }} />;
  if (error) return <div className="container-page py-12"><ErrorDisplay error={error} onRetry={reload} /></div>;
  if (!data) return <div className="container-page py-12"><LoadingSkeleton count={8} /></div>;

  const { campaign, related, news, packages } = data;
  const path = `/campaigns/${campaign.slug}`;
  const donate = `/donate?campaign=${campaign.slug}`;
  const crumbs = [{ label: 'Home', to: '/' }, { label: 'Campaigns', to: '/campaigns' }, { label: campaign.title }];
  const media = [...(campaign.galleryImages ?? []), ...(campaign.videos ?? [])].filter(Boolean);
  const updates = [...(campaign.updates ?? [])].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="container-page py-8">
      <Seo title={campaign.seoTitle || campaign.title} description={campaign.seoDescription || campaign.shortDescription} image={campaign.coverImage} path={path} jsonLd={breadcrumbLd(crumbs)} />
      <Breadcrumbs items={crumbs} className="mb-5" />
      <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-secondary">
        {campaign.category?.name}
        {campaign.status !== 'Published' && <StatusBadge status={campaign.status} />}
        <SampleBadge show={campaign.isSample} />
      </p>
      <h1 className="max-w-4xl">{campaign.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{campaign.shortDescription}</p>

      <div className="mt-7 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <MediaImage media={campaign.coverImage} priority sizes="(max-width: 1024px) 100vw, 760px" className="lg:col-start-1" />

        <aside aria-label="Funding" className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="space-y-5 lg:sticky lg:top-22">
            <div className="panel p-5">
              <Ledger raised={campaign.raisedAmount} target={campaign.targetAmount} progress={campaign.progress} donors={campaign.donorCount} />
              <dl className="mt-4 rule-list border-t border-line text-sm">
                {[
                  ['Verified donations', count(campaign.donationCount)],
                  ['Started', date(campaign.startDate)],
                  ['Ends', date(campaign.endDate, 'No end date')],
                  campaign.beneficiaries > 0 && ['People to be supported', count(campaign.beneficiaries)],
                  campaign.volunteerCount > 0 && ['Volunteers assigned', count(campaign.volunteerCount)],
                ].filter(Boolean).map(([term, value]) => <div key={term} className="flex justify-between gap-3 py-2.5"><dt className="text-muted">{term}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
              </dl>
              {campaign.acceptingDonations
                ? <ButtonLink to={donate} className="mt-3 w-full">Donate to this campaign</ButtonLink>
                : <Notice tone="info" className="mt-3">This campaign is not accepting donations at the moment.</Notice>}
              <p className="hint">Totals change only after a payment has been checked against our records.</p>
            </div>
            <ShareButtons title={campaign.title} path={path} label="Share this campaign" />
          </div>
        </aside>

        <div className="min-w-0 lg:col-start-1">
          <ContentBody text={campaign.fullDescription} />
          {campaign.problemStatement && <Block title="The need"><p className="prose-content whitespace-pre-line">{campaign.problemStatement}</p></Block>}
          {campaign.objectives?.length > 0 && (
            <Block title="Objectives">
              <ul className="prose-content"><li className="hidden" />{campaign.objectives.map((o) => <li key={o} className="ml-5 list-disc marker:text-secondary">{o}</li>)}</ul>
            </Block>
          )}
          {(campaign.impactInformation?.length > 0 || packages?.length > 0) && (
            <Block title="What a contribution supports">
              <ul className="rule-list border-y border-line">
                {packages?.map((p) => (
                  <li key={p._id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-4">
                    <strong className="w-28 shrink-0 font-display text-xl text-primary">{money(p.unitAmount)}</strong>
                    <span className="min-w-0 flex-1 basis-48"><span className="block font-semibold">{p.name}{p.allowQuantity && p.unitLabel ? `, per ${p.unitLabel}` : ''}</span><span className="block text-sm text-muted">{p.description}</span></span>
                    {campaign.acceptingDonations && <ButtonLink size="sm" variant="secondary" to={`${donate}&package=${p._id}`} aria-label={`Choose ${p.name}`}>Choose</ButtonLink>}
                  </li>
                ))}
                {campaign.impactInformation?.map((i) => (
                  <li key={`${i.amount}-${i.description}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-4">
                    <strong className="w-28 shrink-0 font-display text-xl text-primary">{money(i.amount)}</strong>
                    <span className="min-w-0 flex-1 basis-48">{i.description}</span>
                    {campaign.acceptingDonations && <ButtonLink size="sm" variant="secondary" to={`${donate}&amount=${i.amount}`} aria-label={`Donate ${money(i.amount)}`}>Donate</ButtonLink>}
                  </li>
                ))}
              </ul>
            </Block>
          )}
          {media.length > 0 && <Block title="Photos and videos"><GalleryGrid items={media} className="!grid-cols-2 md:!grid-cols-3" /></Block>}
          {updates.length > 0 && (
            <Block title="Updates">
              <ol className="space-y-8 border-l-3 border-secondary/30 pl-5">
                {updates.map((u) => (
                  <li key={`${u.title}-${u.date}`} className="relative">
                    <span className="absolute top-1.5 -left-[1.8rem] size-3 rounded-full bg-accent" aria-hidden="true" />
                    <time className="text-[0.8125rem] text-muted" dateTime={u.date}>{date(u.date)}</time>
                    <h3>{u.title}</h3>
                    <p className="mt-1 max-w-[68ch] whitespace-pre-line">{u.body}</p>
                    {u.image && <MediaImage media={u.image} className="mt-3 max-w-md" />}
                  </li>
                ))}
              </ol>
            </Block>
          )}
          {campaign.donationCount > 0 && <p className="mt-8 text-sm text-muted">{plural(campaign.donorCount, 'donor')} so far. Thank you.</p>}
        </div>
      </div>

      {news?.length > 0 && <Block title="Related news"><div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{news.map((a) => <NewsCard key={a._id} article={a} />)}</div></Block>}
      {related?.length > 0 && <Block title="Other campaigns"><div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{related.map((c) => <CampaignCard key={c._id} campaign={c} />)}</div></Block>}
      {campaign.acceptingDonations && (
        <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-line bg-white p-3 sm:-mx-6 lg:hidden">
          <ButtonLink to={donate} className="w-full">Donate to this campaign</ButtonLink>
        </div>
      )}
    </div>
  );
}
