/**
 * Every page at phone, tablet and desktop widths: nothing wider than the screen, no table that has
 * to be scrolled sideways, no broken images, no script errors, and navigation that works on a phone.
 * Set E2E_SCREENSHOTS to a folder to also save a picture of each page at each width.
 */
import { PASSWORD, admin, api, dialog, expect, field, signIn, test, unique } from './helpers.js';

const WIDTHS = [360, 390, 768, 1024, 1280, 1440];
const SHOTS = process.env.E2E_SCREENSHOTS;
const LEGAL = ['privacy-policy', 'terms', 'donation-policy', 'refund-policy', 'volunteer-guidelines', 'disclaimer', 'faq'];

async function settle(page) {
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await expect(page.locator('.skeleton, [aria-busy="true"]')).toHaveCount(0);
}

/** Scrolls through the page so that lazy pictures load, then reports what is wrong with the layout. */
async function inspect(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((done) => setTimeout(done, 40));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => [...document.images].every((img) => img.complete), null, { timeout: 15_000 });
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const found = [];
    if (document.documentElement.scrollWidth > width + 1) {
      const culprit = [...document.querySelectorAll('body *')].find((el) => el.getBoundingClientRect().right > width + 1 && !el.closest('.overflow-x-auto, .overflow-hidden, dialog'));
      found.push(`page is ${document.documentElement.scrollWidth}px wide (${culprit?.tagName.toLowerCase()}.${String(culprit?.className).slice(0, 60)})`);
    }
    for (const frame of document.querySelectorAll('.table-frame')) {
      if (frame.scrollWidth > frame.clientWidth + 1) found.push(`table needs ${frame.scrollWidth - frame.clientWidth}px of sideways scrolling (${frame.querySelector('caption')?.textContent})`);
    }
    for (const img of document.images) if (img.getAttribute('src') && img.naturalWidth === 0) found.push(`broken image ${img.getAttribute('src')}`);
    for (const heading of document.querySelectorAll('h1, h2, h3, .btn')) {
      if (heading.scrollWidth > heading.clientWidth + 2 && getComputedStyle(heading).overflow !== 'hidden' && heading.clientWidth > 1) found.push(`text spills out of "${heading.textContent.trim().slice(0, 50)}"`);
    }
    return found;
  });
}

async function sweep(page, paths, area) {
  const faults = [];
  for (const path of paths) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    await settle(page);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: width < 768 ? 780 : 900 });
      await page.waitForTimeout(150);
      for (const fault of await inspect(page)) faults.push(`${path} at ${width}px: ${fault}`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${area}-${path.replace(/[^a-z0-9]+/gi, '_') || 'home'}-${width}.png`, fullPage: true });
    }
  }
  expect(faults, faults.join('\n')).toEqual([]);
}

const first = async (server, path) => (await server.get(path))[0];

test('public pages fit every width', async ({ page, request }) => {
  test.setTimeout(540_000);
  const server = await api(request);
  const [campaign, event, article, album] = await Promise.all(['/campaigns', '/events', '/news', '/gallery'].map((path) => first(server, path)));
  await sweep(page, [
    '/', '/about', '/donate', `/campaigns`, `/campaigns/${campaign.slug}`, '/volunteer', '/volunteer/register', '/volunteer/login', '/events', `/events/${event.slug}`,
    '/news', `/news/${article.slug}`, '/gallery', `/gallery/${album.slug}`, '/library', '/contact', ...LEGAL.map((slug) => `/${slug}`),
    '/donate/confirmation', '/donate/receipt', '/forgot-password', '/admin/login', '/no-such-page',
  ], 'public');
});

test('the volunteer dashboard fits every width', async ({ page, request }) => {
  test.setTimeout(400_000);
  const server = await api(request, admin());
  const email = `phone.volunteer.${Date.now()}@e2e.invalid`;
  const name = 'Priyadarshini Venkataraghavan Subramaniam';
  const form = new FormData();
  for (const [key, value] of Object.entries({ fullName: name, email, phone: '+91 98765 33333', city: 'Test City', motivation: 'I would like to help at weekend sessions in my neighbourhood.', availability: 'Weekends', password: PASSWORD, terms: 'true' })) form.append(key, value);
  form.append('skills', 'Teaching');
  form.append('skills', 'Content Writing');
  const applied = await request.post('/api/v1/volunteer-applications', { multipart: form });
  expect(applied.status(), await applied.text()).toBe(201);
  const { id } = (await applied.json()).data;

  // Before approval only the application status is shown.
  await signIn(page, { email, password: PASSWORD }, 'volunteer');
  await sweep(page, ['/volunteer/dashboard', '/volunteer/dashboard/security', '/volunteer/dashboard/donations'], 'applicant');

  await server.post(`/volunteer-applications/manage/${id}/status`, { status: 'Approved' });
  const volunteers = await server.get('/volunteers/manage/options');
  const me = volunteers.find((v) => v.fullName === name);
  const event = await first(server, '/events/manage?limit=1');
  await server.post('/volunteer-tasks/manage', { title: unique('Prepare reading material for the weekend learning circle'), description: 'Collect storybooks.\nCheck the list: https://example.invalid/a-very-long-address-that-has-no-spaces-in-it-at-all-and-must-wrap', assignedVolunteers: [me._id], dueDate: '2030-01-10', event: event._id });
  await server.post('/attendance/manage', { volunteer: me._id, date: '2026-03-04', status: 'Present', event: event._id });
  // A registration, so that the volunteer's registrations table is checked with a row in it.
  const open = (await server.get('/events?limit=50')).find((item) => item.registrationOpen);
  const volunteerApi = await api(request, { email, password: PASSWORD }, 'volunteer');
  await volunteerApi.post(`/events/${open.slug}/register`, { participantName: name, email, phone: '+91 98765 33333', consent: true });
  await page.reload();
  await sweep(page, ['', '/tasks', '/events', '/activity', '/certificates', '/profile', '/donations', '/security'].map((part) => `/volunteer/dashboard${part}`), 'volunteer');
  await page.goto('/volunteer/dashboard/events');
  await expect(page.getByRole('table', { name: 'My registrations' }).getByRole('link', { name: open.title })).toBeVisible();
});

test('admin screens fit every width', async ({ page, request }) => {
  test.setTimeout(580_000);
  const server = await api(request, admin());
  const [donation, volunteer, application, inquiry, event] = await Promise.all([
    '/donations/manage', '/volunteers/manage', '/volunteer-applications/manage', '/inquiries/manage', '/events/manage',
  ].map((path) => first(server, `${path}?limit=1`)));
  await signIn(page, admin());
  const pages = [
    'dashboard', 'homepage', 'organization', 'organization?tab=payments', 'about', 'team', 'pages', 'campaigns', 'categories', 'packages', 'donations', 'donations?tab=donors', `donations/${donation._id}`,
    'receipts', 'volunteers', `volunteers/${volunteer._id}`, 'volunteer-applications', `volunteer-applications/${application._id}`, 'tasks', 'attendance', 'events', `event-registrations?event=${event._id}`,
    'news', 'gallery', 'media', 'library', 'inquiries', `inquiries/${inquiry._id}`, 'subscribers', 'records', 'records?tab=admin', 'reports', 'users', 'roles', 'settings', 'settings?tab=system', 'audit-logs', 'account',
  ];
  await sweep(page, pages.map((part) => `/admin/${part}`), 'admin');
});

test('menus and drawers work on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog');
  await menu.getByRole('link', { name: 'Campaigns', exact: true }).click();
  await expect(page).toHaveURL(/\/campaigns$/);
  await expect(menu).toBeHidden();

  await signIn(page, admin());
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Campaigns', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Campaigns' })).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();

  for (const [path, button, title] of [['campaigns', 'New campaign', 'New campaign'], ['events', 'New event', 'New event'], ['homepage', 'New section', 'New section'], ['donations', 'Record offline donation', 'Record an offline donation']]) {
    await page.goto(`/admin/${path}`);
    await page.getByRole('main').getByRole('button', { name: button }).first().click();
    const drawer = dialog(page, title);
    await expect(field(drawer, path === 'donations' ? 'Donor name' : path === 'homepage' ? 'Heading' : 'Title')).toBeVisible();
    const overflow = await drawer.evaluate((el) => [...el.querySelectorAll('*')].filter((child) => child.getBoundingClientRect().right > window.innerWidth + 1 && !child.closest('.overflow-x-auto')).length);
    expect(overflow, `${title} is wider than a phone screen`).toBe(0);
    await drawer.getByRole('button', { name: 'Close' }).click();
  }
  await page.getByRole('button', { name: 'Search records' }).or(page.getByLabel('Search records')).first().click();
});
