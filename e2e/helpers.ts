import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const routes = ['/', '/check', '/recover', '/staff', '/communities', '/not-a-page'] as const;

export async function expectNoSeriousA11yIssues(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

export async function gotoRoute(page: Page, route: string) {
  await page.goto(`/#${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
}
