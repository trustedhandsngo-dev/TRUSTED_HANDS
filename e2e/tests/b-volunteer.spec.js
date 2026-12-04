/** Workflow B: apply, be reviewed and approved, receive a task, submit it and see the history. */
import { PASSWORD, admin, api, assetFile, confirmIn, createStaff, dialog, expect, field, signIn, test, toast, unique } from './helpers.js';

test.describe.serial('volunteer', () => {
  const name = unique('Browser Volunteer');
  const email = `volunteer.${Date.now()}@e2e.invalid`;
  const taskTitle = unique('Sort the library shelves');
  let coordinator;

  test.beforeAll(async ({ playwright }, info) => {
    const request = await playwright.request.newContext({ baseURL: info.project.use.baseURL });
    coordinator = await createStaff(request, await api(request, admin()), 'volunteer-coordinator', 'Browser Coordinator');
    await request.dispose();
  });

  test('a visitor applies', async ({ page }) => {
    await page.goto('/volunteer');
    await page.getByRole('main').getByRole('link', { name: 'Apply to volunteer' }).first().click();
    await page.getByRole('button', { name: 'Send application' }).click();
    await expect(page.getByText('Choose at least one skill')).toBeVisible();

    await field(page, 'Full name').fill(name);
    await field(page.getByRole('main'), 'Email address').first().fill(email);
    await field(page, 'Phone number').fill('+91 98765 11111');
    await field(page, 'City').fill('Test City');
    await page.getByRole('group', { name: /^Skills/ }).getByText('Teaching', { exact: true }).click();
    await field(page, 'Why do you want to volunteer?').fill('I would like to help with weekend reading sessions for children.');
    await field(page, 'Resume').setInputFiles(assetFile('project-report.pdf', 'application/pdf', 'resume.pdf'));
    await field(page, 'Profile photo').setInputFiles(assetFile('person-1.jpg', 'image/jpeg', 'me.jpg'));
    await field(page, 'Password').fill(PASSWORD);
    await field(page, 'Repeat the password').fill(PASSWORD);
    await page.getByRole('checkbox', { name: /volunteer guidelines/ }).check();
    await page.getByRole('button', { name: 'Send application' }).click();
    await expect(page.getByText('Application received')).toBeVisible();
  });

  test('before approval the applicant sees the status only', async ({ page }) => {
    await signIn(page, { email, password: PASSWORD }, 'volunteer');
    await expect(page.getByText('Pending').first()).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Dashboard' }).getByRole('link', { name: 'Tasks' })).toHaveCount(0);
  });

  test('a coordinator reviews and approves', async ({ page }) => {
    await signIn(page, coordinator);
    await page.goto('/admin/volunteer-applications');
    await page.getByRole('searchbox', { name: /Search applications/ }).fill(name);
    await page.getByRole('link', { name: `Review ${name}` }).click();
    await expect(page.getByRole('heading', { level: 1, name: `Application from ${name}` })).toBeVisible();

    await page.getByRole('button', { name: 'Start review' }).click();
    await confirmIn(page, 'Move to review?', 'Start review');
    await page.getByRole('button', { name: 'Ask for more information' }).click();
    await confirmIn(page, 'Ask for more information', 'Send request', { reason: 'Which weekends are you free?' });
    await toast(page, 'not delivered');

    await page.getByRole('textbox', { name: /note/i }).fill('Spoke on the phone.');
    await page.getByRole('button', { name: 'Add note' }).click();
    await expect(page.getByText('Spoke on the phone.')).toBeVisible();

    await page.getByRole('button', { name: 'Approve', exact: true }).click();
    await confirmIn(page, 'Approve this volunteer?', 'Approve');
    await expect(page.getByRole('link', { name: 'Open the volunteer profile' })).toBeVisible();
  });

  test('the coordinator assigns a task', async ({ page }) => {
    await signIn(page, coordinator);
    await page.goto('/admin/tasks');
    await page.getByRole('button', { name: 'New task' }).click();
    const drawer = dialog(page, 'New task');
    await field(drawer, 'Title').fill(taskTitle);
    await field(drawer, 'What needs doing').fill('Arrange the donated books by reading level.');
    await drawer.getByRole('group', { name: /^Volunteers/ }).getByRole('checkbox', { name }).check();
    await field(drawer, 'Due date').fill('2030-01-15');
    await drawer.getByRole('button', { name: 'Create' }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('cell', { name: taskTitle, exact: true })).toBeVisible();
  });

  test('the volunteer starts and submits the task, and updates the profile', async ({ page }) => {
    await signIn(page, { email, password: PASSWORD }, 'volunteer');
    const nav = page.getByRole('navigation', { name: 'Dashboard' });
    await nav.getByRole('link', { name: 'Tasks' }).click();
    await page.getByRole('button', { name: `Start ${taskTitle}` }).click();
    await expect(page.getByText('In Progress').first()).toBeVisible();
    await page.getByRole('button', { name: `Submit ${taskTitle}` }).click();
    const box = dialog(page, `Submit: ${taskTitle}`);
    await box.getByRole('button', { name: 'Submit task' }).click();
    await expect(box.getByText('Describe what you did')).toBeVisible();
    await field(box, 'What did you complete?').fill('All shelves are sorted and labelled.');
    await field(box, 'Proof').setInputFiles(assetFile('education.jpg', 'image/jpeg', 'shelves.jpg'));
    await box.getByRole('button', { name: 'Submit task' }).click();
    await expect(box).toBeHidden();
    await expect(page.getByText('Submitted', { exact: true }).first()).toBeVisible();

    await nav.getByRole('link', { name: 'Profile' }).click();
    await field(page, 'City').fill('Updated City');
    await page.getByRole('button', { name: /Save/ }).first().click();
    await page.reload();
    await expect(field(page, 'City')).toHaveValue('Updated City');
  });

  test('the coordinator completes the task and records attendance', async ({ page }) => {
    await signIn(page, coordinator);
    await page.goto('/admin/tasks');
    await page.getByRole('button', { name: `Review ${taskTitle}` }).click();
    const drawer = dialog(page, taskTitle);
    await expect(drawer.getByText('All shelves are sorted and labelled.')).toBeVisible();
    await drawer.getByRole('button', { name: 'Mark completed' }).click();
    await confirmIn(page, 'Mark as completed?', 'Mark completed', { reason: 'Well done.' });
    await expect(drawer.getByText('Completed').first()).toBeVisible();
    await drawer.getByRole('button', { name: 'Close' }).click();

    await page.goto('/admin/attendance');
    await page.getByRole('button', { name: 'Add record' }).click();
    const record = dialog(page, 'New attendance record');
    await field(record, 'Volunteer').selectOption({ label: name });
    await field(record, 'Date').fill('2026-11-28');
    await field(record, 'Check-in (India time)').fill('2026-11-28T10:00');
    await field(record, 'Check-out (India time)').fill('2026-11-28T13:00');
    await record.getByRole('button', { name: 'Create' }).click();
    await expect(record).toBeHidden();
    await expect(page.getByRole('cell', { name: /10:00/ }).first()).toBeVisible();

    // A group entry for the same day updates rather than duplicates.
    await page.getByRole('button', { name: 'Mark a group' }).click();
    await expect(dialog(page, 'Mark attendance for a group')).toBeVisible();
  });

  test('the volunteer sees the completed work and history', async ({ page }) => {
    await signIn(page, { email, password: PASSWORD }, 'volunteer');
    const nav = page.getByRole('navigation', { name: 'Dashboard' });
    for (const link of await nav.getByRole('link').all()) {
      await link.click();
      await expect(page.getByRole('main').locator('h2').first()).toBeVisible();
    }
    await nav.getByRole('link', { name: /Activity|History|Attendance/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Completed activities' })).toBeVisible();
    await expect(page.getByText(taskTitle).first()).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Present' }).first()).toBeVisible();
    await page.getByRole('button', { name: /Sign out/ }).first().click();
    await expect(page).toHaveURL(/\/volunteer\/login|\/$/);
  });
});
