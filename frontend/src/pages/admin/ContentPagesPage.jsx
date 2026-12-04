import { ExternalLink } from 'lucide-react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { CONTENT_HINT, seoFields } from '@/features/admin/options';
import { ButtonLink } from '@/components/common/Button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { date } from '@/utils/format';

const LEGAL = ['privacy-policy', 'terms', 'donation-policy', 'refund-policy', 'volunteer-guidelines', 'disclaimer', 'faq'];
const pathOf = (page) => (LEGAL.includes(page.slug) ? `/${page.slug}` : `/pages/${page.slug}`);

const fields = (record) => [
  { name: 'title', label: 'Title', required: true, minLength: 2, maxLength: 180, span: 2 },
  ...(record && LEGAL.includes(record.slug) ? [] : [{ name: 'slug', label: 'Web address name', type: 'slug', maxLength: 90, hint: 'Leave empty to create it from the title.' }]),
  { name: 'summary', label: 'Summary', type: 'textarea', rows: 2, maxLength: 400 },
  { name: 'content', label: 'Content', type: 'textarea', rows: 16, maxLength: 60000, hint: CONTENT_HINT },
  ...(!record || record.slug === 'faq' || record.items?.length ? [{ name: 'items', label: 'Questions and answers', type: 'repeater', itemLabel: 'question', titleKey: 'question', max: 100, hint: 'Shown as a list of questions below the content.', fields: [
    { name: 'question', label: 'Question', required: true, maxLength: 300, span: 2 },
    { name: 'answer', label: 'Answer', type: 'textarea', required: true, maxLength: 3000 },
    { name: 'group', label: 'Group', maxLength: 80, hint: 'Questions with the same group appear together.' },
  ] }] : []),
  { name: 'published', label: 'Published', type: 'checkbox' },
  { name: 'needsReview', label: 'Mark as awaiting review', type: 'checkbox', hint: 'Shows a notice that this text has not been reviewed. Clear it once your organization has approved the wording.' },
  ...seoFields,
];

const columns = [
  { key: 'title', label: 'Page', sort: 'title', render: (r) => <Title title={r.title} detail={pathOf(r)} /> },
  { key: 'published', label: 'Status', render: (r) => <span className="flex flex-wrap gap-1"><StatusBadge status={r.published ? 'Published' : 'Draft'} />{r.needsReview && <StatusBadge status="Pending">Needs review</StatusBadge>}</span> },
  { key: 'updatedAt', label: 'Updated', render: (r) => date(r.updatedAt) },
];

export default function ContentPagesPage() {
  return (
    <ResourcePage title="Pages and FAQ" description="Policies, frequently asked questions and any extra pages." endpoint="/pages/manage" noun="page" permission="content.manage"
      columns={columns} fields={fields} defaultSort="title" deletable={(r) => !LEGAL.includes(r.slug)}
      rowActions={(row) => row.published && <ButtonLink to={pathOf(row)} variant="ghost" size="sm" icon={ExternalLink} aria-label={`View ${row.title}`}>View</ButtonLink>} />
  );
}
