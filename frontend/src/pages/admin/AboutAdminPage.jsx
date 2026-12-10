import { AdminPage } from '@/features/admin/AdminPage';
import { OrganizationForm } from '@/features/admin/OrganizationForm';
import { CONTENT_HINT } from '@/features/admin/options';
import { ButtonLink } from '@/components/common/Button';

const titled = (name, label, itemLabel, max, extra = []) => ({
  name, label, type: 'repeater', itemLabel, titleKey: 'title', max,
  fields: [{ name: 'title', label: 'Title', required: true, maxLength: 150, span: 2 }, ...extra, { name: 'description', label: 'Description', type: 'textarea', rows: 2, maxLength: 600 }],
});
const year = { name: 'year', label: 'Year', maxLength: 10 };

const fields = [
  { name: 'introduction', label: 'Introduction', type: 'textarea', rows: 6, maxLength: 5000, hint: CONTENT_HINT },
  { name: 'history', label: 'Our story', type: 'textarea', rows: 8, maxLength: 8000, hint: CONTENT_HINT },
  { name: 'mission', label: 'Mission', type: 'textarea', maxLength: 2000 },
  { name: 'vision', label: 'Vision', type: 'textarea', maxLength: 2000 },
  titled('values', 'Values', 'value', 30),
  { name: 'objectives', label: 'Objectives', type: 'lines', rows: 6 },
  { name: 'approach', label: 'Our approach', type: 'textarea', rows: 6, maxLength: 5000, hint: CONTENT_HINT },
  titled('areasOfWork', 'Areas of work', 'area', 40),
  { name: 'founder', label: 'Chairman or lead message', type: 'group', fields: [
    { name: 'name', label: 'Name', maxLength: 120 },
    { name: 'designation', label: 'Designation', maxLength: 120 },
    { name: 'photo', label: 'Photograph', type: 'media', kind: 'image' },
    { name: 'message', label: 'Message', type: 'textarea', rows: 6, maxLength: 5000 },
    { name: 'biography', label: 'Biography', type: 'textarea', maxLength: 3000 },
  ] },
  titled('structure', 'Organization structure', 'level', 40),
  titled('achievements', 'Achievements', 'achievement', 60, [year]),
  titled('awards', 'Awards and recognition', 'award', 60, [year, { name: 'image', label: 'Image', type: 'media', kind: 'image' }]),
  { name: 'photos', label: 'Photographs', type: 'medialist', kind: 'image' },
];

export default function AboutAdminPage() {
  return (
    <AdminPage title="About page" description="Sections left empty are not shown. Team members are managed under Team."
      actions={<ButtonLink to="/about" variant="secondary">View the page</ButtonLink>}>
      <OrganizationForm fields={fields} intro={<p className="text-sm text-muted">Describe only real work and real recognition.</p>} />
    </AdminPage>
  );
}
