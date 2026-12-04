import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/hooks/useAuth';
import { downloadFile } from '@/services/files';
import { readError } from '@/services/api';

const REPORT_PERMISSION = {
  donations: 'reports.donations', campaigns: 'reports.campaigns', volunteers: 'reports.volunteers', applications: 'reports.volunteers', participation: 'reports.volunteers',
  attendance: 'reports.volunteers', events: 'reports.events', registrations: 'reports.events', inquiries: 'reports.inquiries', subscribers: 'subscribers.manage',
};
const FORMATS = [['csv', 'CSV'], ['xlsx', 'Excel'], ['pdf', 'PDF']];

/** Downloads a report using the filters currently applied to a list. Hidden without permission. */
export function ExportButtons({ report, filters = {}, force = false }) {
  const { can } = useAuth();
  const [busy, setBusy] = useState('');
  const permission = REPORT_PERMISSION[report] ?? 'reports.donations';
  if (!force && !can(permission)) return null;
  const params = Object.fromEntries(Object.entries(filters).filter(([key, value]) => value && !['page', 'sort', 'tab', 'range'].includes(key)));
  const download = async (format) => {
    setBusy(format);
    try {
      await downloadFile(`/reports/${report}/export`, `${report}.${format}`, { ...params, format });
    } catch (error) {
      toast.error(readError(error).message);
    } finally {
      setBusy('');
    }
  };
  return (
    <div role="group" aria-label="Export" className="flex flex-wrap gap-2">
      {FORMATS.map(([format, label]) => <Button key={format} variant="secondary" size="sm" icon={Download} loading={busy === format} disabled={Boolean(busy)} onClick={() => download(format)}>{label}</Button>)}
    </div>
  );
}
