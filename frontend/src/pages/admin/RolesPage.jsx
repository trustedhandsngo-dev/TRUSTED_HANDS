import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPage, Panel } from '@/features/admin/AdminPage';
import { Async, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Modal } from '@/components/common/Modal';
import { TextField } from '@/components/forms/Fields';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { readError, request } from '@/services/api';
import { plural } from '@/utils/format';

function RoleForm({ role, catalogue, reserved, onSaved, onCancel }) {
  const [name, setName] = useState(role?.name ?? '');
  const [description, setDescription] = useState(role?.description ?? '');
  const [chosen, setChosen] = useState(() => new Set(role?.permissions ?? []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toggle = (key, on) => setChosen((old) => { const next = new Set(old); if (on) next.add(key); else next.delete(key); return next; });

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (name.trim().length < 2) { setError('Give the role a name of at least two characters'); return; }
    setBusy(true);
    setError('');
    const data = { description: description.trim(), permissions: [...chosen], ...(!role?.isSystem && { name: name.trim() }) };
    try {
      const response = await request({ method: role ? 'patch' : 'post', url: role ? `/roles/${role._id}` : '/roles', data });
      toast.success(response.message);
      onSaved();
    } catch (failure) {
      const parsed = readError(failure);
      setError(parsed.fields[0]?.message ?? parsed.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Role name" required maxLength={60} disabled={role?.isSystem} hint={role?.isSystem ? 'Built-in role names cannot change.' : undefined} registration={{ value: name, onChange: (e) => setName(e.target.value) }} />
      <TextField label="Description" maxLength={300} registration={{ value: description, onChange: (e) => setDescription(e.target.value) }} />
      {Object.entries(catalogue).map(([group, permissions]) => (
        <fieldset key={group} className="rounded-brand border border-line p-3">
          <legend className="px-1 text-sm font-semibold">{group}</legend>
          {Object.entries(permissions).map(([key, label]) => {
            const locked = reserved.includes(key);
            return (
              <label key={key} className="flex min-h-9 items-start gap-3 py-1 text-sm">
                <input type="checkbox" className="check" checked={chosen.has(key)} disabled={locked} onChange={(e) => toggle(key, e.target.checked)} />
                <span className={locked ? 'text-muted' : undefined}>{label}{locked && ' (Super Admin only)'}</span>
              </label>
            );
          })}
        </fieldset>
      ))}
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button><Button type="submit" loading={busy}>{role ? 'Save role' : 'Create role'}</Button></div>
    </form>
  );
}

export default function RolesPage() {
  const state = useApi('/roles');
  const { can } = useAuth();
  const manage = can('roles.manage');
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const done = () => { setEditing(null); state.reload(); };
  return (
    <AdminPage title="Roles and permissions" description="Each staff account has one role. The server enforces these permissions on every request."
      actions={manage && state.data && <Button icon={Plus} onClick={() => setEditing({ role: null })}>New role</Button>}>
      <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={4} />}>
        {({ roles, catalogue }) => {
          const labels = Object.assign({}, ...Object.values(catalogue));
          return (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {roles.map((role) => (
                <Panel key={role._id} title={role.name} actions={manage && role.key !== 'super-admin' && (
                  <span className="flex gap-2">
                    <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditing({ role })} aria-label={`Edit ${role.name}`}>Edit</Button>
                    {!role.isSystem && <Button variant="ghost" size="sm" className="text-danger" icon={Trash2} onClick={() => setRemoving(role)} aria-label={`Delete ${role.name}`}>Delete</Button>}
                  </span>
                )}>
                  <p className="text-sm text-muted">{role.description}</p>
                  <p className="mt-2 text-sm font-semibold">{plural(role.users, 'account')}{role.isSystem && ' · built in'}</p>
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer py-1 font-semibold text-primary">{role.permissions.includes('*') ? 'Complete access' : plural(role.permissions.length, 'permission')}</summary>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">{role.permissions.includes('*') ? <li>Every permission, including those reserved for the Super Admin.</li> : role.permissions.map((p) => <li key={p}>{labels[p] ?? p}</li>)}</ul>
                  </details>
                </Panel>
              ))}
            </div>
          );
        }}
      </Async>
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.role ? `Edit ${editing.role.name}` : 'New role'} side="right" size="lg" dismissible={false}>
        {editing && state.data && <RoleForm key={editing.role?._id ?? 'new'} role={editing.role} catalogue={state.data.catalogue} reserved={state.data.reserved} onSaved={done} onCancel={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title="Delete role?" confirmLabel="Delete role" danger message={<><strong>{removing?.name}</strong> will be removed.</>}
        onConfirm={async () => { const response = await request({ method: 'delete', url: `/roles/${removing._id}` }); toast.success(response.message); state.reload(); }} />
    </AdminPage>
  );
}
