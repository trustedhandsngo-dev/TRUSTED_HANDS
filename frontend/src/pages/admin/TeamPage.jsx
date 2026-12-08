import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { yesNo } from '@/features/admin/options';
import { StatusBadge } from '@/components/common/StatusBadge';

const fields = [
  { name: 'name', label: 'Name', required: true, minLength: 2, maxLength: 120 },
  { name: 'designation', label: 'Designation', required: true, maxLength: 120 },
  { name: 'group', label: 'Group', type: 'select', options: ['Leadership', 'Team'], default: 'Team' },
  { name: 'department', label: 'Department', maxLength: 100 },
  { name: 'photograph', label: 'Photograph', type: 'media', kind: 'image' },
  { name: 'biography', label: 'Biography', type: 'textarea', maxLength: 3000 },
  { name: 'socialLinks', label: 'Public links', type: 'group', fields: [
    { name: 'linkedin', label: 'LinkedIn address', type: 'url' },
    { name: 'x', label: 'X address', type: 'url' },
    { name: 'facebook', label: 'Facebook address', type: 'url' },
    { name: 'instagram', label: 'Instagram address', type: 'url' },
    { name: 'youtube', label: 'YouTube address', type: 'url' },
    { name: 'whatsapp', label: 'WhatsApp address', type: 'url', hint: 'For example https://wa.me/919876543210' },
    { name: 'email', label: 'Public email', type: 'email' },
  ] },
  { name: 'joinedOn', label: 'Joined on', type: 'date' },
  { name: 'active', label: 'Show on the website', type: 'checkbox', default: true },
  { name: 'privateNotes', label: 'Private notes', type: 'textarea', maxLength: 3000, hint: 'Never shown on the website.' },
];

const columns = [
  { key: 'name', label: 'Name', sort: 'name', render: (r) => <Title media={r.photograph ?? null} round title={r.name} detail={r.designation} sample={r.isSample} /> },
  { key: 'group', label: 'Group' },
  { key: 'department', label: 'Department', render: (r) => r.department || '—' },
  { key: 'active', label: 'Website', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'}>{r.active ? 'Shown' : 'Hidden'}</StatusBadge> },
];

export default function TeamPage() {
  return (
    <ResourcePage title="Team" description="People shown on the About page, in the order listed here." endpoint="/team/manage" noun="team member" permission="team.manage"
      columns={columns} fields={fields} orderable filters={[{ name: 'group', label: 'Group', options: ['Leadership', 'Team'] }, { name: 'active', label: 'Website', options: yesNo('Shown', 'Hidden') }]} />
  );
}
