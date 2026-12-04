import { useState } from 'react';
import { useParams } from 'react-router';
import { useDispatch } from 'react-redux';
import { Eye } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPage, Details, Panel } from '@/features/admin/AdminPage';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { ExportButtons } from '@/features/admin/ExportButtons';
import { SecureFile } from '@/features/admin/SecureFile';
import { NoteForm, Notes } from '@/features/admin/Notes';
import { Async, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Button, ButtonLink } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { fetchNotifications } from '@/store/slices/notificationSlice';
import { request } from '@/services/api';
import { date, dateTime } from '@/utils/format';
import { APPLICATION_STATUS, SKILLS } from '@/constants';

const columns = [
  { key: 'fullName', label: 'Applicant', sort: 'fullName', render: (r) => <Title title={r.fullName} detail={[r.email, r.phone].filter(Boolean).join(' · ')} sample={r.isSample} /> },
  { key: 'city', label: 'City' },
  { key: 'skills', label: 'Skills', render: (r) => r.skills?.join(', ') || '—' },
  { key: 'submittedAt', label: 'Submitted', sort: 'submittedAt', render: (r) => date(r.submittedAt) },
  { key: 'status', label: 'Status', sort: 'status', render: (r) => <StatusBadge status={r.status} /> },
];

function List() {
  const [values] = useQueryState();
  return (
    <ResourcePage title="Volunteer applications" description="Review each application, ask for more information if needed, then approve or reject it." endpoint="/volunteer-applications/manage" noun="application" columns={columns}
      canDelete={false} dated defaultSort="-submittedAt" actions={<ExportButtons report="applications" filters={values} />} rowName={(r) => r.fullName}
      filters={[{ name: 'status', label: 'Status', options: APPLICATION_STATUS }, { name: 'skill', label: 'Skill', options: SKILLS }]}
      rowActions={(row) => <ButtonLink to={`/admin/volunteer-applications/${row._id}`} variant="secondary" size="sm" icon={Eye} aria-label={`Review ${row.fullName}`}>Review</ButtonLink>} />
  );
}

const DECISIONS = {
  'Under Review': { title: 'Move to review?', label: 'Start review', message: 'The application is marked as being reviewed.' },
  Approved: { title: 'Approve this volunteer?', label: 'Approve', message: 'A volunteer profile is created, the dashboard opens for this person and they are notified by email.' },
  Rejected: { title: 'Reject this application?', label: 'Reject', danger: true, reason: { label: 'Reason shown to the applicant', required: true, minLength: 5 }, message: 'The applicant is told the outcome and the reason.' },
};
const NEXT = { Pending: ['Under Review', 'Approved', 'Rejected'], 'Under Review': ['Approved', 'Rejected'], Rejected: ['Under Review'], Approved: [] };

function Content({ data, reload }) {
  const { application: a, previous } = data;
  const { can } = useAuth();
  const dispatch = useDispatch();
  const [decision, setDecision] = useState(null);
  const [asking, setAsking] = useState(false);
  const review = can('applications.review');
  const config = decision && DECISIONS[decision];
  const after = () => { reload(); dispatch(fetchNotifications()); };
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <div className="min-w-0 space-y-5">
        <Panel title="Application" actions={<StatusBadge status={a.status} />}>
          <Details rows={[
            ['Name', a.fullName], ['Email', <a key="e" className="link break-all" href={`mailto:${a.email}`}>{a.email}</a>],
            ['Email confirmed', a.user ? (a.user.isEmailVerified ? 'Yes' : 'Not yet') : ''], ['Phone', a.phone], ['Date of birth', a.dateOfBirth && date(a.dateOfBirth)], ['Address', a.address], ['City', a.city],
            ['Education', a.education], ['Skills', a.skills?.join(', ')], ['Interests', a.interests?.join(', ')], ['Preferred area', a.workingArea], ['Availability', a.availability],
            ['Experience', a.experience], ['Why they want to volunteer', a.motivation], ['Emergency contact', [a.emergencyContact?.name, a.emergencyContact?.phone].filter(Boolean).join(', ')],
            ['Submitted', dateTime(a.submittedAt)], ['Reviewed by', a.reviewedBy?.name], ['Rejection reason', a.rejectionReason],
          ]} />
          {review && NEXT[a.status]?.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {NEXT[a.status].map((status) => <Button key={status} variant={status === 'Approved' ? 'primary' : status === 'Rejected' ? 'danger' : 'secondary'} onClick={() => setDecision(status)}>{DECISIONS[status].label}</Button>)}
              {['Pending', 'Under Review'].includes(a.status) && <Button variant="ghost" onClick={() => setAsking(true)}>Ask for more information</Button>}
            </div>
          )}
          {!review && <Notice className="mt-4">Your role can view applications but cannot decide them.</Notice>}
          {a.status === 'Approved' && can('volunteers.view') && <ButtonLink className="mt-4" variant="secondary" size="sm" to={`/admin/volunteers?search=${encodeURIComponent(a.email)}`}>Open the volunteer profile</ButtonLink>}
        </Panel>
        <Panel title="Files">
          <h3 className="mb-2 text-sm">Resume</h3><SecureFile media={a.resume} label="resume" />
          <h3 className="mt-4 mb-2 text-sm">Photo</h3><SecureFile media={a.profileImage} label="applicant photo" />
        </Panel>
      </div>
      <div className="min-w-0 space-y-5">
        <Panel title="History">
          <ol className="rule-list text-sm">
            {a.history.map((entry, index) => (
              <li key={entry._id ?? index} className="py-2"><p className="font-semibold">{entry.status}</p><p className="text-muted">{dateTime(entry.at)}{entry.by?.name && ` · ${entry.by.name}`}</p>{entry.note && <p className="mt-1 break-words whitespace-pre-line">{entry.note}</p>}</li>
            ))}
          </ol>
        </Panel>
        <Panel title="Internal review notes">
          <Notes notes={a.reviewNotes} />
          {review && <NoteForm url={`/volunteer-applications/manage/${a._id}/notes`} onSaved={reload} hint="Applicants never see these notes." />}
        </Panel>
        {previous.length > 0 && (
          <Panel title="Earlier applications">
            <ul className="rule-list text-sm">{previous.map((p) => <li key={p._id} className="py-2"><ButtonLink variant="ghost" size="sm" to={`/admin/volunteer-applications/${p._id}`}>{date(p.submittedAt)}</ButtonLink> <StatusBadge status={p.status} />{p.rejectionReason && <p className="mt-1 text-muted">{p.rejectionReason}</p>}</li>)}</ul>
          </Panel>
        )}
      </div>
      <ConfirmDialog open={Boolean(decision)} onClose={() => setDecision(null)} title={config?.title ?? ''} confirmLabel={config?.label} danger={config?.danger} reason={config?.reason} message={config?.message}
        onConfirm={async ({ reason }) => {
          const response = await request({ method: 'post', url: `/volunteer-applications/manage/${a._id}/status`, data: { status: decision, ...(reason && { reason }) }, timeout: 60000 });
          toast.success(response.message);
          after();
        }} />
      <ConfirmDialog open={asking} onClose={() => setAsking(false)} title="Ask for more information" confirmLabel="Send request" reason={{ label: 'What do you need to know?', required: true, minLength: 5 }}
        message="The applicant is emailed and can reply from the volunteer sign-in area."
        onConfirm={async ({ reason }) => {
          const response = await request({ method: 'post', url: `/volunteer-applications/manage/${a._id}/request-info`, data: { message: reason } });
          toast.success(response.data.emailStatus === 'sent' ? 'Request emailed' : 'Request recorded. The email was not delivered, so contact the applicant directly.');
          after();
        }} />
    </div>
  );
}

function Detail({ id }) {
  const state = useApi(`/volunteer-applications/manage/${id}`);
  return (
    <AdminPage title={state.data ? `Application from ${state.data.application.fullName}` : 'Application'} actions={<ButtonLink to="/admin/volunteer-applications" variant="secondary" size="sm">All applications</ButtonLink>}>
      <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={6} />}>{(data) => <Content data={data} reload={state.reload} />}</Async>
    </AdminPage>
  );
}

export default function ApplicationsPage() {
  const { id } = useParams();
  return id ? <Detail key={id} id={id} /> : <List />;
}
