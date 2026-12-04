/** Shared test tools: a stand-in for the HTTP layer and a render with the store and router. */
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach } from 'vitest';
import { api, setAccessToken } from '@/services/api';
import { createStore } from '@/store';

const realAdapter = api.defaults.adapter;
const realAxiosAdapter = axios.defaults.adapter;

afterEach(() => {
  api.defaults.adapter = realAdapter;
  axios.defaults.adapter = realAxiosAdapter;
  setAccessToken(null);
});

/**
 * Replaces the network. `handler(request)` returns `{ status, body, headers }` (status defaults to
 * 200). Every request is recorded in the returned array. Interceptors still run.
 */
export function mockApi(handler) {
  const calls = [];
  const adapter = async (config) => {
    const call = {
      method: config.method.toUpperCase(),
      url: config.url,
      params: config.params,
      headers: config.headers,
      body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
    };
    calls.push(call);
    const { status = 200, body = { success: true, message: 'Done', data: {} }, headers = {} } = (await handler(call)) ?? {};
    const response = { data: body, status, statusText: String(status), headers, config, request: {} };
    if (status >= 400) throw new axios.AxiosError(`Request failed with status ${status}`, 'ERR_BAD_REQUEST', config, {}, response);
    return response;
  };
  api.defaults.adapter = adapter;
  axios.defaults.adapter = adapter;
  return calls;
}

export const ok = (data, extra = {}) => ({ body: { success: true, message: 'Done', data, ...extra } });
export const refused = (status, message, extra = {}) => ({ status, body: { success: false, message, ...extra } });

export const signedOut = { status: 'anonymous', user: null, mustEnrollTwoFactor: false };
export const signedIn = (user) => ({ status: 'authenticated', user, mustEnrollTwoFactor: false });

/** Renders `ui` at `path`. `routes` adds other addresses so that redirects can be observed. */
export function renderApp(ui, { path = '/', pattern, auth = signedOut, routes = [] } = {}) {
  const store = createStore({ auth });
  const router = createMemoryRouter(
    [{ path: pattern ?? path.split('?')[0], element: ui }, ...routes, { path: '*', element: <p>Another page</p> }],
    { initialEntries: [path] },
  );
  const view = render(<Provider store={store}><RouterProvider router={router} /></Provider>);
  return { ...view, store, router, user: userEvent.setup() };
}
