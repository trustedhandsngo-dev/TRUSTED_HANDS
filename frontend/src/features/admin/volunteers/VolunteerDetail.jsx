import { useState } from 'react';
import { Link } from 'react-router';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPage, Details, Panel } from '@/features/admin/AdminPage';
import { SecureFile } from '@/features/admin/SecureFile';
import { FormDrawer } from '@/features/admin/FormDrawer';
import { useCampaignSource, useTaxonomy } from '@/features/admin/options';
import { Async, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Button, ButtonLink } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { FileField, TextField } from '@/components/forms/Fields';
import { useFileInput } from '@/components/forms/useFileInput';
import { DataTable } from '@/components/tables/DataTable';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { readError, request } from '@/services/api';
import { toFormData } from '@/utils/forms';
import { date, dateTime } from '@/utils/format';
import { IMAGE_TYPES, MB } from '@/utils/validation';
import { SKILLS, VOLUNTEER_STATUS } from '@/constants';

const CERTIFICATE = { types: [...IMAGE_TYPES, 'application/pdf'], maxBytes: 5 * MB };

function AddCertificate({ volunteerId, onSaved }) {
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const file = useFileInput(CERTIFICATE);
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!title.trim()) { setError('Give the certificate a title'); return; }
    if (!file.file) { file.fail(file.error || 'Choose the certificate file'); return; }
    setBusy(true);
    setError('');
    try {
      const response = await request({ method: 'post', url: `/volunteers/manage/${volunteerId}/certificates`, data: toFormData({ title: title.trim() }, { file: file.file }), timeout: 120000 });
      toast.success(response.message);
      setTitle('');
      file.reset();
      onSaved();
    } catch (failure) {
      const parsed = readError(failure);
      setError(parsed.fields[0]?.message ?? parsed.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="mt-4 space-y-3 border-t border-line pt-4">
      <h3 className="text-base">Add a certificate</h3>
      <TextField label="Title" required maxLength={180} registration={{ value: title, onChange: (e) => setTitle(e.target.value) }} />
      <FileField label="File" required hint="PDF, JPG, PNG or WebP up to 5 MB." accept=".pdf,.jpg,.jpeg,.png,.webp" inputKey={file.key} onSelect={file.select} error={file.error} />
      {error && <Notice tone="danger">{error}</Notice>}
      <Button type="submit" size="sm" loading={busy}>Add certificate</Button>
    </form>
  );
}

function Table({ rows, columns, empty, caption }) {
  return rows.length ? <DataTable caption={caption} rows={rows} columns={columns} /> : <p className="text-sm text-muted">{empty}</p>;
}

function Content({ data, reload }) {
  const { volunteer: v, tasks, attendance, registrations } = data;
  const { can } = useAuth();
  const [removing, setRemoving] = useState(null);
  const manage = can('volunteers.manage');
  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Profile" actions={<StatusBadge status={v.status} />}>
          <Details rows={[
            ['Name', v.fullName], ['Email', <a key="e" className="link break-all" href={`mailto:${v.email}`}>{v.email}</a>], ['Phone', v.phone], ['Date of birth', v.dateOfBirth && date(v.dateOfBirth)],
            ['Address', v.address], ['City', v.city], ['Education', v.education], ['Skills', v.skills?.join(', ')], ['Interests', v.interests?.join(', ')], ['Preferred area', v.workingArea],
            ['Availability', v.availability], ['Experience', v.experience], ['Emergency contact', [v.emergencyContact?.name, v.emergencyContact?.phone].filter(Boolean).join(', ')], ['Joined', date(v.joinedAt)],
            ['Campaigns', v.assignedCampaigns?.map((c) => c.title).join(', ')],
          ]} />
        </Panel>
        <div className="min-w-0 space-y-5">
          <Panel title="Files">
            <h3 className="mb-2 text-sm">Photo</h3><SecureFile media={v.profileImage} label="profile photo" />
            <h3 className="mt-4 mb-2 text-sm">Resume</h3><SecureFile media={v.resume} label="resume" />
          </Panel>
          <Panel title="Certificates">
            {v.certificates?.length ? (
              <ul className="rule-list">
                {v.certificates.map((c) => (
                  <li key={c._id} className="py-3">
                    <div className="mb-1 flex items-center justify-between gap-2"><p className="text-sm font-semibold">{c.title}<span className="ml-2 font-normal text-muted">{date(c.issuedAt)}</span></p>{manage && <Button variant="ghost" size="sm" className="text-danger" icon={Trash2} onClick={() => setRemoving(c)} aria-label={`Remove ${c.title}`}>Remove</Button>}</div>
                    <SecureFile media={c.file} label={c.title} />
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">No certificates yet.</p>}
            {manage && <AddCertificate volunteerId={v._id} onSaved={reload} />}
          </Panel>
        </div>
      </div>
      <Panel title="Tasks" actions={can('tasks.view') && <ButtonLink size="sm" variant="secondary" to={`/admin/tasks?assignedVolunteers=${v._id}`}>Manage tasks</ButtonLink>}>
        <Table caption="Tasks" rows={tasks} empty="No tasks assigned." columns={[
          { key: 'title', label: 'Task', render: (t) => (can('tasks.view') ? <Link className="link" to={`/admin/tasks?search=${encodeURIComponent(t.title)}`}>{t.title}</Link> : t.title) },
          { key: 'dueDate', label: 'Due', render: (t) => date(t.dueDate) },
          { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} /> },
        ]} />
      </Panel>
      <Panel title="Attendance" actions={can('attendance.view') && <ButtonLink size="sm" variant="secondary" to={`/admin/attendance?volunteer=${v._id}`}>Manage attendance</ButtonLink>}>
        <Table caption="Attendance" rows={attendance} empty="No attendance recorded." columns={[
          { key: 'date', label: 'Date', render: (a) => date(a.date) },
          { key: 'activity', label: 'Activity', render: (a) => a.event?.title ?? a.task?.title ?? '—' },
          { key: 'checkInTime', label: 'Check-in', render: (a) => dateTime(a.checkInTime) },
          { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
        ]} />
      </Panel>
      <Panel title="Event participation">
        <Table caption="Event registrations" rows={registrations} empty="No event registrations." columns={[
          { key: 'event', label: 'Event', render: (r) => r.event?.title ?? 'Removed event' },
          { key: 'registrationDate', label: 'Registered', render: (r) => date(r.registrationDate) },
          { key: 'attendanceStatus', label: 'Attendance', render: (r) => <StatusBadge status={r.attendanceStatus} /> },
        ]} />
      </Panel>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title="Remove certificate?" confirmLabel="Remove" danger
        message={<><strong>{removing?.title}</strong> will no longer be available to the volunteer.</>}
        onConfirm={async () => { const response = await request({ method: 'delete', url: `/volunteers/manage/${v._id}/certificates/${removing._id}` }); toast.success(response.message); reload(); }} />
    </div>
  );
}

export function VolunteerDetail({ id }) {
  const state = useApi(`/volunteers/manage/${id}`);
  const { can } = useAuth();
  const areas = useTaxonomy('workingAreas');
  const campaignSource = useCampaignSource();
  const [editing, setEditing] = useState(false);
  const fields = (record) => [
    { name: 'fullName', label: 'Full name', required: true, minLength: 2, maxLength: 120 },
    { name: 'phone', label: 'Phone', type: 'phone', required: true },
    { name: 'dateOfBirth', label: 'Date of birth', type: 'date' },
    { name: 'city', label: 'City', required: true, minLength: 2, maxLength: 100 },
    { name: 'address', label: 'Address', type: 'textarea', rows: 2, maxLength: 500 },
    { name: 'education', label: 'Education', maxLength: 300, span: 2 },
    { name: 'skills', label: 'Skills', type: 'multiselect', options: [...new Set([...SKILLS, ...(record?.skills ?? [])])] },
    { name: 'workingArea', label: 'Preferred working area', type: 'select', options: [...new Set([...areas, record?.workingArea].filter(Boolean))], placeholder: 'Not set', default: '' },
    { name: 'availability', label: 'Availability', maxLength: 150 },
    { name: 'experience', label: 'Experience', type: 'textarea', maxLength: 3000 },
    { name: 'emergencyContact', label: 'Emergency contact', type: 'group', fields: [{ name: 'name', label: 'Name', maxLength: 120 }, { name: 'phone', label: 'Phone', type: 'phone' }] },
    { name: 'assignedCampaigns', label: 'Assigned campaigns', type: 'multirelation', source: campaignSource },
    { name: 'status', label: 'Status', type: 'select', options: VOLUNTEER_STATUS, hint: 'Inactive volunteers cannot use the volunteer dashboard.' },
  ];
  return (
    <AdminPage title={state.data?.volunteer.fullName ?? 'Volunteer'} actions={<>
      <ButtonLink to="/admin/volunteers" variant="secondary" size="sm">All volunteers</ButtonLink>
      {can('volunteers.manage') && state.data && <Button size="sm" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button>}
    </>}>
      <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={6} />}>{(data) => <Content data={data} reload={state.reload} />}</Async>
      <FormDrawer open={editing} onClose={() => setEditing(false)} title="Edit volunteer" endpoint="/volunteers/manage" id={id} fields={fields}
        prepare={(record) => record.volunteer} transform={(payload) => payload} onSaved={state.reload} />
    </AdminPage>
  );
}
