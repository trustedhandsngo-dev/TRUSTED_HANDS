import { Link, useParams } from 'react-router';
import { useApi } from '@/hooks/useApi';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { EmptyState, ErrorDisplay, LoadingSkeleton } from '@/components/common/Feedback';
import { GalleryGrid } from '@/components/cards/GalleryGrid';
import { SampleBadge } from '@/components/common/StatusBadge';
import { NotFound } from './NotFoundPage';

export default function AlbumPage() {
  const { slug } = useParams();
  const { data, error, reload } = useApi(`/gallery/${encodeURIComponent(slug)}`);
  if (error?.status === 404) return <NotFound title="Album not found" action={{ to: '/gallery', label: 'Open the gallery' }} />;
  if (error) return <div className="container-page py-12"><ErrorDisplay error={error} onRetry={reload} /></div>;
  if (!data) return <div className="container-page py-12"><LoadingSkeleton variant="cards" count={6} /></div>;
  return (
    <>
      <PageHeader title={data.title} description={data.description} crumbs={[{ label: 'Gallery', to: '/gallery' }, { label: data.title }]}
        seo={{ image: data.coverImage, path: `/gallery/${data.slug}` }}>
        <p className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <SampleBadge show={data.isSample} />
          {data.campaign && <Link className="link" to={`/campaigns/${data.campaign.slug}`}>Campaign: {data.campaign.title}</Link>}
          {data.event && <Link className="link" to={`/events/${data.event.slug}`}>Event: {data.event.title}</Link>}
        </p>
      </PageHeader>
      <PageContainer>
        {data.mediaItems?.length ? <GalleryGrid items={data.mediaItems.filter(Boolean)} /> : <EmptyState title="This album is empty" />}
      </PageContainer>
    </>
  );
}
