/** Workflow E: each role sees its own screens and the server refuses everything else. */
import { PASSWORD, admin, api, createStaff, expect, signIn, test } from './helpers.js';

const ROLES = {
  'project-manager': {
    sees: ['Dashboard', 'Campaigns', 'Categories', 'Giving packages', 'Events', 'Registrations', 'News', 'Gallery', 'Media library', 'Digital library', 'Reports'],
    blocked: '/admin/users',
    refused: ['/users', '/roles', '/donations/manage', '/receipts/manage', '/volunteer-applications/manage', '/audit-logs', '/backups', '/staff-records/manage', '/inquiries/manage'],
    allowed: ['/campaigns/manage', '/events/manage', '/news/manage'],
  },
  'volunteer-coordinator': {
    sees: ['Dashboard', 'Campaigns', 'Categories', 'Giving packages', 'Volunteers', 'Applications', 'Tasks', 'Attendance', 'Events', 'Registrations', 'Media library', 'Reports'],
    blocked: '/admin/donations',
    refused: ['/users', '/donations/manage', '/receipts/manage', '/audit-logs', '/staff-records/manage', '/news/manage', '/home/manage', '/settings/manage/security'],
    allowed: ['/volunteers/manage', '/volunteer-applications/manage', '/volunteer-tasks/manage'],
  },
  hr: {
    sees: ['Dashboard', 'Team', 'Volunteers', 'Applications', 'Media library', 'Inquiries', 'Staff and records', 'Reports'],
    blocked: '/admin/campaigns',
    refused: ['/users', '/donations/manage', '/campaigns/manage', '/events/manage', '/audit-logs', '/backups'],
    allowed: ['/staff-records/manage', '/inquiries/manage', '/team/manage'],
  },
};

const menu = (page) => page.getByRole('navigation', { name: 'Admin' }).getByRole('link');

test('the Super Admin sees every module', async ({ page }) => {
  await signIn(page, admin());
  await expect(menu(page)).toHaveCount(29);
});

for (const [role, rules] of Object.entries(ROLES)) {
  test(`${role} is limited to its permissions on screen and on the server`, async ({ page, request }) => {
    const person = await createStaff(request, await api(request, admin()), role, `Browser ${role}`);
    await signIn(page, person);
    await expect(menu(page).first()).toBeVisible();
    expect((await menu(page).allInnerTexts()).map((t) => t.trim())).toEqual(rules.sees);

    await page.goto(rules.blocked);
    await expect(page.getByRole('heading', { name: 'You do not have access' })).toBeVisible();

    // Every permitted screen opens without an error message.
    for (const link of rules.sees) {
      await menu(page).filter({ hasText: new RegExp(`^${link}$`) }).click();
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('main').getByText('You do not have permission'), link).toHaveCount(0);
      await expect(page.getByRole('main').getByRole('alert'), link).toHaveCount(0);
    }

    const server = await api(request, person);
    for (const path of rules.refused) expect((await server.call('GET', path)).status, `${role} ${path}`).toBe(403);
    for (const path of rules.allowed) expect((await server.call('GET', path)).status, `${role} ${path}`).toBe(200);
    const escalate = await server.call('POST', '/users', { data: { name: 'Intruder', email: 'intruder@e2e.invalid', role: '0'.repeat(24), confirmPassword: PASSWORD } });
    expect(escalate.status).toBe(403);
  });
}

test('visitors and volunteers cannot reach staff data, and public data hides private fields', async ({ page, request }) => {
  const guest = await api(request);
  for (const path of ['/users', '/donations/manage', '/volunteers/manage', '/inquiries/manage', '/audit-logs', '/media', '/admin/overview', '/organization/manage', '/donations/mine']) {
    expect((await guest.call('GET', path)).status, path).toBe(401);
  }
  const forged = await guest.call('GET', '/users', { headers: { authorization: 'Bearer not-a-real-token' } });
  expect(forged.status).toBe(401);

  await page.goto('/admin/donations');
  await expect(page).toHaveURL(/\/admin\/login/);

  const email = `plain.${Date.now()}@e2e.invalid`;
  const applied = await request.post('/api/v1/volunteer-applications', {
    multipart: { fullName: 'Plain Volunteer', email, phone: '+91 98765 33333', city: 'Test City', skills: JSON.stringify(['Teaching']), motivation: 'I want to help at weekend sessions in my area.', password: PASSWORD, terms: 'true' },
  });
  expect(applied.status(), await applied.text()).toBeLessThan(300);
  const volunteer = await api(request, { email, password: PASSWORD }, 'volunteer');
  for (const path of ['/users', '/donations/manage', '/volunteers/manage', '/media', '/admin/overview']) {
    expect((await volunteer.call('GET', path)).status, path).toBe(403);
  }
  const staffDoor = await request.post('/api/v1/auth/login', { headers: { origin: test.info().project.use.baseURL }, data: { email, password: PASSWORD, portal: 'admin' } });
  expect(staffDoor.ok()).toBeFalsy();

  for (const path of ['/organization', '/team', '/campaigns', '/events', '/news', '/gallery', '/library', '/home', '/settings/public']) {
    const text = await (await request.get(`/api/v1${path}`)).text();
    expect(text, path).not.toMatch(/passwordHash|privateNotes|internalNotes|reviewNotes|panEncrypted|donorEmail|twoFactorSecret|uploadedBy"/);
  }
  const staff = await api(request, admin());
  expect(JSON.stringify(await staff.get('/users'))).not.toMatch(/passwordHash|twoFactorSecret|recoveryCodes/);
});
