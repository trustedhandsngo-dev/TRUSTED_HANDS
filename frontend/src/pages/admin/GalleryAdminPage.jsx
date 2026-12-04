import { useState } from 'react';
import { ExternalLink, Type } from 'lucide-react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { useCampaignSource, useTaxonomy, yesNo } from '@/features/admin/options';
import { CaptionEditor } from '@/features/admin/media/CaptionEditor';
import { Button, ButtonLink } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { plural } from '@/utils/format';

const columns = [
  { key: 'title', label: 'Album', sort: 'title', render: (r) => <Title media={r.coverImage ?? r.mediaItems?.find((m) => m.resourceType === 'image') ?? null} title={r.title} detail={r.category} sample={r.isSample} /> },
  { key: 'mediaItems', label: 'Contents', render: (r) => plural(r.mediaItems?.length ?? 0, 'file') },
  { key: 'published', label: 'Status', render: (r) => <StatusBadge status={r.published ? 'Published' : 'Draft'} /> },
];

export default function GalleryAdminPage() {
  const categories = useTaxonomy('galleryCategories');
  const campaignSource = useCampaignSource();
  const { can } = useAuth();
  const [captions, setCaptions] = useState(null);
  const fields = [
    { name: 'title', label: 'Album title', required: true, minLength: 2, maxLength: 180, span: 2 },
    { name: 'slug', label: 'Web address name', type: 'slug', maxLength: 100, hint: 'Leave empty to create it from the title.' },
    { name: 'category', label: 'Category', type: 'select', options: categories, placeholder: 'No category', default: '' },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 1000 },
    { name: 'mediaItems', label: 'Photos and videos', type: 'medialist', kind: 'visual', hint: 'Upload several at once, then use the arrows to set their order.' },
    { name: 'coverImage', label: 'Cover image', type: 'media', kind: 'image', hint: 'The first photo is used when this is empty.' },
    { name: 'campaign', label: 'Related campaign', type: 'relation', source: campaignSource },
    ...(can('events.view') ? [{ name: 'event', label: 'Related event', type: 'relation', source: '/events/manage' }] : []),
    { name: 'published', label: 'Published', type: 'checkbox' },
  ];
  return (
    <>
      <ResourcePage title="Gallery" description="Albums appear on the website in the order listed here. A new album starts at the top." endpoint="/gallery/manage" noun="album" permission="gallery.manage"
        columns={columns} fields={fields} orderable
        filters={[{ name: 'published', label: 'Visibility', options: yesNo('Published', 'Draft') }, { name: 'category', label: 'Category', options: categories }]}
        rowActions={(row) => (
          <>
            {row.mediaItems?.length > 0 && <Button variant="ghost" size="sm" icon={Type} onClick={() => setCaptions(row)} aria-label={`Captions for ${row.title}`}>Captions</Button>}
            {row.published && <ButtonLink to={`/gallery/${row.slug}`} variant="ghost" size="sm" icon={ExternalLink} aria-label={`View ${row.title}`}>View</ButtonLink>}
          </>
        )} />
      <Modal open={Boolean(captions)} onClose={() => setCaptions(null)} title="Captions and descriptions" description={captions?.title} size="lg" side="right">
        {captions && <CaptionEditor albumId={captions._id} />}
      </Modal>
    </>
  );
}
