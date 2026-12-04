import { useState } from 'react';
import { DatabaseBackup, Download, FlaskConical, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Details, Panel } from '@/features/admin/AdminPage';
import { Async, EmptyState, Notice } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination } from '@/components/common/Pagination';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useAction } from '@/hooks/useAction';
import { useQueryState } from '@/hooks/useQueryState';
import { downloadFile } from '@/services/files';
import { readError, request } from '@/services/api';
import { dateTime, fileSize, titleCase } from '@/utils/format';

function Status() {
  const state = useApi('/settings/status');
  return (
    <Panel title="Service status">
      <Async state={state}>
        {({ email, storage, backups, environment }) => (
          <div className="space-y-3">
            {!email.configured && <Notice tone="warning" title="Email is not being delivered">No email service key is configured on the server. Messages are recorded as previews only.</Notice>}
            {!storage.persistent && <Notice tone="warning" title="Files are stored on this server">Local storage is lost if the hosting service replaces the disk. Configure Cloudinary or a persistent volume for production.</Notice>}
            <Details rows={[
              ['Email', `${email.mode}${email.sender ? ` · sender ${email.sender}` : ''}`],
              ['File storage', storage.driver === 'cloudinary' ? 'Cloudinary' : 'Local disk'],
              ['Scheduled backups', backups.scheduled ? `Daily at ${String(backups.hourUtc).padStart(2, '0')}:00 UTC, kept ${backups.retentionDays} days` : 'Off'],
              ['Environment', titleCase(environment)],
            ]} />
          </div>
        )}
      </Async>
    </Panel>
  );
}

function Backups() {
  const [values, update] = useQueryState();
  const state = useApi('/backups', { params: { page: values.page } });
  const { busy, run } = useAction();
  const [removing, setRemoving] = useState(null);
  const columns = [
    { key: 'createdAt', label: 'Created', render: (r) => <><p className="font-semibold">{dateTime(r.createdAt)}</p><p className="text-xs text-muted">{titleCase(r.trigger)}{r.createdBy?.name && ` · ${r.createdBy.name}`}</p></> },
    { key: 'fileSize', label: 'Size', render: (r) => fileSize(r.fileSize) },
    { key: 'status', label: 'Result', render: (r) => <><StatusBadge status={r.status === 'completed' ? 'Completed' : r.status === 'failed' ? 'failed' : 'Pending'}>{titleCase(r.status)}</StatusBadge>{r.error && <p className="mt-1 text-xs text-muted">{r.error}</p>}</> },
    { key: 'restoreTestedAt', label: 'Restore test', render: (r) => (r.restoreTestedAt ? `${r.restoreTestPassed ? 'Passed' : 'Failed'} ${dateTime(r.restoreTestedAt)}` : 'Not tested') },
  ];
  return (
    <Panel title="Database backups" actions={<Button size="sm" icon={DatabaseBackup} loading={busy === 'new'} disabled={Boolean(busy)} onClick={() => run('new', { method: 'post', url: '/backups', timeout: 300000 }, { onDone: state.reload })}>Back up now</Button>}>
      <p className="mb-4 text-sm text-muted">Backups are encrypted and hold database records only. Uploaded files must be backed up separately. Download copies and keep them somewhere other than this server.</p>
      <Async state={state} empty={<EmptyState title="No backups yet" />}>
        {(rows, meta) => (
          <>
            <DataTable caption="Backups" columns={columns} rows={rows} actions={(row) => (
              <>
                {row.status === 'completed' && <>
                  <Button variant="secondary" size="sm" icon={Download} onClick={() => downloadFile(`/backups/${row._id}/download`, row.fileName).catch((e) => toast.error(readError(e).message))} aria-label={`Download backup from ${dateTime(row.createdAt)}`}>Download</Button>
                  <Button variant="ghost" size="sm" icon={FlaskConical} loading={busy === row._id} disabled={Boolean(busy)} onClick={() => run(row._id, { method: 'post', url: `/backups/${row._id}/restore-test`, timeout: 300000 }, { onDone: state.reload })} aria-label={`Test restoring the backup from ${dateTime(row.createdAt)}`}>Test restore</Button>
                </>}
                <Button variant="ghost" size="sm" className="text-danger" icon={Trash2} onClick={() => setRemoving(row)} aria-label={`Delete backup from ${dateTime(row.createdAt)}`}>Delete</Button>
              </>
            )} />
            <Pagination meta={meta} onChange={(page) => update({ page, tab: 'system' })} />
          </>
        )}
      </Async>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title="Delete backup?" confirmLabel="Delete backup" danger message={<>The backup from {dateTime(removing?.createdAt)} will be permanently removed.</>}
        onConfirm={async () => { const response = await request({ method: 'delete', url: `/backups/${removing._id}` }); toast.success(response.message); state.reload(); }} />
    </Panel>
  );
}

export function SystemPanel() {
  const { can } = useAuth();
  return (
    <div className="space-y-5">
      <Status />
      {can('backups.manage') && <Backups />}
    </div>
  );
}
