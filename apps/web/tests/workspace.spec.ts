import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Explore the demo' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back, Alex.' })).toBeVisible();
});

test('client request progresses through manager delivery and client approval', async ({ page }) => {
  await page.getByRole('button', { name: 'Try client view' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back, Jamie.' })).toBeVisible();
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await page
    .getByRole('link')
    .filter({ has: page.getByRole('heading', { name: 'Website redesign' }) })
    .click();
  await page.getByRole('button', { name: 'Add request', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('Pricing page');
  await page.getByLabel('Description').fill('Compare our three plans.');
  await page.getByRole('dialog').getByRole('button', { name: 'Add request' }).click();
  await expect(page.getByRole('button', { name: /Pricing page/ })).toBeVisible();
  await page.getByRole('button', { name: 'Try manager view' }).click();
  await page
    .getByRole('link')
    .filter({ has: page.getByRole('heading', { name: 'Website redesign' }) })
    .click();
  await page.getByRole('button', { name: /Pricing page/ }).click();
  await page.getByRole('button', { name: 'Start working' }).click();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(
    page.getByText('Waiting for the client’s approval.', { exact: false }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Try client view' }).click();
  await page.getByRole('link', { name: 'Approvals', exact: true }).click();
  await page.getByRole('button', { name: /Pricing page/ }).click();
  await page.getByLabel('Your comment').fill('Looks great. Approved!');
  await page.getByRole('button', { name: 'Send comment' }).click();
  await expect(page.getByText('Looks great. Approved!')).toBeVisible();
  await page.getByRole('button', { name: 'Approve work' }).click();
  await expect(page.getByRole('dialog').getByText('Done', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /Pricing page/ })).toHaveCount(0);
});

test('project creation, search, report and session logout', async ({ page }) => {
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByLabel('Project name').fill('Commerce refresh');
  await page.getByLabel('Company', { exact: true }).fill('Cedar');
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Jamie Chen' });
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('heading', { name: 'Commerce refresh' })).toBeVisible();
  await page.getByRole('button', { name: 'Draft update' }).click();
  await expect(page.getByRole('textbox', { name: 'Project update', exact: true })).toHaveValue(
    /Commerce refresh/,
  );
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search projects' }).fill('Cedar');
  await expect(page.getByRole('heading', { name: 'Commerce refresh' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Website redesign' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Explore the demo' })).toBeVisible();
  await page.goto('/projects');
  await expect(page).toHaveURL(/\/login$/);
});

test('mobile navigation and layout stay within viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Good work starts here.' })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBeTruthy();
});
