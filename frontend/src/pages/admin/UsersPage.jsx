import { useState } from 'react';
import { Copy, History, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { AutoForm } from '@/features/admin/form/AutoForm';
import { Async, Notice } from '@/components/common/Feedback';
import { Button, ButtonLink } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { request } from '@/services/api';
import { dateTime, titleCase } from '@/utils/format';

const columns = [
  { key: 'name', label: 'Person', sort: 'name', render: (r) => <Title title={r.name} detail={r.email} /> },
  { key: 'role', label: 'Role', render: (r) => r.role?.name ?? '—' },
  { key: 'twoFactorEnabled', label: 'Two-factor', render: (r) => (r.twoFactorEnabled ? 'On' : 'Off') },
  { key: 'lastLoginAt', label: 'Last sign-in', sort: 'lastLoginAt', render: (r) => dateTime(r.lastLoginAt, 'Never') },
  { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status}>{titleCase(r.status)}</StatusBadge> },
];

function SetupLink({ result }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(result.setupUrl); toast.success('Link copied'); } catch { toast.error('Copying is not available. Select the link and copy it.'); }
  };
  return (
    <div className="space-y-3">
      <Notice tone="warning" title="The setup email was not delivered">Send this one-time link to the person through a private channel. It expires in 30 minutes and is not shown again.</Notice>
      <label className="block text-sm font-semibold">Password setup link<input readOnly className="input mt-1 font-normal" value={result.setupUrl} onFocus={(e) => e.target.select()} /></label>
      <Button variant="secondary" icon={Copy} onClick={copy}>Copy link</Button>
    </div>
  );
}

function Activity({ id }) {
  const state = useApi(`/users/${id}`);
  return (
    <Async state={state}>
      {({ activity }) => (activity.length ? (
        <ul className="rule-list text-sm">
          {activity.map((a) => <li key={a._id} className="py-2"><p className="font-semibold">{titleCase(a.action)}: {titleCase(a.resource.replace(':', ' '))}</p><p className="text-muted">{dateTime(a.createdAt)}{a.ip && ` · ${a.ip}`}</p></li>)}
        </ul>
      ) : <p className="text-sm text-muted">No recorded activity.</p>)}
    </Async>
  );
}

export default function UsersPage() {
  const { user, can } = useAuth();
  const roles = useApi('/roles');
  const list = roles.data?.roles ?? [];
  const superId = list.find((r) => r.key === 'super-admin')?._id;
  const options = list.map((r) => ({ value: r._id, label: r.name }));
  const [resetting, setResetting] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [link, setLink] = useState(null);
  const [version, setVersion] = useState(0);

  const fields = (record, editing) => [
    { name: 'name', label: 'Name', required: true, maxLength: 120 },
    ...(editing ? [] : [{ name: 'email', label: 'Email', type: 'email', required: true }]),
    { name: 'phone', label: 'Phone', type: 'phone' },
    { name: 'role', label: 'Role', type: 'select', required: true, options },
    ...(editing ? [{ name: 'status', label: 'Status', type: 'select', options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }], hint: 'Inactive accounts are signed out and cannot sign in.' }] : []),
    { name: 'confirmPassword', label: 'Your password', type: 'password', autoComplete: 'current-password', span: 2, hint: 'Required for any Super Admin change.', show: (v) => v.role === superId || record?.role === superId },
  ];

  const reset = async (payload) => {
    const response = await request({ method: 'post', url: `/users/${resetting._id}/reset`, data: payload });
    toast.success(response.message);
    setResetting(null);
    setVersion((v) => v + 1);
    if (response.data.setupUrl) setLink(response.data);
  };

  return (
    <>
      <ResourcePage title="Staff accounts" description="People who can sign in to this admin area. New accounts set their own password from a one-time link." endpoint="/users" noun="account" columns={columns}
        fields={fields} canDelete={false} defaultSort="name" refreshToken={version} createLabel="Add person"
        prepare={(record) => ({ ...record.user, role: record.user.role?._id, confirmPassword: '' })}
        onSaved={(data) => { if (data?.setupUrl) setLink(data); }}
        actions={can('roles.manage', 'users.manage') && <ButtonLink to="/admin/roles" variant="secondary">Roles and permissions</ButtonLink>}
        filters={[{ name: 'status', label: 'Status', options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] }, { name: 'role', label: 'Role', options }]}
        rowActions={(row) => (
          <>
            <Button variant="ghost" size="sm" icon={History} onClick={() => setViewing(row)} aria-label={`Activity of ${row.name}`}>Activity</Button>
            {row._id !== user._id && <Button variant="ghost" size="sm" icon={KeyRound} onClick={() => setResetting(row)} aria-label={`Reset access for ${row.name}`}>Reset access</Button>}
          </>
        )} />
      <Modal open={Boolean(resetting)} onClose={() => setResetting(null)} title="Reset access" description={resetting?.name}>
        {resetting && (
          <div className="space-y-4">
            <p className="text-sm">Every device is signed out and a new password setup link is issued.</p>
            <AutoForm fields={[
              { name: 'resetTwoFactor', label: 'Also remove their two-factor authentication (only after confirming their identity)', type: 'checkbox' },
              { name: 'confirmPassword', label: 'Your password', type: 'password', autoComplete: 'current-password', span: 2, hint: 'Required for a Super Admin account or when removing two-factor authentication.' },
            ]} onSubmit={reset} onCancel={() => setResetting(null)} submitLabel="Reset access" />
          </div>
        )}
      </Modal>
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title="Account activity" description={viewing?.name} side="right">{viewing && <Activity id={viewing._id} />}</Modal>
      <Modal open={Boolean(link)} onClose={() => setLink(null)} title="Share the setup link" dismissible={false}>{link && <SetupLink result={link} />}</Modal>
    </>
  );
}
