import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test as base, expect } from '@playwright/test';

export { expect };

export const admin = () => ({ email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD });
export const PASSWORD = 'Browser-Test-Pass-9';
export const asset = (name) => fileURLToPath(new URL(`../../backend/seed-assets/${name}`, import.meta.url));
export const assetFile = (name, mimeType, as = name) => ({ name: as, mimeType, buffer: readFileSync(asset(name)) });
export const unique = (prefix) => `${prefix} ${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

/** Records script errors and server failures on a page; every test fails if any occurred. */
export function watch(page, problems) {
  page.on('pageerror', (error) => problems.push(`script error on ${page.url()}: ${error.message}`));
  page.on('console', (message) => {
    // Refused requests are asserted through responses; the browser also logs them here.
    if (['error', 'warning'].includes(message.type()) && !message.text().startsWith('Failed to load resource')) {
      problems.push(`console ${message.type()} on ${page.url()}: ${message.text()}`);
    }
  });
  page.on('response', (response) => {
    if (response.status() >= 500) problems.push(`HTTP ${response.status()} ${response.request().method()} ${response.url()}`);
  });
}

export const test = base.extend({
  problems: [async ({ page }, use) => {
    const problems = [];
    watch(page, problems);
    await use(problems);
    expect(problems, problems.join('\n')).toEqual([]);
  }, { auto: true }],
  /** Opens a second, separately signed-in browser (a visitor beside an administrator). */
  newPage: async ({ browser, problems }, use) => {
    const contexts = [];
    await use(async () => {
      const context = await browser.newContext();
      contexts.push(context);
      const page = await context.newPage();
      watch(page, problems);
      return page;
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
});

/** A form control by its visible label, with or without the "required" marker. */
export const field = (scope, label) => scope.getByLabel(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( \\*)?$`));
export const dialog = (page, name) => page.getByRole('dialog', { name, exact: true });
export const toast = (page, text) => expect(page.locator('[data-sonner-toast]').filter({ hasText: text }).first()).toBeVisible();

export async function signIn(page, { email, password }, portal = 'admin') {
  await page.goto(portal === 'admin' ? '/admin/login' : '/volunteer/login');
  const main = page.getByRole('main');
  await main.locator('input[name=email]').first().fill(email);
  await main.locator('input[name=password]').fill(password);
  await main.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(`**/${portal === 'admin' ? 'admin' : 'volunteer'}/dashboard`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

/** Direct API access, for arranging data and for checking that the server refuses what it must. */
export async function api(request, credentials, portal = 'admin') {
  const origin = new URL(base.info().project.use.baseURL).origin;
  let token = '';
  if (credentials) {
    const response = await request.post('/api/v1/auth/login', { headers: { origin }, data: { email: credentials.email, password: credentials.password, portal } });
    expect(response.ok(), await response.text()).toBeTruthy();
    token = (await response.json()).data.accessToken;
  }
  const call = async (method, path, options = {}) => {
    const response = await request.fetch(`/api/v1${path}`, { method, ...options, headers: { origin, ...(token && { authorization: `Bearer ${token}` }), ...options.headers } });
    const type = response.headers()['content-type'] ?? '';
    return { status: response.status(), body: type.includes('json') ? await response.json() : null, response };
  };
  return {
    token,
    call,
    get: async (path) => { const r = await call('GET', path); expect(r.status, `${path} ${JSON.stringify(r.body)}`).toBeLessThan(300); return r.body.data; },
    post: async (path, data) => { const r = await call('POST', path, { data }); expect(r.status, `${path} ${JSON.stringify(r.body)}`).toBeLessThan(300); return r.body.data; },
    patch: async (path, data) => { const r = await call('PATCH', path, { data }); expect(r.status, `${path} ${JSON.stringify(r.body)}`).toBeLessThan(300); return r.body.data; },
  };
}

/** Creates a staff account with one role and sets its password through the emailed setup link. */
export async function createStaff(request, adminApi, roleKey, name) {
  const { roles } = await adminApi.get('/roles');
  const email = `${roleKey}.${Date.now().toString(36)}@e2e.invalid`;
  const created = await adminApi.post('/users', { name, email, role: roles.find((r) => r.key === roleKey)._id, confirmPassword: admin().password });
  expect(created.setupUrl, 'without email delivery the administrator receives a setup link').toBeTruthy();
  const token = new URL(created.setupUrl).searchParams.get('token');
  await (await api(request)).post('/auth/reset-password', { token, password: PASSWORD });
  return { email, password: PASSWORD, name };
}

export async function confirmIn(page, title, buttonName, { reason, acknowledge } = {}) {
  const box = dialog(page, title);
  await expect(box).toBeVisible();
  if (reason) await box.getByRole('textbox').fill(reason);
  if (acknowledge) await box.getByRole('checkbox').check();
  await box.getByRole('button', { name: buttonName, exact: true }).click();
  await expect(box).toBeHidden();
}
