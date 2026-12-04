import { useParams } from 'react-router';
import { Eye } from 'lucide-react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { ExportButtons } from '@/features/admin/ExportButtons';
import { VolunteerDetail } from '@/features/admin/volunteers/VolunteerDetail';
import { useCampaignSource, useOptions } from '@/features/admin/options';
import { ButtonLink } from '@/components/common/Button';
import { SearchBar } from '@/components/common/SearchBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useQueryState } from '@/hooks/useQueryState';
import { date } from '@/utils/format';
import { SKILLS, VOLUNTEER_STATUS } from '@/constants';

const columns = [
  { key: 'fullName', label: 'Volunteer', sort: 'fullName', render: (r) => <Title title={r.fullName} detail={[r.email, r.phone].filter(Boolean).join(' · ')} sample={r.isSample} /> },
  { key: 'city', label: 'City', sort: 'city' },
  { key: 'skills', label: 'Skills', render: (r) => r.skills?.join(', ') || '—' },
  { key: 'availability', label: 'Availability', render: (r) => r.availability || '—' },
  { key: 'joinedAt', label: 'Joined', sort: 'joinedAt', render: (r) => date(r.joinedAt) },
  { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
];

function List() {
  const [values, update] = useQueryState();
  const campaigns = useOptions(useCampaignSource());
  return (
    <ResourcePage title="Volunteers" description="Approved volunteers. New people appear here when their application is approved." endpoint="/volunteers/manage" noun="volunteer" columns={columns} canDelete={false}
      defaultSort="-joinedAt" actions={<ExportButtons report="volunteers" filters={values} />}
      filters={[
        { name: 'status', label: 'Status', options: VOLUNTEER_STATUS },
        { name: 'skill', label: 'Skill', options: SKILLS },
        { name: 'campaign', label: 'Campaign', options: campaigns },
      ]}
      toolbar={<SearchBar className="w-full sm:w-52" label="Filter by availability" placeholder="Availability" value={values.availability ?? ''} onChange={(availability) => update({ availability })} />}
      params={values.availability ? { availability: values.availability } : undefined}
      rowName={(r) => r.fullName}
      rowActions={(row) => <ButtonLink to={`/admin/volunteers/${row._id}`} variant="secondary" size="sm" icon={Eye} aria-label={`View ${row.fullName}`}>View</ButtonLink>} />
  );
}

export default function VolunteersPage() {
  const { id } = useParams();
  return id ? <VolunteerDetail key={id} id={id} /> : <List />;
}
