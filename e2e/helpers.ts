import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const routes = ['/', '/check', '/recover', '/staff', '/communities', '/front-desk', '/demo', '/not-a-page'] as const;

export async function expectNoSeriousA11yIssues(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

export async function gotoRoute(page: Page, route: string) {
  await page.goto(`/#${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
}

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

/** Axe with the WCAG 2.2 AA rule sets. Fails on serious or critical findings. */
export async function expectWcagClean(page: Page, label = '') {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(
    serious.map((v) => `${label} ${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')})`),
  ).toEqual([]);
}

/** Makes storage throw, as some locked-down browsers do. */
export async function blockStorage(page: Page) {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    }
  });
}

/** Answers the recovery questions with a small set of answers and ends on the plan. */
export async function reachPlan(page: Page) {
  const next = () => page.getByRole('button', { name: 'Continue' }).click();
  await gotoRoute(page, '/recover');
  await page.getByRole('radio', { name: 'Neither' }).check();
  await next();
  await page.getByRole('checkbox', { name: 'Shared a password' }).check();
  await page.getByRole('checkbox', { name: 'Sent money, or money was taken' }).check();
  await next();
  await page.getByRole('checkbox', { name: 'Gift card' }).check();
  await next();
  await page.getByRole('radio', { name: 'Earlier today' }).check();
  await next();
  await page.getByRole('radio', { name: 'Staff' }).check();
  await next();
  await page.getByRole('heading', { level: 1, name: 'What to do now' }).waitFor();
}

/** Opens /check, answers the danger question with "No", and waits for the form. */
export async function startCheck(page: Page) {
  await gotoRoute(page, '/check');
  await page.getByRole('button', { name: 'No, go to the check' }).click();
  await page.getByRole('textbox').waitFor();
}
