import { useState } from 'react';
import { toast } from 'sonner';
import { Award, Download } from 'lucide-react';
import { useVolunteer } from '@/features/volunteers/useVolunteer';
import { downloadFile } from '@/services/files';
import { readError } from '@/services/api';
import { EmptyState } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { date } from '@/utils/format';

export default function CertificatesPage() {
  const { data } = useVolunteer();
  const [busy, setBusy] = useState('');
  const download = async (certificate) => {
    setBusy(certificate._id);
    try {
      await downloadFile(certificate.file.url, certificate.file.originalName);
    } catch (error) {
      toast.error(readError(error).message);
    } finally {
      setBusy('');
    }
  };
  const list = data.volunteer.certificates;
  return (
    <>
      <h2 className="mb-4 text-xl">Certificates</h2>
      {list.length === 0 ? <EmptyState title="No certificates yet" message="Certificates issued to you will appear here." /> : (
        <ul className="rule-list border-y border-line">
          {list.map((c) => (
            <li key={c._id} className="flex flex-wrap items-center gap-3 py-4">
              <Award className="size-7 shrink-0 text-secondary" aria-hidden="true" />
              <span className="min-w-0 flex-1"><strong className="block">{c.title}</strong><span className="text-sm text-muted">Issued {date(c.issuedAt ?? c.createdAt)}</span></span>
              {c.file && <Button size="sm" icon={Download} loading={busy === c._id} onClick={() => download(c)} aria-label={`Download ${c.title}`}>Download</Button>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
