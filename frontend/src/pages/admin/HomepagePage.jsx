// import { useState } from 'react';
// import { Eye, EyeOff, MonitorPlay } from 'lucide-react';
// import { ResourcePage } from '@/features/admin/ResourcePage';
// import { Title } from '@/features/admin/cells';
// import { CONTENT_HINT, useCampaignSource, yesNo } from '@/features/admin/options';
// import { HomeSection } from '@/features/home/Sections';
// import { Async, EmptyState } from '@/components/common/Feedback';
// import { Button, ButtonLink } from '@/components/common/Button';
// import { Modal } from '@/components/common/Modal';
// import { StatusBadge } from '@/components/common/StatusBadge';
// import { useApi } from '@/hooks/useApi';
// import { useAuth } from '@/hooks/useAuth';
// import { SECTION_TYPES } from '@/constants';

// const TYPE_LABELS = {
//   hero: 'Opening banner', intro: 'Introduction', about: 'About us', stats: 'Impact figures', campaigns: 'Featured campaigns', steps: 'How it works',
//   impact: 'What a gift does', occasions: 'Celebrate by giving', stories: 'Success stories', events: 'Upcoming events', news: 'Latest news', gallery: 'Gallery preview',
//   volunteer: 'Volunteer invitation', testimonials: 'Testimonials', transparency: 'Transparency', cta: 'Call to action', social: 'Social links', newsletter: 'Newsletter sign-up', contact: 'Contact', custom: 'Custom section',
// };
// const EXPLAIN = {
//   stats: 'Figures come from Settings, under Impact figures.', events: 'Shows upcoming published events, or the ones you pick.', social: 'Links come from the Organization page.',
//   contact: 'Contact details come from the Organization page.', testimonials: 'Add one point per quote: the name, the quote as the text and a role as the short value. Only use words people have agreed to share.', occasions: 'Lists the occasions donors can choose.', hero: 'The panel beside it shows the first featured campaign.',
// };
// const WITH = {
//   eyebrow: ['hero', 'intro', 'about', 'volunteer', 'cta', 'custom', 'campaigns', 'events', 'news', 'stories', 'gallery', 'stats', 'steps', 'transparency', 'impact', 'occasions', 'testimonials', 'social', 'newsletter', 'contact'],
//   image: ['hero', 'intro', 'about', 'impact', 'occasions', 'volunteer', 'cta', 'custom'],
//   video: ['hero', 'volunteer', 'cta', 'custom'],
//   items: ['steps', 'impact', 'transparency', 'testimonials', 'volunteer', 'cta', 'custom'],
//   limit: ['campaigns', 'events', 'news', 'stories'],
// };
// const only = (list) => (values) => list.includes(values.type);

// function useSectionFields() {
//   const { can } = useAuth();
//   const campaigns = useCampaignSource();
//   const pickers = [
//     ['campaigns', 'Campaigns to show', campaigns],
//     ['events', 'Events to show', can('events.view') && '/events/manage'],
//     ['news', 'Articles to show', can('news.manage') && '/news/manage'],
//     ['stories', 'Stories to show', can('news.manage') && '/news/manage'],
//     ['gallery', 'Albums to show', can('gallery.manage') && '/gallery/manage'],
//   ].filter(([, , source]) => source);
//   return [
//     { name: 'type', label: 'Kind of section', type: 'select', required: true, options: SECTION_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] })), span: 2 },
//     { name: 'title', label: 'Heading', maxLength: 200, span: 2 },
//     { name: 'eyebrow', label: 'Short line above the heading', maxLength: 100, hint: 'Optional.', show: only(WITH.eyebrow), span: 2 },
//     { name: 'description', label: 'Text', type: 'textarea', maxLength: 1500, hint: CONTENT_HINT },
//     { name: 'image', label: 'Image', type: 'media', kind: 'image', show: only(WITH.image) },
//     { name: 'video', label: 'Video', type: 'media', kind: 'video', show: only(WITH.video), hint: 'Replaces the image when set.' },
//     ...pickers.map(([type, label, source]) => ({ name: 'featured', label, type: 'multirelation', source, show: only([type]), hint: 'Leave empty to show the latest automatically. Only published records appear.' })),
//     { name: 'limit', label: 'How many to show', type: 'number', min: 1, max: 12, step: 1, default: 3, show: only(WITH.limit) },
//     { name: 'items', label: 'Points', type: 'repeater', itemLabel: 'point', titleKey: 'title', max: 24, show: only(WITH.items), fields: [
//       { name: 'title', label: 'Title', required: true, maxLength: 150, span: 2 },
//       { name: 'description', label: 'Text', type: 'textarea', rows: 2, maxLength: 800 },
//       { name: 'value', label: 'Short value', maxLength: 60, hint: 'For example an amount.' },
//       { name: 'url', label: 'Link', type: 'link' },
//       { name: 'image', label: 'Image', type: 'media', kind: 'image' },
//     ] },
//     { name: 'buttons', label: 'Buttons', type: 'repeater', itemLabel: 'button', titleKey: 'label', max: 4, fields: [
//       { name: 'label', label: 'Button text', required: true, maxLength: 60 },
//       { name: 'url', label: 'Goes to', type: 'link', required: true, hint: 'A path such as /donate, or a full address.' },
//       { name: 'style', label: 'Style', type: 'select', options: [{ value: 'primary', label: 'Main' }, { value: 'secondary', label: 'Outlined' }], default: 'primary' },
//     ] },
//     { name: 'background', label: 'Background', type: 'select', options: [{ value: 'paper', label: 'Off-white' }, { value: 'white', label: 'White' }, { value: 'tint', label: 'Soft green' }, { value: 'dark', label: 'Deep green' }], default: 'paper' },
//     { name: 'enabled', label: 'Show on the homepage', type: 'checkbox', default: true },
//   ];
// }

// function Preview({ id }) {
//   const state = useApi(`/home/manage/${id}/preview`);
//   return (
//     <Async state={state} empty={<EmptyState title="Nothing to preview" />}>
//       {(section) => (
//         <>
//           <p className="mb-3 text-sm text-muted">{section.enabled ? 'This section is shown on the homepage.' : 'This section is switched off.'} Links inside the preview open the real pages.</p>
//           <div className="overflow-hidden rounded-brand border border-line bg-paper"><HomeSection section={section} heroCampaign={null} /></div>
//         </>
//       )}
//     </Async>
//   );
// }

// const columns = [
//   { key: 'title', label: 'Section', render: (r) => <Title title={r.title || TYPE_LABELS[r.type]} detail={[TYPE_LABELS[r.type], EXPLAIN[r.type]].filter(Boolean).join('. ')} /> },
//   { key: 'enabled', label: 'Status', render: (r) => <StatusBadge status={r.enabled ? 'Active' : 'Inactive'}>{r.enabled ? 'Shown' : 'Hidden'}</StatusBadge> },
// ];

// export default function HomepagePage() {
//   const fields = useSectionFields();
//   const [previewing, setPreviewing] = useState(null);
//   return (
//     <>
//       <ResourcePage title="Homepage" description="Add, edit, reorder and switch sections on or off." endpoint="/home/manage" noun="section" permission="content.manage"
//         columns={columns} fields={fields} orderable search filters={[{ name: 'enabled', label: 'Status', options: yesNo('Shown', 'Hidden') }]}
//         rowName={(r) => r.title || TYPE_LABELS[r.type]} actions={<ButtonLink to="/" variant="secondary">View the website</ButtonLink>}
//         rowActions={(row, { run, busy, reload }) => (
//           <>
//             <Button variant="ghost" size="sm" icon={MonitorPlay} onClick={() => setPreviewing(row)} aria-label={`Preview ${row.title || TYPE_LABELS[row.type]}`}>Preview</Button>
//             <Button variant="ghost" size="sm" icon={row.enabled ? EyeOff : Eye} disabled={Boolean(busy)} onClick={() => run(row._id, { method: 'patch', url: `/home/manage/${row._id}`, data: { enabled: !row.enabled } }, { onDone: reload, success: row.enabled ? 'Section hidden' : 'Section shown' })}>{row.enabled ? 'Hide' : 'Show'}</Button>
//           </>
//         )} />
//       <Modal open={Boolean(previewing)} onClose={() => setPreviewing(null)} title="Section preview" size="xl">{previewing && <Preview id={previewing._id} />}</Modal>
//     </>
//   );
// }


import { useState } from 'react';
import { Eye, EyeOff, MonitorPlay } from 'lucide-react';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { CONTENT_HINT, useCampaignSource, yesNo } from '@/features/admin/options';
import { HomeSection } from '@/features/home/Sections';
import { Async, EmptyState } from '@/components/common/Feedback';
import { Button, ButtonLink } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';
import { SECTION_TYPES } from '@/constants';

const TYPE_LABELS = {
  hero: 'Opening banner', intro: 'Introduction', about: 'About us', stats: 'Impact figures', campaigns: 'Featured campaigns', steps: 'How it works',
  impact: 'What a gift does', occasions: 'Celebrate by giving', stories: 'Success stories', events: 'Upcoming events', news: 'Latest news', gallery: 'Gallery preview',
  volunteer: 'Volunteer invitation', testimonials: 'Testimonials', reviews: 'Google reviews', registrations: 'Registrations (scrolling)', reels: 'Short videos (reels)', donors: 'Supporters wall', transparency: 'Transparency', cta: 'Call to action', social: 'Social links', newsletter: 'Newsletter sign-up', contact: 'Contact', custom: 'Custom section',
};
const EXPLAIN = {
  registrations: 'A slowly moving strip of your registrations and certificates, for example 12A, 80G, FSSAI or ISO. Add or remove them on the Organization page under Registrations, and tick Show on the website for each one.', reviews: 'Shows reviews with a rating summary and two buttons: one to read all reviews and one to share a review. Google reviews cannot be pulled in automatically, so copy the ones you want to show into the list below, and only use words people have posted publicly.', donors: 'Shows verified donors who did not choose privacy, with their name, total given and photo.', stats: 'Figures come from Settings, under Impact figures.', events: 'Shows upcoming published events, or the ones you pick.', social: 'Links come from the Organization page.',
  contact: 'Contact details come from the Organization page.', testimonials: 'Add one point per quote: the name, the quote as the text and a role as the short value. Only use words people have agreed to share.', occasions: 'Lists the occasions donors can choose.', reels: 'Add up to 5 vertical videos. They scroll sideways on the homepage.', hero: 'The panel beside it shows the first featured campaign.',
};
const WITH = {
  eyebrow: ['donors', 'reviews', 'registrations', 'reels', 'hero', 'intro', 'about', 'volunteer', 'cta', 'custom', 'campaigns', 'events', 'news', 'stories', 'gallery', 'stats', 'steps', 'transparency', 'impact', 'occasions', 'testimonials', 'social', 'newsletter', 'contact'],
  image: ['hero', 'intro', 'about', 'impact', 'occasions', 'volunteer', 'cta', 'custom'],
  video: ['hero', 'volunteer', 'cta', 'custom'],
  items: ['steps', 'impact', 'transparency', 'testimonials', 'volunteer', 'cta', 'custom'],
  limit: ['campaigns', 'events', 'news', 'stories', 'donors'],
};
const only = (list) => (values) => list.includes(values.type);

function useSectionFields() {
  const { can } = useAuth();
  const campaigns = useCampaignSource();
  const pickers = [
    ['campaigns', 'Campaigns to show', campaigns],
    ['events', 'Events to show', can('events.view') && '/events/manage'],
    ['news', 'Articles to show', can('news.manage') && '/news/manage'],
    ['stories', 'Stories to show', can('news.manage') && '/news/manage'],
    ['gallery', 'Albums to show', can('gallery.manage') && '/gallery/manage'],
  ].filter(([, , source]) => source);
  return [
    { name: 'type', label: 'Kind of section', type: 'select', required: true, options: SECTION_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] })), span: 2 },
    { name: 'title', label: 'Heading', maxLength: 200, span: 2 },
    { name: 'eyebrow', label: 'Short line above the heading', maxLength: 100, hint: 'Optional.', show: only(WITH.eyebrow), span: 2 },
    { name: 'description', label: 'Text', type: 'textarea', maxLength: 1500, hint: CONTENT_HINT },
    { name: 'image', label: 'Image', type: 'media', kind: 'image', show: only(WITH.image) },
    { name: 'video', label: 'Video', type: 'media', kind: 'video', show: only(WITH.video), hint: 'Replaces the image when set.' },
    ...pickers.map(([type, label, source]) => ({ name: 'featured', label, type: 'multirelation', source, show: only([type]), hint: 'Leave empty to show the latest automatically. Only published records appear.' })),
    { name: 'limit', label: 'How many to show', type: 'number', min: 1, max: 12, step: 1, default: 3, show: only(WITH.limit) },
    { name: 'sortBy', label: 'Order of supporters', type: 'select', omitEmpty: true, default: 'recent', show: only(['donors']), options: [{ value: 'recent', label: 'Most recent first' }, { value: 'top', label: 'Largest total first (top contributors)' }] },
    { name: 'items', label: 'Points', type: 'repeater', itemLabel: 'point', titleKey: 'title', max: 24, show: only(WITH.items), fields: [
      { name: 'title', label: 'Title', required: true, maxLength: 150, span: 2 },
      { name: 'description', label: 'Text', type: 'textarea', rows: 2, maxLength: 800 },
      { name: 'value', label: 'Short value', maxLength: 60, hint: 'For example an amount.' },
      { name: 'url', label: 'Link', type: 'link' },
      { name: 'image', label: 'Image', type: 'media', kind: 'image' },
    ] },
    { name: 'reviewsUrl', label: 'Link to read all reviews', type: 'link', default: 'https://www.google.com/search?q=trusted%20hands%20welfare%20society%20agartala%20reviews', show: only(['reviews']), hint: 'Usually your Google reviews page.', span: 2 },
    { name: 'reviewWriteUrl', label: 'Link to share a review', type: 'link', show: only(['reviews']), hint: 'Your Google "write a review" link. If empty, the link above is used.', span: 2 },
    { name: 'rating', label: 'Average rating (0 to 5)', type: 'number', min: 0, max: 5, step: 0.1, omitEmpty: true, show: only(['reviews']), hint: 'Optional. Shown above the reviews. Enter 0 to hide it.' },
    { name: 'reviewCount', label: 'Number of reviews', type: 'number', min: 0, step: 1, omitEmpty: true, show: only(['reviews']), hint: 'Optional.' },
    { name: 'items', label: 'Reviews to show', type: 'repeater', itemLabel: 'review', titleKey: 'title', max: 12, show: only(['reviews']), fields: [
      { name: 'title', label: 'Reviewer name', required: true, maxLength: 150 },
      { name: 'value', label: 'Stars', type: 'select', required: true, options: ['5', '4', '3', '2', '1'].map((v) => ({ value: v, label: `${v} stars` })), default: '5' },
      { name: 'description', label: 'Review', type: 'textarea', rows: 3, required: true, maxLength: 800, span: 2 },
    ] },
    { name: 'reels', label: 'Reels', type: 'repeater', itemLabel: 'reel', titleKey: 'title', max: 5, show: only(['reels']), fields: [
      { name: 'video', label: 'Video', type: 'media', kind: 'video', required: true, hint: 'Vertical (9:16) MP4 or WebM, under 50 MB.' },
      { name: 'cover', label: 'Cover image', type: 'media', kind: 'image', hint: 'Optional. Shown before the video loads.' },
      { name: 'title', label: 'Caption', maxLength: 150, span: 2 },
      { name: 'url', label: 'Link', type: 'link', hint: 'Optional. Adds a Learn more link.' },
    ] },
    { name: 'buttons', label: 'Buttons', type: 'repeater', itemLabel: 'button', titleKey: 'label', max: 4, fields: [
      { name: 'label', label: 'Button text', required: true, maxLength: 60 },
      { name: 'url', label: 'Goes to', type: 'link', required: true, hint: 'A path such as /donate, or a full address.' },
      { name: 'style', label: 'Style', type: 'select', options: [{ value: 'primary', label: 'Main' }, { value: 'secondary', label: 'Outlined' }], default: 'primary' },
    ] },
    { name: 'background', label: 'Background', type: 'select', options: [{ value: 'paper', label: 'Off-white' }, { value: 'white', label: 'White' }, { value: 'tint', label: 'Soft green' }, { value: 'dark', label: 'Deep green' }], default: 'paper' },
    { name: 'enabled', label: 'Show on the homepage', type: 'checkbox', default: true },
  ];
}

function Preview({ id }) {
  const state = useApi(`/home/manage/${id}/preview`);
  return (
    <Async state={state} empty={<EmptyState title="Nothing to preview" />}>
      {(section) => (
        <>
          <p className="mb-3 text-sm text-muted">{section.enabled ? 'This section is shown on the homepage.' : 'This section is switched off.'} Links inside the preview open the real pages.</p>
          <div className="overflow-hidden rounded-brand border border-line bg-paper"><HomeSection section={section} heroCampaign={null} /></div>
        </>
      )}
    </Async>
  );
}

const columns = [
  { key: 'title', label: 'Section', render: (r) => <Title title={r.title || TYPE_LABELS[r.type]} detail={[TYPE_LABELS[r.type], EXPLAIN[r.type]].filter(Boolean).join('. ')} /> },
  { key: 'enabled', label: 'Status', render: (r) => <StatusBadge status={r.enabled ? 'Active' : 'Inactive'}>{r.enabled ? 'Shown' : 'Hidden'}</StatusBadge> },
];

export default function HomepagePage() {
  const fields = useSectionFields();
  const [previewing, setPreviewing] = useState(null);
  return (
    <>
      <ResourcePage title="Homepage" description="Add, edit, reorder and switch sections on or off." endpoint="/home/manage" noun="section" permission="content.manage"
        columns={columns} fields={fields} orderable search filters={[{ name: 'enabled', label: 'Status', options: yesNo('Shown', 'Hidden') }]}
        rowName={(r) => r.title || TYPE_LABELS[r.type]} actions={<ButtonLink to="/" variant="secondary">View the website</ButtonLink>}
        rowActions={(row, { run, busy, reload }) => (
          <>
            <Button variant="ghost" size="sm" icon={MonitorPlay} onClick={() => setPreviewing(row)} aria-label={`Preview ${row.title || TYPE_LABELS[row.type]}`}>Preview</Button>
            <Button variant="ghost" size="sm" icon={row.enabled ? EyeOff : Eye} disabled={Boolean(busy)} onClick={() => run(row._id, { method: 'patch', url: `/home/manage/${row._id}`, data: { enabled: !row.enabled } }, { onDone: reload, success: row.enabled ? 'Section hidden' : 'Section shown' })}>{row.enabled ? 'Hide' : 'Show'}</Button>
          </>
        )} />
      <Modal open={Boolean(previewing)} onClose={() => setPreviewing(null)} title="Section preview" size="xl">{previewing && <Preview id={previewing._id} />}</Modal>
    </>
  );
}