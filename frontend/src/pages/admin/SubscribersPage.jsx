import { useState } from 'react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { ExportButtons } from '@/features/admin/ExportButtons';
import { Button } from '@/components/common/Button';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';
import { useAction } from '@/hooks/useAction';
import { useQueryState } from '@/hooks/useQueryState';
import { date, titleCase } from '@/utils/format';

const columns = [
  { key: 'email', label: 'Email', render: (r) => <span className="font-semibold break-all">{r.email} <SampleBadge show={Boolean(r.isSample)} /></span> },
  { key: 'name', label: 'Name', render: (r) => r.name || '—' },
  { key: 'consentAt', label: 'Subscribed', render: (r) => date(r.consentAt ?? r.createdAt) },
  { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status === 'subscribed' ? 'Active' : 'Inactive'}>{titleCase(r.status)}</StatusBadge> },
];

export default function SubscribersPage() {
  const [values] = useQueryState();
  const { busy, run } = useAction();
  const [version, setVersion] = useState(0);
  return (
    <ResourcePage title="Newsletter subscribers" description="People who gave consent to receive updates. Respect unsubscribe requests." endpoint="/subscribers/manage" noun="subscriber" columns={columns} dated refreshToken={version}
      actions={<ExportButtons report="subscribers" filters={values} />} rowName={(r) => r.email}
      filters={[{ name: 'status', label: 'Status', options: [{ value: 'subscribed', label: 'Subscribed' }, { value: 'unsubscribed', label: 'Unsubscribed' }] }]}
      rowActions={(row) => row.status === 'subscribed' && (
        <Button variant="secondary" size="sm" loading={busy === row._id} disabled={Boolean(busy)} aria-label={`Unsubscribe ${row.email}`}
          onClick={() => run(row._id, { method: 'patch', url: `/subscribers/manage/${row._id}`, data: { status: 'unsubscribed' } }, { onDone: () => setVersion((v) => v + 1) })}>Unsubscribe</Button>
      )} />
  );
}
