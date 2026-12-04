import { useState } from 'react';
import { ClipboardCheck, Copy, ExternalLink, MessageSquare, Users } from 'lucide-react';
import { toast } from 'sonner';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { CONTENT_HINT, seoFields, useCampaignSource, useTaxonomy, yesNo } from '@/features/admin/options';
import { Button, ButtonLink } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Modal } from '@/components/common/Modal';
import { Async, EmptyState } from '@/components/common/Feedback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { request } from '@/services/api';
import { count, dateTime } from '@/utils/format';
import { EVENT_STATUS } from '@/constants';

/** Personal feedback links, for sharing by hand when email is not available. */
function FeedbackLinks({ event }) {
  const state = useApi(`/events/manage/${event._id}/feedback-links`);
  const copy = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error('Copying is not available. Select the link and copy it.');
    }
  };
  return (
    <Async state={state} empty={<EmptyState title="No confirmed registrations" />}>
      {(rows) => (
        <ul className="rule-list text-sm">
          {rows.map((row) => (
            <li key={row._id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1"><p className="font-semibold">{row.participantName}</p><input readOnly className="w-full bg-transparent text-xs text-muted" aria-label={`Feedback link for ${row.participantName}`} value={row.url} onFocus={(e) => e.target.select()} /></div>
              <Button variant="secondary" size="sm" icon={Copy} onClick={() => copy(row.url)} aria-label={`Copy link for ${row.participantName}`}>Copy</Button>
            </li>
          ))}
        </ul>
      )}
    </Async>
  );
}

const columns = [
  { key: 'title', label: 'Event', sort: 'title', render: (r) => <Title media={r.coverImage ?? null} title={r.title} detail={r.location} sample={r.isSample} /> },
  { key: 'startDate', label: 'Starts', sort: 'startDate', render: (r) => dateTime(r.startDate) },
  { key: 'registeredCount', label: 'Registered', render: (r) => `${count(r.registeredCount)}${r.capacity ? ` of ${count(r.capacity)}` : ''}` },
  { key: 'status', label: 'Status', render: (r) => <span className="flex flex-wrap gap-1"><StatusBadge status={r.published ? 'Published' : 'Draft'} /><StatusBadge status={r.status} /></span> },
];

export default function EventsAdminPage() {
  const categories = useTaxonomy('eventCategories');
  const campaignSource = useCampaignSource();
  const { can } = useAuth();
  const [links, setLinks] = useState(null);
  const [asking, setAsking] = useState(null);
  const fields = [
    { name: 'title', label: 'Title', required: true, minLength: 3, maxLength: 180, span: 2 },
    { name: 'slug', label: 'Web address name', type: 'slug', maxLength: 100, hint: 'Leave empty to create it from the title.' },
    { name: 'category', label: 'Category', type: 'select', options: categories, placeholder: 'No category', default: '' },
    { name: 'startDate', label: 'Starts', type: 'datetime', required: true },
    { name: 'endDate', label: 'Ends', type: 'datetime', required: true },
    { name: 'location', label: 'Venue', required: true, maxLength: 250 },
    { name: 'address', label: 'Address', maxLength: 500 },
    { name: 'mapLocation', label: 'Map link', type: 'url', span: 2 },
    { name: 'shortDescription', label: 'Short description', type: 'textarea', rows: 3, maxLength: 500 },
    { name: 'description', label: 'Full description', type: 'textarea', rows: 10, maxLength: 30000, hint: CONTENT_HINT },
    { name: 'campaign', label: 'Related campaign', type: 'relation', source: campaignSource },
    { type: 'section', name: '_registration', label: 'Registration' },
    { name: 'registrationEnabled', label: 'Accept registrations', type: 'checkbox', default: true },
    { name: 'capacity', label: 'Capacity', type: 'number', step: 1, max: 100000, default: 0, hint: 'Use 0 for no limit.' },
    { name: 'registrationDeadline', label: 'Registration closes', type: 'datetime' },
    { type: 'section', name: '_people', label: 'Speakers and pictures' },
    { name: 'speakers', label: 'Speakers', type: 'repeater', itemLabel: 'speaker', titleKey: 'name', max: 20, fields: [
      { name: 'name', label: 'Name', required: true, maxLength: 120 },
      { name: 'title', label: 'Role', maxLength: 150 },
      { name: 'bio', label: 'About', type: 'textarea', maxLength: 1000 },
      { name: 'photo', label: 'Photo', type: 'media', kind: 'image' },
    ] },
    { name: 'coverImage', label: 'Cover image', type: 'media', kind: 'image' },
    { name: 'gallery', label: 'Gallery', type: 'medialist', kind: 'visual' },
    { type: 'section', name: '_publish', label: 'Publishing', hint: 'Registered people are emailed when a published event is cancelled or its time or venue changes.' },
    { name: 'status', label: 'Status', type: 'select', options: EVENT_STATUS, default: 'Scheduled' },
    { name: 'cancellationReason', label: 'Reason for cancelling', type: 'textarea', rows: 2, maxLength: 600, show: (v) => v.status === 'Cancelled' },
    { name: 'published', label: 'Published', type: 'checkbox' },
    { name: 'featured', label: 'Feature this event', type: 'checkbox' },
    ...seoFields,
  ];
  return (
    <>
      <ResourcePage title="Events" description="Create events, manage registration and follow up afterwards." endpoint="/events/manage" noun="event" permission="events.manage"
        columns={columns} fields={fields} dated defaultSort="-startDate"
        filters={[{ name: 'status', label: 'Status', options: EVENT_STATUS }, { name: 'published', label: 'Visibility', options: yesNo('Published', 'Draft') }, { name: 'category', label: 'Category', options: categories }]}
        rowActions={(row) => {
          const started = new Date(row.startDate) <= new Date();
          return (
            <>
              {can('registrations.view') && <ButtonLink to={`/admin/event-registrations?event=${row._id}`} variant="ghost" size="sm" icon={Users} aria-label={`Registrations for ${row.title}`}>Registrations</ButtonLink>}
              {can('attendance.view') && <ButtonLink to={`/admin/attendance?event=${row._id}`} variant="ghost" size="sm" icon={ClipboardCheck} aria-label={`Volunteer attendance for ${row.title}`}>Attendance</ButtonLink>}
              {started && can('events.manage') && <Button variant="ghost" size="sm" icon={MessageSquare} onClick={() => setAsking(row)} aria-label={`Request feedback for ${row.title}`}>Ask feedback</Button>}
              {started && can('registrations.manage') && <Button variant="ghost" size="sm" icon={Copy} onClick={() => setLinks(row)} aria-label={`Feedback links for ${row.title}`}>Links</Button>}
              {row.published && <ButtonLink to={`/events/${row.slug}`} variant="ghost" size="sm" icon={ExternalLink} aria-label={`View ${row.title}`}>View</ButtonLink>}
            </>
          );
        }} />
      <Modal open={Boolean(links)} onClose={() => setLinks(null)} title="Feedback links" description={links?.title} size="lg">{links && <FeedbackLinks event={links} />}</Modal>
      <ConfirmDialog open={Boolean(asking)} onClose={() => setAsking(null)} title="Ask for feedback?" confirmLabel="Send requests"
        message={<>Everyone with a confirmed registration for <strong>{asking?.title}</strong> will be sent a personal feedback link.</>}
        onConfirm={async () => { const response = await request({ method: 'post', url: `/events/manage/${asking._id}/request-feedback`, timeout: 120000 }); toast.success(response.message); }} />
    </>
  );
}
