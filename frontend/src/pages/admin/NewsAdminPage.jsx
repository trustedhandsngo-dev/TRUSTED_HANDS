import { ExternalLink } from 'lucide-react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { CONTENT_HINT, seoFields, useCampaignSource, useTaxonomy, yesNo } from '@/features/admin/options';
import { ButtonLink } from '@/components/common/Button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { dateTime } from '@/utils/format';
import { NEWS_STATUS } from '@/constants';
import { useAuth } from '@/hooks/useAuth';

const scheduled = (r) => r.status === 'Published' && new Date(r.publishedAt) > new Date();

const columns = [
  { key: 'title', label: 'Article', sort: 'title', render: (r) => <Title media={r.featuredImage ?? null} title={r.title} detail={`${r.category} · ${r.author}`} sample={r.isSample} /> },
  { key: 'status', label: 'Status', render: (r) => <span className="flex flex-wrap gap-1">{scheduled(r) ? <StatusBadge status="Scheduled" /> : <StatusBadge status={r.status} />}{r.featured && <StatusBadge status="New">Featured</StatusBadge>}</span> },
  { key: 'publishedAt', label: 'Publish date', sort: 'publishedAt', render: (r) => dateTime(r.publishedAt) },
];

export default function NewsAdminPage() {
  const categories = useTaxonomy('newsCategories');
  const campaignSource = useCampaignSource();
  const { user } = useAuth();
  const fields = [
    { name: 'title', label: 'Title', required: true, minLength: 3, maxLength: 200, span: 2 },
    { name: 'slug', label: 'Web address name', type: 'slug', maxLength: 100, hint: 'Leave empty to create it from the title.' },
    { name: 'category', label: 'Category', type: 'select', required: true, options: categories },
    { name: 'excerpt', label: 'Short summary', type: 'textarea', rows: 3, required: true, minLength: 10, maxLength: 500 },
    { name: 'content', label: 'Article', type: 'textarea', rows: 16, required: true, minLength: 20, maxLength: 60000, hint: CONTENT_HINT },
    { name: 'featuredImage', label: 'Main image', type: 'media', kind: 'image' },
    { name: 'author', label: 'Author', required: true, maxLength: 120, default: user.name },
    { name: 'campaign', label: 'Related campaign', type: 'relation', source: campaignSource },
    { name: 'tags', label: 'Tags', type: 'tags' },
    { type: 'section', name: '_publish', label: 'Publishing' },
    { name: 'status', label: 'Status', type: 'select', options: NEWS_STATUS, default: 'Draft' },
    { name: 'publishedAt', label: 'Publish date and time', type: 'datetime', hint: 'A future time schedules a published article. Empty means now.' },
    { name: 'featured', label: 'Feature this article', type: 'checkbox' },
    ...seoFields,
  ];
  return (
    <ResourcePage title="News" description="Write, schedule and publish updates." endpoint="/news/manage" noun="article" permission="news.manage" columns={columns} fields={fields}
      filters={[{ name: 'status', label: 'Status', options: NEWS_STATUS }, { name: 'category', label: 'Category', options: categories }, { name: 'featured', label: 'Featured', options: yesNo('Featured', 'Not featured') }]}
      rowActions={(row) => row.status === 'Published' && !scheduled(row) && <ButtonLink to={`/news/${row.slug}`} variant="ghost" size="sm" icon={ExternalLink} aria-label={`View ${row.title}`}>View</ButtonLink>} />
  );
}
