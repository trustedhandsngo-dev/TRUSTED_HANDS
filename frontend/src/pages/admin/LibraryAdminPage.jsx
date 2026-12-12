import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { useCampaignSource, useTaxonomy, yesNo } from '@/features/admin/options';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { date, fileSize } from '@/utils/format';
import { downloadFile } from '@/services/files';
import { readError } from '@/services/api';

const columns = [
  { key: 'title', label: 'Document', sort: 'title', render: (r) => <Title title={r.title} detail={[r.category, r.fileSize && fileSize(r.fileSize)].filter(Boolean).join(' · ')} sample={r.isSample} /> },
  { key: 'visibility', label: 'Access', render: (r) => <span className="flex flex-wrap gap-1"><StatusBadge status={r.archived ? 'Archived' : r.published ? 'Published' : 'Draft'} /><StatusBadge status={r.visibility === 'public' ? 'Active' : 'Inactive'}>{r.visibility === 'public' ? 'Public' : 'Private'}</StatusBadge></span> },
  { key: 'publicationDate', label: 'Dated', sort: 'publicationDate', render: (r) => date(r.publicationDate) },
  { key: 'downloadCount', label: 'Downloads', render: (r) => r.downloadCount ?? 0 },
];

export default function LibraryAdminPage() {
  const { can } = useAuth();
  const all = can('library.manage');
  const taxonomy = useTaxonomy('libraryCategories');
  const categories = all ? taxonomy : ['Project Reports'];
  const campaignSource = useCampaignSource();
  const fields = [
    { name: 'title', label: 'Title', required: true, minLength: 3, maxLength: 200, span: 2 },
    { name: 'category', label: 'Category', type: 'select', required: true, options: categories, default: all ? '' : 'Project Reports' },
    { name: 'publicationDate', label: 'Publication date', type: 'date' },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 2000 },
    { name: 'file', label: 'File', type: 'media', kind: 'private-document', required: true, hint: 'Files are stored privately and released only according to the settings below.' },
    { name: 'campaign', label: 'Related campaign', type: 'relation', source: campaignSource },
    { name: 'visibility', label: 'Who can open it', type: 'select', options: [{ value: 'public', label: 'Everyone' }, { value: 'private', label: 'Staff only' }], default: 'public', hint: 'A report appears on the website only when this is Everyone and Published is ticked.' },
    { name: 'published', label: 'Published', type: 'checkbox', default: true },
    { name: 'downloadEnabled', label: 'Allow download', type: 'checkbox', default: true },
    { name: 'archived', label: 'Archived', type: 'checkbox' },
  ];
  const open = (row) => downloadFile(`/library/${row._id}/file`, row.slug, { download: 1 }).catch((e) => toast.error(readError(e).message));
  return (
    <ResourcePage title="Digital library" description="Reports, policies and other documents." endpoint="/library/manage" noun="document" permission={['library.manage', 'library.projects']}
      columns={columns} fields={fields}
      filters={[{ name: 'category', label: 'Category', options: categories }, { name: 'visibility', label: 'Access', options: [{ value: 'public', label: 'Public' }, { value: 'private', label: 'Private' }] }, { name: 'published', label: 'Published', options: yesNo('Published', 'Not published') }, { name: 'archived', label: 'Archive', options: yesNo('Archived', 'Current') }]}
      rowActions={(row) => <Button variant="ghost" size="sm" icon={Download} onClick={() => open(row)} aria-label={`Download ${row.title}`}>Download</Button>}>
      {!all && <Notice className="mb-5">Your role manages documents in the Project Reports category.</Notice>}
    </ResourcePage>
  );
}
