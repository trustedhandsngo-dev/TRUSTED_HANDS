import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { AdminPage, Panel, Tabs } from '@/features/admin/AdminPage';
import { AutoForm } from '@/features/admin/form/AutoForm';
import { SystemPanel } from '@/features/admin/SystemPanel';
import { Async, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { ButtonLink } from '@/components/common/Button';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';
import { request } from '@/services/api';
import { fetchSettings } from '@/store/slices/settingsSlice';

const links = (name, label) => ({
  name, label, type: 'repeater', itemLabel: 'link', titleKey: 'label', max: 20, fields: [
    { name: 'label', label: 'Text', required: true, maxLength: 60 },
    { name: 'url', label: 'Address', type: 'link', required: true },
    { name: 'visible', label: 'Show', type: 'checkbox', default: true },
  ],
});
const taxonomy = (name, label) => ({ name, label, type: 'lines', rows: 6, required: true, span: 1 });
const SOURCES = [
  ['manual', 'Typed value'], ['donationTotal', 'Verified donation total'], ['donors', 'Donors with verified gifts'], ['beneficiaries', 'Beneficiaries across campaigns'],
  ['volunteers', 'Active volunteers'], ['activeCampaigns', 'Active campaigns'], ['completedCampaigns', 'Completed campaigns'], ['eventsHeld', 'Events held'],
].map(([value, label]) => ({ value, label }));

/** A stored image setting holds only an id; the picker needs a media object to show it. */
const asMedia = (id) => (id ? { _id: id, url: `/api/v1/media/${id}/content`, resourceType: 'image', visibility: 'public', originalName: 'Selected image' } : null);

const FORMS = {
  seo: {
    label: 'Search and sharing', permission: 'settings.manage', intro: 'Defaults used when a page has no title, description or image of its own.',
    prepare: (value) => ({ ...value, defaultImage: asMedia(value.defaultImage) }),
    fields: [
      { name: 'titleSuffix', label: 'Text added after page titles', maxLength: 80, span: 2 },
      { name: 'defaultDescription', label: 'Default description', type: 'textarea', rows: 3, maxLength: 320 },
      { name: 'defaultImage', label: 'Default sharing image', type: 'media', kind: 'image', hint: 'About 1200 by 630 pixels works well.' },
      { name: 'indexingEnabled', label: 'Allow search engines to list the website', type: 'checkbox', hint: 'Keep this off while the website contains sample content.' },
    ],
  },
  navigation: {
    label: 'Menus', permission: 'content.manage', intro: 'Links in the header, footer and legal row. Addresses beginning with / stay on this website.',
    fields: [links('header', 'Header menu'), links('footer', 'Footer menu'), links('legal', 'Legal links')],
  },
  impact: {
    label: 'Impact figures', permission: 'content.manage', intro: 'Shown in the homepage figures section. Calculated figures come from verified records.',
    fields: [
      { name: 'isSample', label: 'These are placeholder figures', type: 'checkbox', hint: 'Shows a sample label. Clear it only when every typed value is true.' },
      { name: 'items', label: 'Figures', type: 'repeater', itemLabel: 'figure', titleKey: 'label', max: 12, fields: [
        { name: 'label', label: 'Label', required: true, maxLength: 80 },
        { name: 'source', label: 'Where the number comes from', type: 'select', options: SOURCES, default: 'manual' },
        { name: 'value', label: 'Typed value', type: 'number', required: true, default: 0, hint: 'Ignored for calculated figures.' },
        { name: 'prefix', label: 'Before the number', maxLength: 8 },
        { name: 'suffix', label: 'After the number', maxLength: 12 },
        { name: 'visible', label: 'Show', type: 'checkbox', default: true },
      ] },
    ],
  },
  taxonomies: {
    label: 'Lists', permission: 'settings.manage', intro: 'Choices offered in forms, one per line. Removing a choice does not change existing records.',
    fields: [
      taxonomy('donationPurposes', 'Donation purposes'), taxonomy('newsCategories', 'News categories'), taxonomy('eventCategories', 'Event categories'),
      taxonomy('galleryCategories', 'Gallery categories'), taxonomy('libraryCategories', 'Library categories'), taxonomy('workingAreas', 'Volunteer working areas'),
    ],
  },
  notifications: {
    label: 'Notifications', permission: 'settings.manage', intro: 'Alerts also go to staff who have enabled them on their account.',
    fields: [
      { name: 'adminEmails', label: 'Additional alert addresses', type: 'tags', hint: 'Up to ten email addresses separated by commas.' },
      { name: 'donationAlerts', label: 'Alert on new donations', type: 'checkbox' },
      { name: 'applicationAlerts', label: 'Alert on new volunteer applications', type: 'checkbox' },
      { name: 'inquiryAlerts', label: 'Alert on new inquiries', type: 'checkbox' },
    ],
  },
  security: {
    label: 'Security', permission: 'security.manage', intro: 'Applies to every account. Turn on two-factor authentication for yourself before requiring it of staff.',
    fields: [
      { name: 'requireStaff2FA', label: 'Require two-factor authentication for staff', type: 'checkbox' },
      { name: 'maxFailedLogins', label: 'Failed sign-ins before locking', type: 'number', required: true, min: 3, max: 20, step: 1 },
      { name: 'lockMinutes', label: 'Lock duration in minutes', type: 'number', required: true, min: 1, max: 1440, step: 1 },
    ],
  },
};

function SettingForm({ settingKey }) {
  const config = FORMS[settingKey];
  const state = useApi(`/settings/manage/${settingKey}`);
  const dispatch = useDispatch();
  const [version, setVersion] = useState(0);
  const save = async (payload) => {
    const response = await request({ method: 'put', url: `/settings/manage/${settingKey}`, data: payload });
    toast.success(response.message);
    state.setData(response.data);
    setVersion((v) => v + 1);
    dispatch(fetchSettings());
  };
  return (
    <Panel title={config.label} className="max-w-3xl">
      <p className="mb-4 text-sm text-muted">{config.intro}</p>
      <Async state={state} skeleton={<LoadingSkeleton count={6} />}>
        {(value) => <AutoForm key={version} fields={config.fields} record={config.prepare ? config.prepare(value) : value} onSubmit={save} submitLabel="Save settings" />}
      </Async>
    </Panel>
  );
}

const ELSEWHERE = [
  ['organization.manage', '/admin/organization', 'Organization and branding'],
  ['finance.settings', '/admin/organization?tab=payments', 'UPI, bank and donation instructions'],
  ['finance.settings', '/admin/organization?tab=receipts', 'Receipts and 80G'],
  ['content.manage', '/admin/homepage', 'Homepage sections'],
  ['content.manage', '/admin/pages', 'Legal pages and FAQ'],
];

export default function SettingsPage() {
  const { can } = useAuth();
  const [values, update] = useQueryState();
  const tabs = Object.entries(FORMS).filter(([, f]) => can(f.permission)).map(([key, f]) => [key, f.label]);
  if (can('settings.manage', 'backups.manage')) tabs.push(['system', 'System and backups']);
  const tab = tabs.some(([key]) => key === values.tab) ? values.tab : tabs[0]?.[0];
  const elsewhere = ELSEWHERE.filter(([permission]) => can(permission));
  return (
    <AdminPage title="Settings" description="Website-wide choices. Passwords and API keys are set on the server and are never shown here.">
      {elsewhere.length > 0 && (
        <nav aria-label="Related settings" className="mb-5 flex flex-wrap gap-2">
          {elsewhere.map(([, to, label]) => <ButtonLink key={to} to={to} variant="secondary" size="sm">{label}</ButtonLink>)}
        </nav>
      )}
      {tab ? (
        <>
          <Tabs label="Settings sections" value={tab} onChange={(next) => update({ tab: next, page: '' })} tabs={tabs} />
          {tab === 'system' ? <SystemPanel /> : <SettingForm key={tab} settingKey={tab} />}
        </>
      ) : <Notice>Use the links above for the settings your role can change.</Notice>}
    </AdminPage>
  );
}
