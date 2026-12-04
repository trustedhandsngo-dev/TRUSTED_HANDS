import { useState } from 'react';
import { Paperclip } from 'lucide-react';
import { AdminPage, Tabs } from '@/features/admin/AdminPage';
import { ResourceList } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { SecureFile } from '@/features/admin/SecureFile';
import { Async, EmptyState } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { date, toDateInput } from '@/utils/format';
import { ADMIN_RECORD_TYPES, STAFF_STATUS, STAFF_TYPES } from '@/constants';

const documents = { name: 'documents', label: 'Private documents', type: 'medialist', kind: 'record-document', hint: 'Visible only to people with access to records. Never shown on the website.' };

function Documents({ endpoint, id }) {
  const state = useApi(`${endpoint}/${id}`);
  return (
    <Async state={state}>
      {(record) => (record.documents?.length
        ? <ul className="rule-list">{record.documents.map((media) => <li key={media._id} className="py-3"><SecureFile media={media} label={media.originalName} /></li>)}</ul>
        : <EmptyState title="No documents attached" message="Edit the record to attach files." />)}
    </Async>
  );
}

const VIEWS = {
  staff: {
    endpoint: '/staff-records/manage', noun: 'staff record', defaultSort: 'fullName', rowName: (r) => r.fullName,
    columns: [
      { key: 'fullName', label: 'Person', sort: 'fullName', render: (r) => <Title title={r.fullName} detail={[r.employeeCode, r.designation].filter(Boolean).join(' · ')} sample={r.isSample} /> },
      { key: 'department', label: 'Department', render: (r) => r.department || '—' },
      { key: 'employmentType', label: 'Type' },
      { key: 'joinedOn', label: 'Joined', sort: 'joinedOn', render: (r) => date(r.joinedOn) },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    ],
    filters: [{ name: 'status', label: 'Status', options: STAFF_STATUS }, { name: 'employmentType', label: 'Type', options: STAFF_TYPES }],
    fields: (canTeam) => [
      { name: 'fullName', label: 'Full name', required: true, minLength: 2, maxLength: 120 },
      { name: 'employeeCode', label: 'Staff code', maxLength: 40 },
      { name: 'designation', label: 'Designation', maxLength: 120 },
      { name: 'department', label: 'Department', maxLength: 120 },
      { name: 'employmentType', label: 'Type', type: 'select', options: STAFF_TYPES, default: 'Employee' },
      { name: 'status', label: 'Status', type: 'select', options: STAFF_STATUS, default: 'Active' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone', type: 'phone' },
      { name: 'address', label: 'Address', type: 'textarea', rows: 2, maxLength: 500 },
      { name: 'emergencyContact', label: 'Emergency contact', type: 'group', fields: [{ name: 'name', label: 'Name', maxLength: 120 }, { name: 'phone', label: 'Phone', maxLength: 20 }] },
      { name: 'joinedOn', label: 'Joined on', type: 'date' },
      { name: 'endedOn', label: 'Left on', type: 'date' },
      ...(canTeam ? [{ name: 'teamMember', label: 'Public team profile', type: 'relation', source: '/team/manage', span: 2 }] : []),
      documents,
      { name: 'notes', label: 'Notes', type: 'textarea', maxLength: 3000 },
    ],
  },
  admin: {
    endpoint: '/admin-records/manage', noun: 'administrative record', defaultSort: '-createdAt', rowName: (r) => r.title,
    columns: [
      { key: 'title', label: 'Record', sort: 'title', render: (r) => <Title title={r.title} detail={r.referenceNumber} sample={r.isSample} /> },
      { key: 'recordType', label: 'Type' },
      { key: 'recordDate', label: 'Dated', sort: 'recordDate', render: (r) => date(r.recordDate) },
      { key: 'expiresOn', label: 'Expires', sort: 'expiresOn', render: (r) => <>{date(r.expiresOn)}{r.expiresOn && toDateInput(r.expiresOn) < toDateInput(new Date()) && <span className="block text-xs font-semibold text-danger">Expired</span>}</> },
    ],
    filters: [{ name: 'recordType', label: 'Type', options: ADMIN_RECORD_TYPES }],
    dated: true,
    fields: () => [
      { name: 'title', label: 'Title', required: true, minLength: 2, maxLength: 180, span: 2 },
      { name: 'recordType', label: 'Type', type: 'select', options: ADMIN_RECORD_TYPES, required: true },
      { name: 'referenceNumber', label: 'Reference number', maxLength: 80 },
      { name: 'recordDate', label: 'Record date', type: 'date', omitEmpty: true },
      { name: 'expiresOn', label: 'Expiry date', type: 'date' },
      { name: 'description', label: 'Description', type: 'textarea', maxLength: 3000 },
      documents,
    ],
  },
};

export default function RecordsPage() {
  const { can } = useAuth();
  const [values, setValues] = useQueryState();
  const tab = values.tab === 'admin' ? 'admin' : 'staff';
  const view = VIEWS[tab];
  const [viewing, setViewing] = useState(null);
  return (
    <AdminPage title="Staff and records" description="Private personnel and administrative records.">
      <Tabs label="Record types" value={tab} tabs={[['staff', 'Staff records'], ['admin', 'Administrative records']]}
        onChange={(next) => setValues({ tab: next === 'admin' ? 'admin' : '', search: '', status: '', employmentType: '', recordType: '', from: '', to: '', sort: '' })} />
      <ResourceList key={tab} endpoint={view.endpoint} noun={view.noun} columns={view.columns} fields={view.fields(can('team.view'))} filters={view.filters} dated={view.dated}
        defaultSort={view.defaultSort} rowName={view.rowName} permission="records.manage"
        rowActions={(row) => <Button variant="ghost" size="sm" icon={Paperclip} onClick={() => setViewing(row)} aria-label={`Documents for ${view.rowName(row)}`}>Documents ({row.documents?.length ?? 0})</Button>} />
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title="Documents" description={viewing && view.rowName(viewing)} size="lg" side="right">
        {viewing && <Documents endpoint={view.endpoint} id={viewing._id} />}
      </Modal>
    </AdminPage>
  );
}
