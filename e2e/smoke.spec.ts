import { expect, test } from '@playwright/test';
import { config } from '../src/config';
import { expectNoSeriousA11yIssues, gotoRoute, routes } from './helpers';

test('home choices lead to their pages', async ({ page }) => {
  await gotoRoute(page, '/');
  await page.getByRole('main').getByRole('link', { name: /check something suspicious/i }).click();
  await expect(page).toHaveURL(/#\/check$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Check something suspicious' })).toBeFocused();

  await gotoRoute(page, '/');
  await page.getByRole('main').getByRole('link', { name: /something already happened/i }).click();
  await expect(page).toHaveURL(/#\/recover$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Something already happened' })).toBeVisible();
});

test('refreshing /#/recover stays there', async ({ page }) => {
  await gotoRoute(page, '/recover');
  await page.reload();
  await expect(page).toHaveURL(/#\/recover$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Something already happened' })).toBeVisible();
});

test('the recovery link is visible in the header at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await gotoRoute(page, '/');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'Something already happened' })).toBeInViewport({ ratio: 1 });
  await expect(header.getByRole('link', { name: config.appName })).toBeInViewport({ ratio: 1 });
});

for (const route of routes) {
  test(`no horizontal scroll at 360px on ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await gotoRoute(page, route);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test(`no serious accessibility issues on ${route}`, async ({ page }) => {
    await gotoRoute(page, route);
    await expectNoSeriousA11yIssues(page);
  });
}

test('no request goes to another host', async ({ page, baseURL }) => {
  const own = new URL(baseURL ?? '').host;
  const foreign: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.protocol.startsWith('http') && url.host !== own) foreign.push(req.url());
  });
  for (const route of routes) await gotoRoute(page, route);
  expect(foreign).toEqual([]);
});
