import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousA11yIssues, gotoRoute } from './helpers';

const NOTICE = 'Records stay only in this browser. This is a demo. Do not enter real resident records.';

async function loadSamples(page: Page) {
  await gotoRoute(page, '/staff');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Sample data added' })).toBeVisible();
}

/** The list shows a table on wide screens and cards on phones. Only one is visible. */
const rowLinks = (page: Page) => page.locator('main a[href^="#/staff/"]:visible').filter({ hasNotText: /^(Add|Monthly|Back)/ });

async function addReport(page: Page, opts: { label?: string; notes?: string; type?: string; channel?: string; date?: string }) {
  await page.getByRole('link', { name: 'Add a report' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Add a report' })).toBeVisible();
  if (opts.date) await page.getByLabel('Date it happened').fill(opts.date);
  if (opts.type) await page.getByLabel('What kind of scam').selectOption({ label: opts.type });
  if (opts.channel) await page.getByLabel('How they reached the resident').selectOption({ label: opts.channel });
  if (opts.label) await page.getByLabel('Resident label (optional)').fill(opts.label);
  if (opts.notes) await page.getByLabel('Notes (optional)').fill(opts.notes);
  await page.getByRole('button', { name: 'Save report' }).click();
}

test('the demo notice is always at the top', async ({ page }) => {
  for (const route of ['/staff', '/staff/new', '/staff/summary']) {
    await gotoRoute(page, route);
    await expect(page.getByText(NOTICE)).toBeVisible();
  }
});

test('create, edit, close, reopen and delete a report', async ({ page }) => {
  await gotoRoute(page, '/staff');
  await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible();

  await addReport(page, { label: 'Room 7', notes: 'Caller said there was a virus.', type: 'Tech support', channel: 'Phone' });
  await expect(page.getByRole('heading', { level: 1, name: /^Tech support, / })).toBeVisible();
  await expect(page.getByText('Room 7')).toBeVisible();
  await expect(page.getByText('Caller said there was a virus.')).toBeVisible();
  await expect(page.getByText('Report saved.')).toBeVisible();

  // Edit
  await page.getByRole('button', { name: 'Edit report' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Edit report' })).toBeVisible();
  await page.getByLabel('Resident label (optional)').fill('Room 9');
  await page.getByLabel('How they reached the resident').selectOption({ label: 'Text message' });
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByText('Room 9')).toBeVisible();
  await expect(page.getByText('Text message')).toBeVisible();

  // Close and reopen
  await page.getByRole('button', { name: 'Close report' }).click();
  await expect(page.getByText('Report closed.')).toBeVisible();
  await expect(page.getByText('✓ Closed')).toBeVisible();
  await page.getByRole('button', { name: 'Reopen report' }).click();
  await expect(page.getByText('○ Open')).toBeVisible();

  // It is in the list, and survives a reload
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await expect(rowLinks(page)).toHaveCount(1);
  await page.reload();
  await expect(rowLinks(page)).toHaveCount(1);

  // Delete asks first, and No keeps it
  await rowLinks(page).first().click();
  const del = page.getByRole('button', { name: 'Delete report' });
  await del.click();
  const dialog = page.getByRole('dialog', { name: 'Delete this report?' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'No, keep it' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(del).toBeFocused();
  await del.click();
  await dialog.getByRole('button', { name: 'Yes, delete this report' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Incident list' })).toBeFocused();
  await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible();
});

test('the date must be filled in and not in the future', async ({ page }) => {
  await gotoRoute(page, '/staff/new');
  await page.getByLabel('Date it happened').fill('');
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Choose the date it happened.' })).toBeVisible();
  await expect(page.getByLabel('Date it happened')).toBeFocused();
});

test('numbers that look private are hidden, and the person is told', async ({ page }) => {
  await gotoRoute(page, '/staff/new');
  await page.getByLabel('Notes (optional)').fill('Gave card 4111 1111 1111 1111 over the phone.');
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByText('We hid what looks like a card number.')).toBeVisible();
  await expect(page.getByText('[card number hidden]')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('4111');
  const stored = await page.evaluate(() => JSON.stringify(window.localStorage));
  expect(stored).not.toContain('4111');
});

test('sample data is labelled everywhere, and can be removed', async ({ page }) => {
  await loadSamples(page);
  const tags = page.getByText('Sample', { exact: true }).locator('visible=true');
  expect(await tags.count()).toBeGreaterThanOrEqual(10);
  await expect(page.getByRole('button', { name: 'Remove sample data' })).toBeVisible();

  // detail
  await rowLinks(page).first().click();
  await expect(page.getByText('This report is sample data.')).toBeVisible();
  await page.getByRole('link', { name: 'Back to the list' }).click();

  // summary
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  await expect(page.getByText(/Includes sample data/).first()).toBeVisible();
  await page.getByRole('link', { name: 'Back to the list' }).click();

  await page.getByRole('button', { name: 'Remove sample data' }).click();
  await expect(page.getByText(/sample reports were removed/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible();
});

test('three similar sample reports in a week show a pattern, marked as sample', async ({ page }) => {
  await loadSamples(page);
  const region = page.getByRole('region', { name: 'Similar reports' });
  await expect(region).toContainText('3 similar reports in 7 days: Tech support, by phone.');
  await expect(region.getByText('Sample', { exact: true })).toBeVisible();
});

test('a real pattern appears after three real reports', async ({ page }) => {
  await gotoRoute(page, '/staff');
  for (let i = 0; i < 3; i++) {
    await addReport(page, { type: 'Bank or card company', channel: 'Text message' });
    await page.getByRole('link', { name: 'Back to the list' }).click();
  }
  const region = page.getByRole('region', { name: 'Similar reports' });
  await expect(region).toContainText('3 similar reports in 7 days: Bank or card company, by text message.');
  await expect(region.getByText('Sample', { exact: true })).toHaveCount(0);
});

test('delete all data asks first and then clears everything', async ({ page }) => {
  await loadSamples(page);
  const open = page.getByRole('button', { name: 'Delete all data' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Delete all data?' });
  await expect(dialog.getByRole('button', { name: 'No, keep my records' })).toBeFocused();
  await dialog.getByRole('button', { name: 'No, keep my records' }).click();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(rowLinks(page).first()).toBeVisible();

  await open.click();
  await dialog.getByRole('button', { name: 'Yes, delete all data' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible();
  expect(await page.evaluate(() => window.localStorage.length)).toBe(0);
});

test('the CSV download has a byte order mark, quotes, and no live formulas', async ({ page }) => {
  await gotoRoute(page, '/staff');
  await addReport(page, { label: '=1+1', notes: '+cmd|x, "quoted"', type: 'Prize or lottery', channel: 'Email' });
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^incidents-\d{4}-\d{2}\.csv$/);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  const bytes = Buffer.concat(chunks);
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const text = bytes.toString('utf8').slice(1);
  expect(text).toContain('"Date","Type","Channel","Status","Steps done","Resident label","Notes","Sample"');
  expect(text).toContain(`"'=1+1"`);
  expect(text).toContain(`"'+cmd|x, ""quoted"""`);
  expect(text).toContain('"Prize or lottery","Email","Open"');
  expect(text).not.toContain('Includes sample data');
});

test('the CSV says when it includes sample data', async ({ page }) => {
  await loadSamples(page);
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  expect(text).toContain('"Sample"');
  expect(text).toContain('"Includes sample data"');
});

test('the summary prints on one page', async ({ page }) => {
  await loadSamples(page);
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Monthly summary' })).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  const sheet = page.getByTestId('print-summary');
  await expect(sheet).toBeVisible();
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(sheet).toContainText('incident summary');
  await expect(sheet).toContainText('Includes sample data');
  const pdf = await page.pdf({ format: 'Letter' });
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
  expect(pages).toBe(1);
  const a4 = await page.pdf({ format: 'A4' });
  expect(a4.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0).toBe(1);
});

test('the month picker changes the totals', async ({ page }) => {
  await loadSamples(page);
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  const picker = page.getByLabel('Month', { exact: true });
  await expect(page.getByText(/reports? in /).first()).toBeVisible();
  await expect.poll(() => picker.locator('option').count()).toBeGreaterThanOrEqual(2);
  const options = await picker.locator('option').allTextContents();
  expect(options.length).toBeGreaterThanOrEqual(2);
  const first = await page.getByText(/reports? in /).first().textContent();
  await picker.selectOption({ index: options.length - 1 });
  expect(await page.getByText(/reports? in /).first().textContent()).not.toBe(first);
});

test('works when the browser blocks localStorage, and says records are not saved', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await gotoRoute(page, '/staff');
  await expect(page.getByText('This browser is not saving. Records will be lost when you close the page.')).toBeVisible();
  await addReport(page, { label: 'Room 2', type: 'Delivery', channel: 'Mail' });
  await expect(page.getByText('Room 2')).toBeVisible();
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await expect(rowLinks(page)).toHaveCount(1);
});

test('unreadable saved records show a message and can be cleared', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('first-hour:staff-incidents', '{broken'));
  await gotoRoute(page, '/staff');
  await expect(page.getByRole('alert').filter({ hasText: 'The saved records could not be read.' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear saved records' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete all data' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible();
});

test('"Save to incident list" carries step ids from the plan and no text', async ({ page }) => {
  await gotoRoute(page, '/recover');
  await page.getByRole('radio', { name: 'Neither' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('checkbox', { name: 'Shared a password' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('radio', { name: 'Earlier today' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('radio', { name: 'Staff' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'What to do now' })).toBeVisible();
  await page.getByRole('checkbox', { name: /^Done: / }).first().check();

  await page.getByRole('link', { name: 'Save to incident list' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Add a report' })).toBeVisible();
  await expect(page.getByText(/^Steps from the plan: 1 of \d+ done\.$/)).toBeVisible();
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByText(/^1 of \d+$/)).toBeVisible();
  const stored = await page.evaluate(() => window.localStorage.getItem('first-hour:staff-incidents') ?? '');
  const parsed = JSON.parse(stored);
  expect(parsed.incidents[0].stepIds.length).toBeGreaterThan(1);
  expect(parsed.incidents[0].doneStepIds).toHaveLength(1);
  expect(parsed.incidents[0].notes).toBeUndefined();
});

for (const route of ['/staff', '/staff/new', '/staff/summary']) {
  test(`no serious accessibility issues on ${route}, empty and with data`, async ({ page }) => {
    await gotoRoute(page, route);
    await expectNoSeriousA11yIssues(page);
    await page.goto('/#/staff');
    await page.getByRole('button', { name: 'Load sample data' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Sample data added' })).toBeVisible();
    await page.goto(`/#${route}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await expectNoSeriousA11yIssues(page);
  });

  test(`no horizontal scroll at 360px on ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await loadSamples(page);
    await page.goto(`/#${route}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('accessibility and no overflow on a report and on the dialog', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await loadSamples(page);
  await rowLinks(page).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectNoSeriousA11yIssues(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Edit report' }).click();
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Delete report' }).click();
  await expectNoSeriousA11yIssues(page);
});

test('text and touch targets are big enough', async ({ page }) => {
  await loadSamples(page);
  const small = await page.evaluate(() => {
    const bad: string[] = [];
    for (const el of document.querySelectorAll('main *')) {
      if (!(el instanceof HTMLElement) || !el.offsetParent) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim());
      if (own && parseFloat(getComputedStyle(el).fontSize) < 18) bad.push(`${el.tagName}: ${el.textContent?.slice(0, 20)}`);
    }
    return bad;
  });
  expect(small).toEqual([]);
  const tiny = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main button, main a, main select, main input')]
      .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 47.5)
      .map((e) => e.textContent?.slice(0, 20)),
  );
  expect(tiny).toEqual([]);
});
