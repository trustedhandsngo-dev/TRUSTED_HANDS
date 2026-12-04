import { useParams } from 'react-router';
import { useDispatch } from 'react-redux';
import { Eye, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPage, Details, Panel } from '@/features/admin/AdminPage';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { ExportButtons } from '@/features/admin/ExportButtons';
import { AutoForm } from '@/features/admin/form/AutoForm';
import { Notes } from '@/features/admin/Notes';
import { Async, LoadingSkeleton } from '@/components/common/Feedback';
import { ButtonLink } from '@/components/common/Button';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { fetchNotifications } from '@/store/slices/notificationSlice';
import { request } from '@/services/api';
import { date, dateTime } from '@/utils/format';
import { INQUIRY_STATUS } from '@/constants';

const columns = [
  { key: 'name', label: 'From', sort: 'name', render: (r) => <><p className="font-semibold">{r.name} <SampleBadge show={Boolean(r.isSample)} /></p><p className="text-xs break-all text-muted">{r.email}</p></> },
  { key: 'subject', label: 'Subject' },
  { key: 'createdAt', label: 'Received', sort: 'createdAt', render: (r) => date(r.createdAt) },
  { key: 'assignedTo', label: 'Assigned to', render: (r) => r.assignedTo?.name ?? 'Nobody' },
  { key: 'status', label: 'Status', sort: 'status', render: (r) => <StatusBadge status={r.status} /> },
];

function List() {
  const [values] = useQueryState();
  const { can } = useAuth();
  const staff = useApi('/users/assignees', { enabled: can('inquiries.manage', 'users.manage') });
  return (
    <ResourcePage title="Inquiries" description="Messages sent through the contact form." endpoint="/inquiries/manage" noun="inquiry" columns={columns} canDelete={false} dated defaultSort="-createdAt"
      actions={<ExportButtons report="inquiries" filters={values} />} rowName={(r) => r.subject}
      filters={[{ name: 'status', label: 'Status', options: INQUIRY_STATUS }, { name: 'assignedTo', label: 'Assigned to', options: (staff.data ?? []).map((u) => ({ value: u._id, label: u.name })) }]}
      rowActions={(row) => <ButtonLink to={`/admin/inquiries/${row._id}`} variant="secondary" size="sm" icon={Eye} aria-label={`Open ${row.subject}`}>Open</ButtonLink>} />
  );
}

const fields = [
  { name: 'status', label: 'Status', type: 'select', options: INQUIRY_STATUS },
  { name: 'assignedTo', label: 'Assigned to', type: 'relation', source: '/users/assignees', params: {} },
  { name: 'responseSummary', label: 'Response summary', type: 'textarea', maxLength: 3000, hint: 'What was said or done in reply.' },
  { name: 'note', label: 'Add an internal note', type: 'textarea', rows: 3, maxLength: 2000 },
];

function Detail({ id }) {
  const state = useApi(`/inquiries/manage/${id}`);
  const { can } = useAuth();
  const dispatch = useDispatch();
  const save = async (payload) => {
    const response = await request({ method: 'patch', url: `/inquiries/manage/${id}`, data: payload });
    toast.success(response.message);
    state.reload();
    dispatch(fetchNotifications());
  };
  return (
    <AdminPage title="Inquiry" actions={<ButtonLink to="/admin/inquiries" variant="secondary" size="sm">All inquiries</ButtonLink>}>
      <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={5} />}>
        {(row) => (
          <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
            <div className="min-w-0 space-y-5">
              <Panel title={row.subject} actions={<StatusBadge status={row.status} />}>
                <p className="break-words whitespace-pre-line">{row.message}</p>
                <Details className="mt-4" rows={[['From', row.name], ['Email', <a key="e" className="link break-all" href={`mailto:${row.email}`}>{row.email}</a>], ['Phone', row.phone], ['Received', dateTime(row.createdAt)], ['Responded', row.respondedAt && dateTime(row.respondedAt)], ['Response', row.responseSummary]]} />
                <ButtonLink className="mt-4" variant="secondary" size="sm" icon={Mail} to={`mailto:${row.email}?subject=${encodeURIComponent(`Re: ${row.subject}`)}`}>Reply by email</ButtonLink>
              </Panel>
              <Panel title="Internal notes"><Notes notes={row.adminNotes} /></Panel>
            </div>
            {can('inquiries.manage') && (
              <Panel title="Update">
                <AutoForm key={row.updatedAt} fields={fields} record={{ ...row, note: '' }} onSubmit={save} submitLabel="Save update" />
              </Panel>
            )}
          </div>
        )}
      </Async>
    </AdminPage>
  );
}

export default function InquiriesPage() {
  const { id } = useParams();
  return id ? <Detail key={id} id={id} /> : <List />;
}
