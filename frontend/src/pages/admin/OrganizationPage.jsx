import { AdminPage, Tabs } from '@/features/admin/AdminPage';
import { OrganizationForm } from '@/features/admin/OrganizationForm';
import { CONTENT_HINT } from '@/features/admin/options';
import { Notice } from '@/components/common/Feedback';
import { useAuth } from '@/hooks/useAuth';
import { useQueryState } from '@/hooks/useQueryState';

const social = ['facebook', 'instagram', 'x', 'youtube', 'linkedin', 'whatsapp'];
const SOCIAL_LABELS = { facebook: 'Facebook', instagram: 'Instagram', x: 'X', youtube: 'YouTube', linkedin: 'LinkedIn', whatsapp: 'WhatsApp link' };

const SECTIONS = {
  identity: { label: 'Identity', permission: 'organization.manage', fields: [
    { name: 'name', label: 'Organization name', required: true, minLength: 2, maxLength: 150, span: 2 },
    { name: 'websiteName', label: 'Website name', maxLength: 150, hint: 'Shown in the header. The organization name is used when empty.' },
    { name: 'tagline', label: 'Tagline', maxLength: 250 },
    { name: 'description', label: 'Short description', type: 'textarea', rows: 3, maxLength: 600 },
    { name: 'isSample', label: 'This is demonstration content', type: 'checkbox', hint: 'Shows a sample-content banner on the website. Clear it only after replacing every sample detail with your own.' },
  ] },
  contact: { label: 'Contact', permission: 'organization.manage', fields: [
    { name: 'address', label: 'Address', type: 'textarea', rows: 3, maxLength: 500 },
    { name: 'phone', label: 'Phone', maxLength: 30 },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'emergencyContact', label: 'Emergency contact', maxLength: 60 },
    { name: 'officeHours', label: 'Office hours', maxLength: 200 },
    { name: 'mapEmbedUrl', label: 'Google Maps embed address', type: 'url', span: 2, maxLength: 1000, hint: 'In Google Maps choose Share, then Embed a map, and paste only the address inside src="…".' },
    { name: 'mapLink', label: 'Map link', type: 'url', span: 2 },
    { name: 'social', label: 'Social media', type: 'group', fields: social.map((key) => ({ name: key, label: SOCIAL_LABELS[key], type: 'url' })) },
  ] },
  branding: { label: 'Branding', permission: 'organization.manage', fields: [
    { name: 'logo', label: 'Logo', type: 'media', kind: 'image' },
    { name: 'footerLogo', label: 'Footer logo', type: 'media', kind: 'image' },
    { name: 'favicon', label: 'Browser tab icon', type: 'media', kind: 'image', hint: 'A square PNG works best.' },
    { name: 'colors', label: 'Brand colours', type: 'group', fields: [
      { name: 'primary', label: 'Primary', type: 'color', required: true, hint: 'Headers and main buttons. Choose a deep shade.' },
      { name: 'secondary', label: 'Secondary', type: 'color', required: true, hint: 'Links and progress.' },
      { name: 'accent', label: 'Accent', type: 'color', required: true, hint: 'Donate buttons and highlights.' },
    ] },
    { name: 'footerText', label: 'Footer text', type: 'textarea', rows: 3, maxLength: 800 },
    { name: 'copyrightText', label: 'Copyright line', maxLength: 250, span: 2 },
  ] },
  registrations: { label: 'Registrations', permission: 'organization.manage', intro: <Notice tone="warning">Enter only registrations your organization actually holds. Entries appear publicly only when marked visible.</Notice>, fields: [
    { name: 'registrations', label: 'Registrations and certificates', type: 'repeater', itemLabel: 'registration', titleKey: 'label', max: 30, fields: [
      { name: 'label', label: 'Name', required: true, maxLength: 120, hint: 'For example: Trust registration.' },
      { name: 'number', label: 'Number', maxLength: 120 },
      { name: 'notes', label: 'Notes', maxLength: 300, span: 2 },
      { name: 'document', label: 'Public document', type: 'media', kind: 'attachment', hint: 'This file is public.' },
      { name: 'visible', label: 'Show on the website', type: 'checkbox' },
    ] },
  ] },
  payments: { label: 'Donation details', permission: 'finance.settings', intro: <Notice>Donors see these on the donate page. Never enter banking passwords, UPI PINs or card details.</Notice>, fields: [
    { name: 'donation', label: 'How people can give', type: 'group', fields: [
      { name: 'upiId', label: 'UPI ID', maxLength: 100, hint: 'For example name@bank. Leave empty to hide UPI.' },
      { name: 'upiName', label: 'UPI account name', maxLength: 150 },
      { name: 'upiQr', label: 'UPI QR image', type: 'media', kind: 'image' },
      { name: 'bank', label: 'Bank transfer', type: 'group', fields: [
        { name: 'accountHolder', label: 'Account holder', maxLength: 150 },
        { name: 'bankName', label: 'Bank', maxLength: 150 },
        { name: 'accountNumber', label: 'Account number', maxLength: 34, hint: 'Leave empty to hide bank transfer.' },
        { name: 'ifsc', label: 'IFSC', maxLength: 11 },
        { name: 'branch', label: 'Branch', maxLength: 150 },
        { name: 'accountType', label: 'Account type', maxLength: 40 },
      ] },
      { name: 'instructions', label: 'Instructions for donors', type: 'textarea', maxLength: 3000, hint: CONTENT_HINT },
      { name: 'minimumAmount', label: 'Smallest donation (₹)', type: 'number', required: true, min: 1 },
      { name: 'suggestedAmounts', label: 'Suggested amounts (₹)', type: 'tags', hint: 'Up to eight numbers separated by commas.' },
    ] },
  ] },
  receipts: { label: 'Receipts and 80G', permission: 'finance.settings', intro: <Notice tone="warning">Turn on 80G wording only if your organization holds a valid approval. Receipts already issued keep the details they were issued with.</Notice>, fields: [
    { name: 'tax', label: '80G tax statement', type: 'group', fields: [
      { name: 'enabled80G', label: 'Show 80G wording', type: 'checkbox' },
      { name: 'approvalNumber', label: 'Approval number', maxLength: 120 },
      { name: 'statement', label: 'Statement', type: 'textarea', maxLength: 1500 },
    ] },
    { name: 'receipt', label: 'Receipts', type: 'group', fields: [
      { name: 'prefix', label: 'Receipt number prefix', required: true, maxLength: 12 },
      { name: 'signatoryName', label: 'Signatory name', maxLength: 120 },
      { name: 'signatoryTitle', label: 'Signatory title', maxLength: 120 },
      { name: 'signature', label: 'Signature image', type: 'media', kind: 'image', hint: 'Receipts use the official signature built into the website. This image is used only if that file is missing.' },
      { name: 'footerNote', label: 'Footer note', type: 'textarea', rows: 2, maxLength: 600 },
    ] },
  ] },
};

export default function OrganizationPage() {
  const { can } = useAuth();
  const [values, update] = useQueryState();
  const available = Object.entries(SECTIONS).filter(([, s]) => can(s.permission));
  const tab = available.some(([key]) => key === values.tab) ? values.tab : available[0][0];
  const section = SECTIONS[tab];
  return (
    <AdminPage title="Organization" description="Identity, contact details, branding and giving information used across the website.">
      <Tabs label="Organization sections" value={tab} onChange={(next) => update({ tab: next })} tabs={available.map(([key, s]) => [key, s.label])} />
      <OrganizationForm key={tab} fields={section.fields} intro={section.intro} />
    </AdminPage>
  );
}
