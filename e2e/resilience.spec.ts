import { expect, test } from '@playwright/test';
import { blockStorage, expectWcagClean, gotoRoute, reachPlan } from './helpers';

test.describe('storage blocked', () => {
  test('the recovery plan still works, and says nothing alarming', async ({ page }) => {
    await blockStorage(page);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await reachPlan(page);
    const box = page.getByRole('checkbox', { name: /^Done: / }).first();
    await box.check();
    await expect(box).toBeChecked();
    await page.getByText('Add facts to the report (all optional)').click();
    await page.getByLabel('What happened, in a few sentences').fill('They called me.');
    await expect(page.getByLabel('Report draft preview')).toContainText('They called me.');
    await expectWcagClean(page, 'recover with storage blocked');
    // Starting over after a tick asks first, and then works.
    await page.getByRole('button', { name: 'Start over' }).click();
    await page.getByRole('button', { name: 'Yes, start over' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the staff list works, says records are not saved, and passes axe', async ({ page }) => {
    await blockStorage(page);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoRoute(page, '/staff');
    await expect(page.getByText('This browser is not saving. Records will be lost when you close the page.')).toBeVisible();
    await page.getByRole('button', { name: 'Load sample data' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Sample data added' })).toBeVisible();
    await expectWcagClean(page, 'staff with storage blocked');
    await page.getByRole('link', { name: 'Monthly summary' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Monthly summary' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the checker does not need storage at all', async ({ page }) => {
    await blockStorage(page);
    await gotoRoute(page, '/check');
    await page.getByRole('textbox').fill('Buy gift cards today and read me the numbers. Do not tell your bank.');
    await page.getByRole('button', { name: 'Check this message' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'High risk' })).toBeVisible();
  });
});

test.describe('a page that fails to load', () => {
  test('a blocked page file shows a calm message and a button that reloads', async ({ page }) => {
    await page.route('**/assets/Check-*.js', (route) => route.abort());
    await page.goto('/#/check');
    const alert = page.getByRole('alert');
    await expect(alert.getByRole('heading', { level: 1, name: 'This page did not load' })).toBeVisible();
    await expect(alert).not.toContainText(/error|exception|undefined|stack/i);
    await expectWcagClean(page, 'failed chunk');

    await page.unroute('**/assets/Check-*.js');
    await alert.getByRole('button', { name: 'Load the page again' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Check something suspicious' })).toBeVisible();
  });

  test('a page file that throws is caught the same way', async ({ page }) => {
    await page.route('**/assets/Recover-*.js', (route) =>
      route.fulfill({ contentType: 'text/javascript', body: 'throw new Error("boom");' }),
    );
    await page.goto('/#/recover');
    await expect(page.getByRole('heading', { level: 1, name: 'This page did not load' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Load the page again' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('boom');
  });

  test('the header still works when a page did not load', async ({ page }) => {
    await page.route('**/assets/Staff-*.js', (route) => route.abort());
    await page.goto('/#/staff');
    await expect(page.getByRole('heading', { level: 1, name: 'This page did not load' })).toBeVisible();
    await expect(page.getByRole('banner').getByRole('link', { name: 'Something already happened' })).toBeVisible();
  });
});

test('after the page has loaded, checking a message works with no connection', async ({ page, context }) => {
  await gotoRoute(page, '/check');
  await context.setOffline(true);
  await page.getByRole('textbox').fill('Buy gift cards today and read me the numbers. Do not tell your bank.');
  await page.getByRole('button', { name: 'Check this message' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'High risk' })).toBeFocused();
  await context.setOffline(false);
});

test('a "Be careful" result for a clear prize message', async ({ page }) => {
  await gotoRoute(page, '/check');
  await page
    .getByRole('textbox')
    .fill('Congratulations, you won a prize! Reply with your details to claim your reward today.');
  await page.getByRole('button', { name: 'Check this message' }).click();
  const heading = page.getByRole('heading', { level: 2, name: 'Be careful' });
  await expect(heading).toBeFocused();
  await expect(page.locator('blockquote q').first()).toContainText(/won/i);
  await expect(page.getByRole('main')).not.toContainText(/\b(safe|legitimate|verified)\b/i);
  await expectWcagClean(page, 'be careful');
});
