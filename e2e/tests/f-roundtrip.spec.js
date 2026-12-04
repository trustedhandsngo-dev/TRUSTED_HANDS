/**
 * Opening a record and saving it unchanged must neither fail nor alter what is stored. This covers
 * every edit form against the server's validation.
 */
import { admin, api, confirmIn, dialog, expect, field, signIn, test, toast } from './helpers.js';

// "markedBy" records who last saved attendance, so saving is expected to set it.
const VOLATILE = new Set(['updatedAt', 'updatedBy', 'markedBy', '__v', 'data']);
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (!value || typeof value !== 'object') return value;
  // Sub-documents receive new ids when a list is saved; records keep theirs.
  const keepId = 'createdAt' in value || 'url' in value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key, v]) => !VOLATILE.has(key) && (key !== '_id' || keepId) && !(v === '' || v === null || (Array.isArray(v) && !v.length)))
    .map(([key, v]) => [key, stable(v)]));
}

async function saveForm(page, buttonName) {
  const saved = page.waitForResponse((r) => ['PUT', 'PATCH'].includes(r.request().method()) && r.url().includes('/api/v1/'));
  await page.getByRole('main').getByRole('button', { name: buttonName, exact: true }).click();
  const response = await saved;
  expect(response.status(), `${response.url()} ${await response.text()}`).toBe(200);
}

for (const tab of ['seo', 'navigation', 'impact', 'taxonomies', 'notifications', 'security']) {
  test(`settings: ${tab} saves without changing`, async ({ page, request }) => {
    const server = await api(request, admin());
    const before = await server.get(`/settings/manage/${tab}`);
    await signIn(page, admin());
    await page.goto(`/admin/settings?tab=${tab}`);
    await saveForm(page, 'Save settings');
    expect(stable(await server.get(`/settings/manage/${tab}`))).toEqual(stable(before));
  });
}

for (const tab of ['identity', 'contact', 'branding', 'registrations', 'payments', 'receipts']) {
  test(`organization: ${tab} saves without changing`, async ({ page, request }) => {
    const server = await api(request, admin());
    const before = await server.get('/organization/manage');
    await signIn(page, admin());
    await page.goto(`/admin/organization?tab=${tab}`);
    await saveForm(page, 'Save changes');
    expect(stable(await server.get('/organization/manage'))).toEqual(stable(before));
  });
}

const MODULES = [
  ['homepage', '/home/manage', 'section', 30],
  ['pages', '/pages/manage', 'page', 30],
  ['campaigns', '/campaigns/manage', 'campaign', 3],
  ['categories', '/categories/manage', 'category', 2],
  ['packages', '/packages/manage', 'package', 4],
  ['team', '/team/manage', 'team member', 2],
  ['events', '/events/manage', 'event', 3],
  ['news', '/news/manage', 'article', 3],
  ['gallery', '/gallery/manage', 'album', 2],
  ['library', '/library/manage', 'document', 2],
  ['tasks', '/volunteer-tasks/manage', 'task', 2],
  ['attendance', '/attendance/manage', 'attendance record', 2],
  ['records', '/staff-records/manage', 'staff record', 1],
  ['records?tab=admin', '/admin-records/manage', 'administrative record', 1],
];

for (const [route, endpoint, noun, max] of MODULES) {
  test(`${route}: edit forms save without changing`, async ({ page, request }) => {
    const server = await api(request, admin());
    await signIn(page, admin());
    await page.goto(`/admin/${route}`);
    const main = page.getByRole('main');
    await page.waitForLoadState('networkidle');
    const buttons = main.getByRole('button', { name: /^Edit / });
    const total = Math.min(await buttons.count(), max);
    expect(total, `sample data should give ${route} something to edit`).toBeGreaterThan(0);
    for (let index = 0; index < total; index += 1) {
      const loaded = page.waitForResponse((r) => r.request().method() === 'GET' && new RegExp(`${endpoint}/[0-9a-f]{24}$`).test(r.url()));
      await buttons.nth(index).click();
      const id = (await loaded).url().split('/').pop();
      const before = await server.get(`${endpoint}/${id}`);
      const drawer = dialog(page, `Edit ${noun}`);
      const saved = page.waitForResponse((r) => r.request().method() === 'PATCH').catch(() => null);
      await drawer.getByRole('button', { name: 'Save changes' }).click();
      const problems = drawer.locator('.field-error');
      await expect.poll(async () => (await drawer.isHidden()) || (await problems.count()) > 0).toBeTruthy();
      expect(await problems.allInnerTexts(), `${noun} ${before.title ?? before.name ?? id}`).toEqual([]);
      const response = await saved;
      expect(response.status(), await response.text()).toBe(200);
      expect(stable(await server.get(`${endpoint}/${id}`)), `${noun} ${before.title ?? before.name ?? before.type ?? id}`).toEqual(stable(before));
      await expect(buttons.nth(index)).toBeVisible();
    }
  });
}

test('inquiry, volunteer and registration edits save', async ({ page, request }) => {
  const server = await api(request, admin());
  await signIn(page, admin());

  const [volunteer] = await server.get('/volunteers/manage?limit=1');
  const before = (await server.get(`/volunteers/manage/${volunteer._id}`)).volunteer;
  await page.goto(`/admin/volunteers/${volunteer._id}`);
  await page.getByRole('main').getByRole('button', { name: 'Edit', exact: true }).click();
  const drawer = dialog(page, 'Edit volunteer');
  await drawer.getByRole('button', { name: 'Save changes' }).click();
  await expect(drawer).toBeHidden();
  expect(stable((await server.get(`/volunteers/manage/${volunteer._id}`)).volunteer)).toEqual(stable(before));

  const certificate = page.getByRole('main');
  await field(certificate, 'Title').fill('Service certificate');
  await field(certificate, 'File').setInputFiles({ name: 'certificate.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF') });
  await certificate.getByRole('button', { name: 'Add certificate' }).click();
  await toast(page, /certificate/i);
  await page.getByRole('button', { name: 'Remove Service certificate' }).click();
  await confirmIn(page, 'Remove certificate?', 'Remove');
  await expect(page.getByText('No certificates yet.')).toBeVisible();

  const [inquiry] = await server.get('/inquiries/manage?limit=1');
  await page.goto(`/admin/inquiries/${inquiry._id}`);
  await field(page, 'Status').selectOption('Responded');
  await field(page, 'Assigned to').selectOption({ index: 1 });
  await field(page, 'Response summary').fill('Replied by email with the visiting hours.');
  await field(page, 'Add an internal note').fill('Follow up next week.');
  await page.getByRole('button', { name: 'Save update' }).click();
  await expect(page.getByText('Follow up next week.')).toBeVisible();
  const after = await server.get(`/inquiries/manage/${inquiry._id}`);
  expect(after.status).toBe('Responded');
});
