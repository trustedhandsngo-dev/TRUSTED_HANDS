import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ResourcePage } from '@/features/admin/ResourcePage';
import { Title } from '@/features/admin/cells';
import { useOptions, yesNo } from '@/features/admin/options';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { SelectField } from '@/components/forms/Fields';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { request } from '@/services/api';

const fields = [
  { name: 'name', label: 'Name', required: true, minLength: 2, maxLength: 80 },
  { name: 'slug', label: 'Web address name', type: 'slug', maxLength: 100, hint: 'Leave empty to create it from the name.' },
  { name: 'description', label: 'Description', type: 'textarea', maxLength: 600 },
  { name: 'image', label: 'Image', type: 'media', kind: 'image' },
  { name: 'active', label: 'Active', type: 'checkbox', default: true, hint: 'Inactive categories are hidden from visitors.' },
];

const columns = [
  { key: 'name', label: 'Category', render: (r) => <Title media={r.image ?? null} title={r.name} detail={r.description} sample={r.isSample} /> },
  { key: 'active', label: 'Status', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} /> },
];

/** Deleting a category that campaigns use requires choosing where those campaigns go. */
function DeleteCategory({ category, onClose, onDone }) {
  const [target, setTarget] = useState('');
  const options = useOptions('/categories/manage', { enabled: Boolean(category) }).filter((o) => o.value !== category?._id);
  const close = () => { setTarget(''); onClose(); };
  return (
    <ConfirmDialog open={Boolean(category)} onClose={close} title="Delete category?" confirmLabel="Delete" danger
      onConfirm={async () => {
        const response = await request({ method: 'delete', url: `/categories/manage/${category._id}`, params: target ? { reassignTo: target } : undefined });
        toast.success(response.message);
        onDone();
      }}
      message={(
        <div className="space-y-3">
          <p><strong>{category?.name}</strong> will be permanently deleted. If campaigns use it, choose the category to move them to.</p>
          <SelectField label="Move its campaigns to" placeholder="No move needed" options={options} registration={{ value: target, onChange: (e) => setTarget(e.target.value) }} />
        </div>
      )} />
  );
}

export default function CategoriesPage() {
  const { can } = useAuth();
  const [removing, setRemoving] = useState(null);
  const [version, setVersion] = useState(0);
  return (
    <>
      <ResourcePage refreshToken={version} title="Campaign categories" description="Use the arrows to set the order visitors see." endpoint="/categories/manage" noun="category" permission="campaigns.manage"
        columns={columns} fields={fields} orderable canDelete={false} filters={[{ name: 'active', label: 'Status', options: yesNo('Active', 'Inactive') }]}
        rowActions={(row) => can('campaigns.manage') && <Button variant="ghost" size="sm" className="text-danger" icon={Trash2} onClick={() => setRemoving(row)} aria-label={`Delete ${row.name}`}>Delete</Button>} />
      <DeleteCategory category={removing} onClose={() => setRemoving(null)} onDone={() => setVersion((v) => v + 1)} />
    </>
  );
}
