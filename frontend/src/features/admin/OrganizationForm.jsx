import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { Panel } from '@/features/admin/AdminPage';
import { AutoForm } from '@/features/admin/form/AutoForm';
import { Async, LoadingSkeleton } from '@/components/common/Feedback';
import { useApi } from '@/hooks/useApi';
import { request } from '@/services/api';
import { fetchOrganization } from '@/store/slices/organizationSlice';

/**
 * Edits one part of the organization profile. Only the listed fields are sent, so saving one tab
 * never overwrites another.
 */
export function OrganizationForm({ fields, intro }) {
  const state = useApi('/organization/manage');
  const dispatch = useDispatch();
  const [version, setVersion] = useState(0);
  const save = async (payload) => {
    const response = await request({ method: 'patch', url: '/organization/manage', data: payload });
    toast.success(response.message);
    state.setData(response.data);
    setVersion((v) => v + 1);
    dispatch(fetchOrganization());
  };
  return (
    <Panel className="max-w-3xl">
      <Async state={state} skeleton={<LoadingSkeleton count={8} />}>
        {(organization) => (
          <div className="space-y-4">
            {typeof intro === 'function' ? intro(organization) : intro}
            <AutoForm key={version} fields={fields} record={organization} onSubmit={save} submitLabel="Save changes" />
          </div>
        )}
      </Async>
    </Panel>
  );
}
