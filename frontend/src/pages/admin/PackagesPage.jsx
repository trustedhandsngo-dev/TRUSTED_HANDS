import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { useOptions, yesNo } from '@/features/admin/options';
import { StatusBadge } from '@/components/common/StatusBadge';
import { money } from '@/utils/format';
import { OCCASIONS } from '@/constants';

const fields = [
  { name: 'name', label: 'Name', required: true, maxLength: 150, span: 2 },
  { name: 'description', label: 'Description', type: 'textarea', maxLength: 600 },
  { name: 'unitAmount', label: 'Amount for one unit (₹)', type: 'number', required: true, min: 0.01 },
  { name: 'unitLabel', label: 'Unit name', maxLength: 40, hint: 'For example: meal, kit or child.' },
  { name: 'allowQuantity', label: 'Donors can choose a quantity', type: 'checkbox' },
  { name: 'campaign', label: 'Campaign', type: 'relation', source: '/campaigns/manage', placeholder: 'Any campaign' },
  { name: 'occasion', label: 'Occasion', type: 'select', options: OCCASIONS, placeholder: 'Not tied to an occasion', default: '' },
  { name: 'image', label: 'Image', type: 'media', kind: 'image' },
  { name: 'active', label: 'Offer this package', type: 'checkbox', default: true },
];

const columns = [
  { key: 'name', label: 'Package', render: (r) => <Title media={r.image ?? null} title={r.name} detail={r.description} sample={r.isSample} /> },
  { key: 'unitAmount', label: 'Amount', render: (r) => `${money(r.unitAmount)}${r.unitLabel ? ` per ${r.unitLabel}` : ''}` },
  { key: 'campaign', label: 'Campaign', render: (r) => r.campaign?.title ?? 'Any' },
  { key: 'occasion', label: 'Occasion', render: (r) => r.occasion || '—' },
  { key: 'active', label: 'Status', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} /> },
];

export default function PackagesPage() {
  const campaigns = useOptions('/campaigns/manage');
  return (
    <ResourcePage title="Giving packages" description="Suggested gifts shown on the donate and campaign pages." endpoint="/packages/manage" noun="package" permission="campaigns.manage"
      columns={columns} fields={fields} orderable
      filters={[{ name: 'campaign', label: 'Campaign', options: campaigns }, { name: 'occasion', label: 'Occasion', options: OCCASIONS }, { name: 'active', label: 'Status', options: yesNo('Active', 'Inactive') }]} />
  );
}
