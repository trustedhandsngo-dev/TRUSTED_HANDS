import { useState } from 'react';
import { BarChart3, ExternalLink } from 'lucide-react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { CONTENT_HINT, seoFields, useOptions, yesNo } from '@/features/admin/options';
import { CampaignPerformance } from '@/features/admin/CampaignPerformance';
import { Button, ButtonLink } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Ledger } from '@/components/common/Ledger';
import { StatusBadge } from '@/components/common/StatusBadge';
import { date, plural } from '@/utils/format';
import { CAMPAIGN_STATUS } from '@/constants';

const PUBLIC = ['Published', 'Paused', 'Completed'];

const fields = [
  { name: 'title', label: 'Title', required: true, minLength: 3, maxLength: 180, span: 2 },
  { name: 'slug', label: 'Web address name', type: 'slug', maxLength: 100, hint: 'Leave empty to create it from the title.' },
  { name: 'category', label: 'Category', type: 'relation', source: '/categories/manage', required: true },
  { name: 'shortDescription', label: 'Short description', type: 'textarea', rows: 3, required: true, minLength: 10, maxLength: 500, hint: 'Shown on campaign cards.' },
  { name: 'targetAmount', label: 'Target amount (₹)', type: 'number', required: true, min: 1 },
  { name: 'beneficiaries', label: 'Beneficiaries', type: 'number', max: 1000000000, step: 1 },
  { name: 'startDate', label: 'Start date', type: 'date' },
  { name: 'endDate', label: 'End date', type: 'date' },
  { name: 'status', label: 'Status', type: 'select', options: CAMPAIGN_STATUS, default: 'Draft', hint: 'Only published campaigns accept donations. A cover image is needed to publish.' },
  { name: 'featured', label: 'Feature this campaign', type: 'checkbox' },
  { type: 'section', name: '_story', label: 'Story' },
  { name: 'problemStatement', label: 'The need', type: 'textarea', maxLength: 5000 },
  { name: 'fullDescription', label: 'Full description', type: 'textarea', rows: 12, maxLength: 30000, hint: CONTENT_HINT },
  { name: 'objectives', label: 'Objectives', type: 'lines' },
  { name: 'impactInformation', label: 'What gifts make possible', type: 'repeater', itemLabel: 'amount', titleKey: 'description', max: 20, fields: [
    { name: 'amount', label: 'Amount (₹)', type: 'number', required: true, min: 1 },
    { name: 'description', label: 'What it provides', required: true, maxLength: 300 },
  ] },
  { type: 'section', name: '_media', label: 'Pictures and video' },
  { name: 'coverImage', label: 'Cover image', type: 'media', kind: 'image' },
  { name: 'galleryImages', label: 'Gallery', type: 'medialist', kind: 'image' },
  { name: 'videos', label: 'Videos', type: 'medialist', kind: 'video' },
  { type: 'section', name: '_updates', label: 'Updates' },
  { name: 'updates', label: 'Campaign updates', type: 'repeater', itemLabel: 'update', titleKey: 'title', max: 100, fields: [
    { name: 'title', label: 'Title', required: true, maxLength: 180 },
    { name: 'date', label: 'Date', type: 'date' },
    { name: 'body', label: 'Details', type: 'textarea', maxLength: 5000 },
    { name: 'image', label: 'Image', type: 'media', kind: 'image' },
  ] },
  ...seoFields,
];

const columns = [
  { key: 'title', label: 'Campaign', sort: 'title', render: (r) => <Title media={r.coverImage ?? null} title={r.title} detail={r.category?.name} sample={r.isSample} /> },
  { key: 'raisedAmount', label: 'Verified funding', sort: 'targetAmount', className: 'md:min-w-52', render: (r) => <div className="w-full max-w-64"><Ledger raised={r.raisedAmount} target={r.targetAmount} progress={r.progress} /></div> },
  { key: 'donationCount', label: 'Donations', render: (r) => plural(r.donationCount ?? 0, 'verified gift') },
  { key: 'endDate', label: 'Ends', sort: 'endDate', render: (r) => date(r.endDate, 'Open') },
  { key: 'status', label: 'Status', sort: 'status', render: (r) => <span className="flex flex-wrap gap-1"><StatusBadge status={r.status} />{r.featured && <StatusBadge status="New">Featured</StatusBadge>}</span> },
];

export default function CampaignsAdminPage() {
  const categories = useOptions('/categories/manage');
  const [viewing, setViewing] = useState(null);
  return (
    <>
      <ResourcePage title="Campaigns" description="Totals count verified donations only." endpoint="/campaigns/manage" noun="campaign" permission="campaigns.manage"
        columns={columns} fields={fields} defaultSort="-createdAt"
        filters={[{ name: 'status', label: 'Status', options: CAMPAIGN_STATUS }, { name: 'category', label: 'Category', options: categories }, { name: 'featured', label: 'Featured', options: yesNo('Featured', 'Not featured') }]}
        rowActions={(row) => (
          <>
            <Button variant="ghost" size="sm" icon={BarChart3} onClick={() => setViewing(row)} aria-label={`Performance of ${row.title}`}>Performance</Button>
            {PUBLIC.includes(row.status) && <ButtonLink to={`/campaigns/${row.slug}`} variant="ghost" size="sm" icon={ExternalLink} aria-label={`View ${row.title}`}>View</ButtonLink>}
          </>
        )} />
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.title ?? ''} description="Donations, progress and assigned volunteers" size="xl">
        {viewing && <CampaignPerformance campaign={viewing} />}
      </Modal>
    </>
  );
}
