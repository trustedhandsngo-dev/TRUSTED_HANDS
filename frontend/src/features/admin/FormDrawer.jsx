import { Modal } from '@/components/common/Modal';
import { Async, LoadingSkeleton } from '@/components/common/Feedback';
import { useApi } from '@/hooks/useApi';
import { request } from '@/services/api';
import { toast } from 'sonner';
import { AutoForm } from './form/AutoForm';

function Editor({ endpoint, id, fields, onSaved, onClose, submitLabel, prepare, transform, intro }) {
  const state = useApi(id ? `${endpoint}/${id}` : null);
  const save = async (payload) => {
    const body = transform ? transform(payload, state.data) : payload;
    const response = await request({ method: id ? 'patch' : 'post', url: id ? `${endpoint}/${id}` : endpoint, data: body, timeout: 120000 });
    toast.success(response.message);
    onSaved(response.data);
    onClose();
  };
  const form = (loaded) => {
    const record = loaded && prepare ? prepare(loaded) : loaded;
    const list = typeof fields === 'function' ? fields(record, Boolean(id)) : fields;
    return <>{typeof intro === 'function' ? intro(record) : intro}<AutoForm key={id ?? 'new'} fields={list} record={record} onSubmit={save} onCancel={onClose} submitLabel={submitLabel ?? (id ? 'Save changes' : 'Create')} /></>;
  };
  if (!id) return form(undefined);
  return <Async state={state} skeleton={<LoadingSkeleton count={8} />}>{form}</Async>;
}

/** Create or edit one record in a side panel. Editing always loads the full record first. */
export function FormDrawer({ open, onClose, title, ...props }) {
  return (
    <Modal open={open} onClose={onClose} title={title} side="right" size="lg" dismissible={false}>
      {open && <Editor onClose={onClose} {...props} />}
    </Modal>
  );
}
