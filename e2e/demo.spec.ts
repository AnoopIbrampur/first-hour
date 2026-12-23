import { expect, test, type Page } from '@playwright/test';
import { DEMO } from '../src/content/demo';
import { gotoRoute, reachPlan } from './helpers';

const PLAN_KEY = 'first-hour:recovery';
const STAFF_KEY = 'first-hour:staff-incidents';
const pagesOf = (pdf: Buffer) => pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;

const h1 = (page: Page) => page.locator('main h1');
const rowLinks = (page: Page) => page.locator('main a[href*="#/"]:visible').filter({ hasText: /\d{4}/ });

async function storage(page: Page) {
  return page.evaluate(() => ({
    session: Object.fromEntries(Object.entries(sessionStorage)),
    local: Object.fromEntries(Object.entries(localStorage)),
  }));
}

async function addReport(page: Page, label: string) {
  await page.getByRole('link', { name: 'Add a report' }).first().click();
  await expect(h1(page)).toContainText('Add a report');
  await page.getByLabel('What kind of scam').selectOption({ label: 'Other' });
  await page.getByLabel('How they reached the resident').selectOption({ label: 'Other' });
  await page.getByLabel('Resident label (optional)').fill(label);
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(h1(page)).toContainText(/Other/);
}

async function checkText(page: Page, example: string, rating: string) {
  await page.getByRole('button', { name: example }).click();
  await page.getByRole('button', { name: 'Check this message' }).click();
  await expect(page.getByRole('heading', { level: 2, name: rating })).toBeVisible();
}

test('the tour by its Next buttons, from Home to the end', async ({ page }) => {
  await gotoRoute(page, '/');
  await page.getByRole('main').getByRole('link', { name: DEMO.homeLink }).click();
  await expect(h1(page)).toHaveText(DEMO.title);
  await page.getByRole('link', { name: DEMO.startButton }).click();
  for (let i = 0; i < DEMO.stops.length; i++) {
    const stop = DEMO.stops[i]!;
    await expect(h1(page)).toHaveText(new RegExp(`^${DEMO.headingPrefix}`));
    await expect(page).toHaveTitle(new RegExp(`^${DEMO.headingPrefix}`));
    const bar = page.getByRole('region', { name: 'Tour' });
    await expect(bar).toContainText(`Stop ${i + 1} of ${DEMO.stops.length}: ${stop.title}`);
    await expect(bar).toContainText(DEMO.badge);
    await expect(bar).toContainText(stop.story);
    await expect(bar.getByText(DEMO.realContacts)).toHaveCount(i === 0 ? 1 : 0);
    if (i < DEMO.stops.length - 1) {
      await page.getByRole('link', { name: `${DEMO.nextLabel}: ${DEMO.stops[i + 1]!.title}` }).click();
    }
  }
  await expect(page.getByText(DEMO.lastStop)).toBeVisible();
  await expect(page.getByRole('link', { name: DEMO.nextLabel })).toHaveCount(0);
  await page.getByRole('link', { name: DEMO.communitiesButton }).click();
  await expect(page).toHaveURL(/#\/communities$/);
});

test('Back and All stops work, and the start page lists the four stops', async ({ page }) => {
  await gotoRoute(page, '/demo');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(DEMO.stops.length);
  await page.getByRole('link', { name: DEMO.stops[1]!.title }).click();
  await expect(h1(page)).toContainText('Example: Check something suspicious');
  await page.getByRole('link', { name: DEMO.backLabel }).click();
  await expect(h1(page)).toContainText('Example: What to do now');
  await page.getByRole('link', { name: DEMO.allStops }).click();
  await expect(h1(page)).toHaveText(DEMO.title);
  await expect(page.getByText(DEMO.nothingSaved)).toBeVisible();
});

test('inside each stop every link stays in the tour', async ({ page }) => {
  const stops = ['/demo', '/demo/plan', '/demo/check', '/demo/staff', '/demo/front-desk'];
  for (const route of stops) {
    await gotoRoute(page, route);
    if (route === '/demo/check') await page.getByRole('button', { name: 'No, go to the check' }).click();
    if (route === '/demo/check') {
      await page.getByRole('button', { name: 'Check this message' }).click();
      await page.getByRole('heading', { level: 2, name: 'High risk' }).waitFor();
    }
    const hrefs = await page.locator('main a[href]').evaluateAll((els) => els.map((e) => [e.getAttribute('href')!, e.textContent!.trim()]));
    expect(hrefs.length, route).toBeGreaterThan(0);
    for (const [href, text] of hrefs) {
      if (/^(https?:|tel:|mailto:)/.test(href!)) continue;
      if (route === '/demo/front-desk' && text === DEMO.communitiesButton) continue;
      if (text === DEMO.communitiesButton) {
        expect(href).toBe('#/communities');
        continue;
      }
      expect(href, `${route}: ${text}`).toMatch(/^#\/demo(\/|$)/);
    }
  }
  // The last stop's Communities button is the one way out.
  await expect(page.getByRole('link', { name: DEMO.communitiesButton })).toHaveAttribute('href', '#/communities');
});

test('"Something already happened" in the header goes to the real questions from inside the tour', async ({ page }) => {
  for (const route of ['/demo/plan', '/demo/staff', '/demo/check']) {
    await gotoRoute(page, route);
    await page.getByRole('banner').getByRole('link', { name: 'Something already happened' }).click();
    await expect(h1(page)).toContainText('Is anyone in danger, or still in contact');
    await expect(h1(page)).not.toContainText('Example');
    expect(page.url()).toMatch(/#\/recover/);
  }
});

test('the three examples get their ratings, and the pharmacy text is never called safe', async ({ page }) => {
  await gotoRoute(page, '/demo/check');
  // The danger question comes first, then the form is already filled with the first example.
  await expect(page.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toBeVisible();
  await page.getByRole('button', { name: 'No, go to the check' }).click();
  await expect(page.getByRole('textbox')).toHaveValue(DEMO.checkExamples[0]!.text);
  await expect(page.getByRole('button', { name: DEMO.checkExamples[0]!.label })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Check this message' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'High risk' })).toBeVisible();
  // Picking another example drops the result and goes straight to the form.
  await checkText(page, DEMO.checkExamples[1]!.label, 'Be careful');
  await checkText(page, DEMO.checkExamples[2]!.label, 'No warning signs found');
  await expect(page.locator('section[aria-labelledby="result-heading"]')).not.toContainText(/safe to|is safe|legitimate|verified/i);
  await expect(page.getByRole('button', { name: DEMO.checkExamples[1]!.label })).toHaveAttribute('aria-pressed', 'false');
  // Check something else starts over, and the visitor may type their own text.
  await page.getByRole('button', { name: 'Check something else' }).click();
  await page.getByRole('button', { name: 'No, go to the check' }).click();
  await expect(page.getByRole('textbox')).toHaveValue('');
  await expect(page.getByRole('button', { name: DEMO.checkExamples[2]!.label })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('textbox').fill('Hello, this is my own words.');
  await page.getByRole('button', { name: DEMO.checkExamples[0]!.label }).click();
  await expect(page.getByRole('textbox')).toHaveValue(DEMO.checkExamples[0]!.text);
});

test('print: the example plan starts with the mark and fits one page; the real plan has no mark', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'paper does not depend on the screen size');
  await gotoRoute(page, '/demo/plan');
  await expect(page.getByRole('region', { name: 'Tour' })).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('region', { name: 'Tour' })).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Tour steps' })).toBeHidden();
  const text = await page.getByTestId('print-plan').innerText();
  expect(text.startsWith(DEMO.printMark)).toBe(true);
  const bold = await page.locator('.print-mark strong').evaluate((e) => getComputedStyle(e).fontWeight);
  expect(Number(bold)).toBeGreaterThanOrEqual(700);
  expect(pagesOf(await page.pdf({ format: 'Letter', printBackground: true }))).toBe(1);
  expect(pagesOf(await page.pdf({ format: 'A4', printBackground: true }))).toBe(1);
  // Text wraps a little differently on each system, so ask for two spare lines and not just one page.
  // Letter is the shorter paper: 11 in high and 8.5 in wide, less 0.4 in margins, at 96 px an inch.
  await page.setViewportSize({ width: Math.floor(7.7 * 96), height: 979 });
  const height = await page.getByTestId('print-plan').evaluate((e) => e.getBoundingClientRect().height);
  expect(10.2 * 96 - height).toBeGreaterThan(36);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ media: 'screen' });
  await reachPlan(page);
  await page.emulateMedia({ media: 'print' });
  expect(await page.getByTestId('print-plan').innerText()).not.toContain(DEMO.printMark);
});

test('print: the monthly summary starts with the mark in the tour only', async ({ page }) => {
  await gotoRoute(page, '/demo/staff/summary');
  await page.emulateMedia({ media: 'print' });
  const paper = page.getByTestId('print-summary');
  await expect(paper).toBeVisible();
  expect((await paper.innerText()).startsWith(DEMO.printMark)).toBe(true);
  // The page's own heading is hidden on paper, so go back to the screen before opening the next page.
  await page.emulateMedia({ media: 'screen' });
  await gotoRoute(page, '/staff/summary');
  await page.emulateMedia({ media: 'print' });
  await expect(paper).toBeVisible();
  expect(await paper.innerText()).not.toContain(DEMO.printMark);
});

test('the copied plan and report draft start with the mark in the tour only', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop', 'copying does not depend on the screen size');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const copied = async (button: string) => {
    await page.getByRole('button', { name: button }).click();
    await expect(page.getByText('Copied', { exact: true }).first()).toBeVisible();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  await gotoRoute(page, '/demo/plan');
  expect((await copied('Copy this plan')).startsWith(DEMO.printMark)).toBe(true);
  expect((await copied('Copy report draft')).startsWith(DEMO.printMark)).toBe(true);
  await reachPlan(page);
  expect((await copied('Copy this plan')).startsWith('First Hour: recovery plan')).toBe(true);
  expect((await copied('Copy report draft')).includes(DEMO.printMark)).toBe(false);
});

test('the front-desk stop prints the real sheet, and its link opens the example plan', async ({ page }) => {
  await gotoRoute(page, '/demo/front-desk');
  await expect(page.getByTestId('desk-sheet')).not.toContainText(DEMO.printMark);
  await expect(page.getByTestId('desk-sheet')).toContainText('anoopibrampur.github.io/first-hour');
  await page.getByRole('link', { name: 'Open the plan here' }).click();
  await expect(h1(page)).toContainText('Example: What to do now');
});

test('the plan stop: change answers, start over and Back return to the example plan', async ({ page }) => {
  await gotoRoute(page, '/demo/plan');
  await page.getByRole('checkbox', { name: /^Done: / }).first().check();
  await page.getByRole('button', { name: 'Change answers' }).click();
  await expect(h1(page)).toContainText('Example: Is anyone in danger');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(h1(page)).toContainText('Example: What to do now');
  await expect(page.getByText('This plan was started earlier')).toHaveCount(0);
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Yes, start over' }).click();
  await expect(h1(page)).toContainText('Example: Is anyone in danger');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(h1(page)).toContainText('Example: What to do now');
  await expect(page.getByText('0 of')).toBeVisible();
  await page.getByRole('link', { name: 'Save to incident list' }).click();
  await expect(h1(page)).toContainText('Example: Add a report');
  expect(page.url()).toContain('#/demo/staff/new');
});

test('a reload in the middle of the tour works', async ({ page }) => {
  await gotoRoute(page, '/demo/staff');
  await addReport(page, 'Before reload');
  // A new visit starts the example list again, so the report is gone and the page says so.
  await page.reload();
  await expect(h1(page)).toContainText('Example: Report not found');
  await expect(page.getByRole('region', { name: 'Tour' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await expect(h1(page)).toContainText('Example: Incident list');
  await expect(page.getByText('Before reload')).toHaveCount(0);
  await gotoRoute(page, '/demo/check');
  await page.reload();
  await expect(page.getByRole('region', { name: 'Tour' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toBeVisible();
});

test('another /demo address shows the normal not-found page', async ({ page }) => {
  await page.goto('/#/demo/nowhere');
  await expect(h1(page)).toHaveText('We could not find that page');
  await expect(page.getByRole('region', { name: 'Tour' })).toHaveCount(0);
});

test('Home, Communities and the main menu lead in', async ({ page }) => {
  await gotoRoute(page, '/');
  const home = page.getByRole('main').getByRole('link', { name: DEMO.homeLink });
  expect((await home.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Check', 'Staff', 'Communities', 'Demo']);
  await page.getByRole('link', { name: 'Communities' }).click();
  await page.getByRole('main').getByRole('link', { name: DEMO.communitiesLink }).click();
  await expect(h1(page)).toHaveText(DEMO.title);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Demo' }).click();
  await expect(h1(page)).toHaveText(DEMO.title);
});

test('the whole tour changes nothing real, and no request leaves the page', async ({ page }) => {
  test.setTimeout(120_000);
  const seen: string[] = [];
  page.on('request', (r) => {
    if (!/^(data|blob):/.test(r.url())) seen.push(r.url());
  });

  // A real plan with one step ticked, and a real report.
  await reachPlan(page);
  await page.getByRole('checkbox', { name: /^Done: / }).first().check();
  await gotoRoute(page, '/staff');
  await addReport(page, 'REAL-ONE');
  const before = await storage(page);
  expect(Object.keys(before.session)).toEqual([PLAN_KEY]);
  expect(Object.keys(before.local)).toEqual([STAFF_KEY]);

  // Stop 1: the plan.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Demo' }).click();
  await page.getByRole('link', { name: DEMO.startButton }).click();
  await expect(h1(page)).toContainText('Example: What to do now');
  await page.getByRole('checkbox', { name: /^Done: / }).nth(1).check();
  await page.getByText('Add facts to the report (all optional)').click();
  await page.getByLabel('What happened, in a few sentences').fill('Made-up words for the tour');
  await page.getByRole('button', { name: 'Change answers' }).click();
  await page.getByRole('radio', { name: 'They are on the phone or online with the scammer now' }).check();
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'Continue' }).click();
  }
  await expect(h1(page)).toContainText('Example: What to do now');
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Yes, start over' }).click();
  await page.getByRole('radio', { name: 'Neither' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.goto('/#/demo/check');
  await expect(h1(page)).toContainText('Example: Check something suspicious');

  // Stop 2: all three messages.
  await page.getByRole('button', { name: 'No, go to the check' }).click();
  await page.getByRole('button', { name: 'Check this message' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'High risk' })).toBeVisible();
  await checkText(page, DEMO.checkExamples[1]!.label, 'Be careful');
  await checkText(page, DEMO.checkExamples[2]!.label, 'No warning signs found');

  // Stop 3: add, open and delete a report, then remove the samples.
  await page.getByRole('link', { name: `${DEMO.nextLabel}: ${DEMO.stops[2]!.title}` }).click();
  await expect(h1(page)).toContainText('Example: Incident list');
  await expect(page.getByText('REAL-ONE')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Delete all data/ })).toHaveCount(0);
  await expect(page.getByText('This browser is not saving')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2, name: 'Similar reports' })).toBeVisible();
  await addReport(page, 'TOUR-ONE');
  await page.getByRole('link', { name: 'Back to the list' }).first().click();
  await expect(page.getByText('TOUR-ONE').filter({ visible: true }).first()).toBeVisible();
  await rowLinks(page).first().click();
  await page.getByRole('button', { name: 'Delete report' }).click();
  await page.getByRole('button', { name: 'Yes, delete this report' }).click();
  await expect(h1(page)).toContainText('Example: Incident list');
  await page.getByRole('button', { name: 'Remove sample data' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'sample' })).toBeVisible();

  // Stop 4.
  await page.getByRole('link', { name: `${DEMO.nextLabel}: ${DEMO.stops[3]!.title}` }).click();
  await expect(h1(page)).toContainText('Example: ');
  await expect(page.getByTestId('desk-sheet')).toBeVisible();

  // Nothing real changed, byte for byte, and no other key appeared.
  const after = await storage(page);
  expect(after).toEqual(before);
  await gotoRoute(page, '/recover');
  await expect(h1(page)).toHaveText('What to do now');
  await expect(page.getByRole('checkbox', { name: /^Done: / }).first()).toBeChecked();
  await expect(page.getByText(/^1 of \d+ steps done$/)).toBeVisible();
  await gotoRoute(page, '/staff');
  await expect(page.getByText('REAL-ONE').filter({ visible: true }).first()).toBeVisible();
  await expect(rowLinks(page)).toHaveCount(1);
  await expect(page.getByText('Sample', { exact: true })).toHaveCount(0);
  expect(await storage(page)).toEqual(before);

  const origin = new URL(page.url()).origin;
  expect(seen.filter((u) => !u.startsWith(origin))).toEqual([]);
});
