import { act, renderHook, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, useLocation } from 'react-router';
import { toast } from 'sonner';
import { describe, expect, it, vi } from 'vitest';
import { useApi } from '@/hooks/useApi';
import { useAction } from '@/hooks/useAction';
import { useQueryState } from '@/hooks/useQueryState';
import { useAuth } from '@/hooks/useAuth';
import { useMeta } from '@/hooks/useMeta';
import { createStore } from '@/store';
import { mockApi, ok, refused, signedIn } from '../helpers';

describe('useApi', () => {
  it('loads, reloads and keeps the old results meanwhile', async () => {
    let version = 0;
    mockApi(() => ok(`version ${(version += 1)}`, { meta: { total: 1 } }));
    const { result } = renderHook(() => useApi('/things'));
    expect(result.current).toMatchObject({ data: null, loading: true });
    await waitFor(() => expect(result.current.data).toBe('version 1'));
    expect(result.current.meta).toEqual({ total: 1 });
    act(() => result.current.reload());
    expect(result.current.data).toBe('version 1');
    await waitFor(() => expect(result.current.data).toBe('version 2'));
  });

  it('never shows one endpoint’s results under another', async () => {
    mockApi((call) => ok(call.url));
    const { result, rerender } = renderHook(({ url }) => useApi(url), { initialProps: { url: '/first' } });
    await waitFor(() => expect(result.current.data).toBe('/first'));
    rerender({ url: '/second' });
    expect(result.current.data).toBeNull();
    await waitFor(() => expect(result.current.data).toBe('/second'));
  });

  it('reports failures and stays idle when disabled', async () => {
    const calls = mockApi(() => refused(404, 'Not found'));
    const { result } = renderHook(() => useApi('/missing'));
    await waitFor(() => expect(result.current.error).toMatchObject({ status: 404, message: 'Not found' }));
    const before = calls.length;
    const idle = renderHook(() => useApi('/never', { enabled: false }));
    expect(idle.result.current).toMatchObject({ data: null, loading: false, error: null });
    expect(calls).toHaveLength(before);
  });
});

describe('useAction', () => {
  it('ignores a second action while one is in flight', async () => {
    let release;
    const calls = mockApi(() => new Promise((resolve) => { release = () => resolve(ok({ id: 1 })); }));
    const success = vi.spyOn(toast, 'success').mockImplementation(() => {});
    const onDone = vi.fn();
    const { result } = renderHook(() => useAction());
    let first;
    let second;
    act(() => {
      first = result.current.run('save', { method: 'post', url: '/x' }, { onDone });
      second = result.current.run('save', { method: 'post', url: '/x' }, { onDone });
    });
    await expect(second).resolves.toBeNull();
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(result.current.busy).toBe('save');
    await act(async () => { release(); await first; });
    expect(onDone).toHaveBeenCalledWith({ id: 1 });
    expect(success).toHaveBeenCalledWith('Done');
    expect(result.current.busy).toBe('');
  });

  it('reports a refusal and becomes usable again', async () => {
    mockApi(() => refused(403, 'Not allowed'));
    const failed = vi.spyOn(toast, 'error').mockImplementation(() => {});
    const { result } = renderHook(() => useAction());
    await act(async () => { await result.current.run('delete', { method: 'delete', url: '/x' }); });
    expect(failed).toHaveBeenCalledWith('Not allowed', expect.anything());
    expect(result.current.busy).toBe('');
  });
});

describe('useQueryState', () => {
  const wrapper = ({ children }) => <MemoryRouter initialEntries={['/list?page=3&status=Verified']}>{children}</MemoryRouter>;
  const use = () => ({ query: useQueryState(), search: useLocation().search });

  it('returns to the first page when a filter changes, but not when paging', () => {
    const { result } = renderHook(use, { wrapper });
    expect(result.current.query[0]).toEqual({ page: '3', status: 'Verified' });
    act(() => result.current.query[1]({ page: 4 }));
    expect(result.current.search).toBe('?page=4&status=Verified');
    act(() => result.current.query[1]({ search: 'asha' }));
    expect(result.current.search).toBe('?status=Verified&search=asha');
    act(() => result.current.query[1]({ status: '' }));
    expect(result.current.search).toBe('?search=asha');
    act(() => result.current.query[2]());
    expect(result.current.search).toBe('');
  });
});

describe('useAuth', () => {
  const permissionsOf = (user) => {
    const store = createStore({ auth: signedIn(user) });
    return renderHook(() => useAuth(), { wrapper: ({ children }) => <Provider store={store}>{children}</Provider> }).result.current;
  };

  it('checks the permissions held by the signed-in user', () => {
    const staff = permissionsOf({ userType: 'staff', permissions: ['news.manage'] });
    expect(staff.can('news.manage', 'gallery.manage')).toBe(true);
    expect(staff.can('users.manage')).toBe(false);
    expect(staff.isStaff).toBe(true);
    expect(permissionsOf({ userType: 'staff', permissions: ['*'] }).can('users.manage')).toBe(true);
  });
});

describe('useMeta', () => {
  it('sets the title, description, canonical address, social tags and structured data', () => {
    const meta = { title: 'About us', description: 'Who we are', path: '/about', jsonLd: { '@type': 'Organization', name: '</script>' } };
    const { unmount, rerender } = renderHook((props) => useMeta(props), { initialProps: meta });
    expect(document.title).toBe('About us');
    expect(document.querySelector('meta[name="description"]').content).toBe('Who we are');
    expect(document.querySelector('link[rel="canonical"]').href).toMatch(/\/about$/);
    expect(document.querySelector('meta[name="robots"]').content).toBe('index, follow');
    const script = document.querySelector('script[type="application/ld+json"]');
    expect(script.textContent).not.toContain('</script>');
    expect(JSON.parse(script.textContent).name).toBe('</script>');

    rerender({ title: 'Private', path: '/x', noindex: true });
    expect(document.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow');
    expect(document.querySelector('meta[name="description"]')).toBeNull();
    unmount();
    expect(document.querySelector('script[type="application/ld+json"]')).toBeNull();
  });
});
