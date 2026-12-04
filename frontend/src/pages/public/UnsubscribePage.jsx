import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { Notice } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { api, readError } from '@/services/api';

export default function UnsubscribePage() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const token = params.get('token');
  const [state, setState] = useState({ busy: false, done: '', error: '' });
  const run = async () => {
    setState({ busy: true, done: '', error: '' });
    try {
      const response = await api.post('/subscribers/unsubscribe', { id, token });
      setState({ busy: false, done: response.data.message, error: '' });
    } catch (error) {
      setState({ busy: false, done: '', error: readError(error).message });
    }
  };
  return (
    <>
      <PageHeader title="Unsubscribe" seo={{ noindex: true }} />
      <PageContainer narrow>
        {!id || !token ? <Notice tone="danger" title="This link is incomplete">Open the unsubscribe link from our email again.</Notice>
          : state.done ? <Notice tone="success" role="status">{state.done}</Notice> : (
            <>
              <p className="mb-5">Stop receiving our newsletter at this address?</p>
              {state.error && <Notice tone="danger" className="mb-4">{state.error}</Notice>}
              <Button onClick={run} loading={state.busy}>Unsubscribe me</Button>
            </>
          )}
      </PageContainer>
    </>
  );
}
