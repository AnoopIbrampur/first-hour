import { expect, test } from '@playwright/test';
import { config } from '../src/config';
import { COMMUNITIES } from '../src/content/communities';
import { expectNoSeriousA11yIssues, gotoRoute } from './helpers';

test('communities page shows its sections, source and pilot email link', async ({ page }) => {
  await gotoRoute(page, '/communities');
  await expect(page.getByRole('heading', { level: 1, name: COMMUNITIES.title })).toBeVisible();
  for (const h of [COMMUNITIES.problem, COMMUNITIES.how, COMMUNITIES.does, COMMUNITIES.doesNot, COMMUNITIES.contact]) {
    await expect(page.getByRole('heading', { level: 2, name: h.heading })).toBeVisible();
  }
  const { stat } = COMMUNITIES.problem;
  const source = page.getByRole('link', { name: new RegExp(stat.sourceTitle) });
  await expect(source).toHaveAttribute('href', stat.sourceUrl);
  await expect(page.locator('figure')).toContainText(/Checked [A-Z][a-z]+ \d{1,2}, \d{4}/);

  const mail = page.getByRole('link', { name: COMMUNITIES.contact.button });
  const href = (await mail.getAttribute('href')) ?? '';
  expect(href).toContain(`mailto:${config.contactEmail}`);
  expect(decodeURIComponent(href)).toContain(`subject=${config.appName} pilot`);
  expect((await mail.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  await expectNoSeriousA11yIssues(page);
});
