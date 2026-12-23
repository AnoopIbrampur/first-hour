import { expect, test, type Page } from '@playwright/test';
import { RECOVERY_STEPS } from '../src/content/recovery';
import { expectNoSeriousA11yIssues, gotoRoute } from './helpers';

function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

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
  await page.getByLabel('What kind of scam').selectOption({ label: opts.type ?? 'Other' });
  await page.getByLabel('How they reached the resident').selectOption({ label: opts.channel ?? 'Other' });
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
  await page.getByLabel('What kind of scam').selectOption({ label: 'Other' });
  await page.getByLabel('How they reached the resident').selectOption({ label: 'Other' });
  await page.getByLabel('Date it happened').fill('');
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Choose the date it happened.' })).toBeVisible();
  await expect(page.getByLabel('Date it happened')).toBeFocused();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  await page.getByLabel('Date it happened').fill(localDate(tomorrow));
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Choose today or an earlier date.' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Add a report' })).toBeVisible();
  expect(await page.evaluate(() => window.localStorage.length)).toBe(0);
});

test('the scam type and the way they reached the resident have no default and are required', async ({ page }) => {
  await gotoRoute(page, '/staff/new');
  const type = page.getByLabel('What kind of scam');
  const channel = page.getByLabel('How they reached the resident');
  await expect(type).toHaveValue('');
  await expect(channel).toHaveValue('');
  await expect(type.locator('option').first()).toHaveText('Choose one');
  await expect(type).toHaveAttribute('required', '');
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Choose what kind of scam it was.' })).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Choose how they reached the resident.' })).toBeVisible();
  await expect(type).toBeFocused();
  await expect(type).toHaveAttribute('aria-invalid', 'true');
  await type.selectOption({ label: 'Delivery' });
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(channel).toBeFocused();
  await channel.selectOption({ label: 'Mail' });
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Delivery, / })).toBeVisible();
});

test('numbers that look private are hidden, and the person is told', async ({ page }) => {
  await gotoRoute(page, '/staff/new');
  await page.getByLabel('What kind of scam').selectOption({ label: 'Bank or card company' });
  await page.getByLabel('How they reached the resident').selectOption({ label: 'Phone' });
  await page.getByLabel('Resident label (optional)').fill('Room 4 SSN 123-45-6789');
  await page.getByLabel('Notes (optional)').fill('Gave card 4111 1111 1111 1111 over the phone.');
  await page.getByRole('button', { name: 'Save report' }).click();
  // The note about hidden numbers is a status message on this page, and it goes away on the next page.
  await expect(page.getByRole('status')).toContainText('Report saved. We hid what looks like');
  await expect(page.getByRole('status')).toContainText('a card number');
  await expect(page.getByRole('status')).toContainText('a Social Security number');
  await expect(page.getByText('[card number hidden]')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('4111');
  await expect(page.locator('body')).not.toContainText('123-45-6789');
  const stored = await page.evaluate(() => JSON.stringify(window.localStorage));
  expect(stored).not.toContain('4111');
  expect(stored).not.toContain('123-45-6789');
  expect(stored).toContain('Room 4 SSN [Social Security number hidden]');
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Incident list' })).toBeVisible();
  await expect(page.getByText('We hid what looks like')).toHaveCount(0);
  await expect(page.getByText('Report saved.')).toHaveCount(0);
});

test('sample data is labelled everywhere, and can be removed', async ({ page }) => {
  await loadSamples(page);
  // One tag per report, counted inside the rows (not the headings or buttons).
  const tags = page.getByTestId('report-list').locator('tbody tr:visible, li:visible').getByText('Sample', { exact: true });
  await expect(tags).toHaveCount(10);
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
    page.getByRole('button', { name: 'Download spreadsheet (CSV)' }).click(),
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

test('a month with only samples downloads sample rows, marked, and the file name says so', async ({ page }) => {
  await loadSamples(page);
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  await expect(page.getByText(/^Includes sample data/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download spreadsheet (CSV)' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^incidents-\d{4}-\d{2}-includes-sample\.csv$/);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  const lines = Buffer.concat(chunks).toString('utf8').slice(1).trim().split('\r\n');
  expect(lines[0]).toContain('"Sample"');
  const rows = lines.slice(1);
  expect(rows.length).toBeGreaterThan(0);
  // The Sample column on every data row, not only in the header. No separate note row.
  for (const row of rows) expect(row.endsWith(',"Sample"')).toBe(true);
  expect(lines.join('\n')).not.toContain('Includes sample data');
});

test('real reports in the month: samples are left out of the totals, print and spreadsheet', async ({ page }) => {
  await loadSamples(page);
  await addReport(page, { label: 'Real one', type: 'Romance', channel: 'Email' });
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  await expect(page.getByText(/^1 report in /)).toBeVisible();
  await expect(page.getByText(/^\d+ sample reports? (is|are) left out\.$/)).toBeVisible();
  await expect(page.getByText(/^Includes sample data/)).toHaveCount(0);
  const byType = page.getByRole('table', { name: 'By type' });
  await expect(byType.getByRole('row', { name: /Romance/ })).toHaveText(/\D1$/);
  await expect(byType.getByRole('row', { name: /Tech support/ })).toHaveText(/\D0$/);

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('print-summary')).toContainText(/\d+ sample reports? (is|are) left out\./);
  await expect(page.getByTestId('print-summary')).not.toContainText('Includes sample data');
  await page.emulateMedia({ media: 'screen' });

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download spreadsheet (CSV)' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^incidents-\d{4}-\d{2}\.csv$/);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  const lines = Buffer.concat(chunks).toString('utf8').slice(1).trim().split('\r\n');
  expect(lines).toHaveLength(2);
  expect(lines[1]).toContain('"Real one"');
  expect(lines[1]).toContain('"Romance","Email"');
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
  const now = new Date();
  const earlier = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  await gotoRoute(page, '/staff');
  await addReport(page, { type: 'Bank or card company', channel: 'Phone' });
  await page.getByRole('link', { name: 'Back to the list' }).click();
  for (let i = 0; i < 2; i++) {
    await addReport(page, { date: localDate(earlier), type: 'Prize or lottery', channel: 'Text message' });
    await page.getByRole('link', { name: 'Back to the list' }).click();
  }
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  const picker = page.getByLabel('Month', { exact: true });
  await expect(picker.locator('option')).toHaveCount(2);
  await expect(page.getByText(/^1 report in /)).toBeVisible();
  const byType = page.getByRole('table', { name: 'By type' });
  await expect(byType.getByRole('row', { name: /Bank or card company/ })).toHaveText(/\D1$/);
  await expect(byType.getByRole('row', { name: /Prize or lottery/ })).toHaveText(/\D0$/);

  await picker.selectOption({ index: 1 });
  await expect(page.getByText(/^2 reports in /)).toBeVisible();
  await expect(byType.getByRole('row', { name: /Prize or lottery/ })).toHaveText(/\D2$/);
  await expect(byType.getByRole('row', { name: /Bank or card company/ })).toHaveText(/\D0$/);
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
  const fact = 'Zebra-7731 called from the lobby phone';
  await page.getByText('Add facts to the report (all optional)').click();
  await page.getByLabel('What happened, in a few sentences').fill(fact);

  await page.getByRole('link', { name: 'Save to incident list' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Add a report' })).toBeVisible();
  await expect(page.getByText(/^Steps from the plan: 1 of \d+ done\.$/)).toBeVisible();
  // The typed fact did not travel in the router state, and it is not in this form.
  expect(await page.evaluate(() => JSON.stringify(window.history.state))).not.toContain('Zebra');
  await expect(page.getByLabel('Notes (optional)')).toHaveValue('');
  await page.getByLabel('What kind of scam').selectOption({ label: 'Bank or card company' });
  await page.getByLabel('How they reached the resident').selectOption({ label: 'Phone' });
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByText(/^1 of \d+$/)).toBeVisible();
  const stored = await page.evaluate(() => window.localStorage.getItem('first-hour:staff-incidents') ?? '');
  const parsed = JSON.parse(stored);
  expect(parsed.incidents[0].stepIds.length).toBeGreaterThan(1);
  expect(parsed.incidents[0].doneStepIds).toHaveLength(1);
  expect(parsed.incidents[0].notes).toBeUndefined();
  expect(stored).not.toContain('Zebra');
  expect(await page.evaluate(() => JSON.stringify(window.history.state))).not.toContain('Zebra');
});


test('unreadable saved reports are kept, counted, and removed only by Delete all', async ({ page }) => {
  const odd = { id: 'odd', date: 'nonsense', note: 'keep me' };
  await page.addInitScript((o) => {
    if (window.localStorage.getItem('first-hour:staff-incidents') === null) {
      window.localStorage.setItem(
        'first-hour:staff-incidents',
        JSON.stringify({
          version: 1,
          incidents: [
            { id: 'ok1', createdAt: '2026-12-01T00:00:00.000Z', date: '2026-12-05', type: 'bank', channel: 'phone', status: 'open', stepIds: [], doneStepIds: [], isSample: false },
            o,
          ],
        }),
      );
    }
  }, odd);
  await gotoRoute(page, '/staff');
  await expect(page.getByText('1 saved report could not be read. It has been kept.')).toBeVisible();
  await expect(rowLinks(page)).toHaveCount(1);
  await addReport(page, { type: 'Delivery', channel: 'Mail' });
  const raw = await page.evaluate(() => window.localStorage.getItem('first-hour:staff-incidents') ?? '');
  expect(JSON.parse(raw).incidents).toContainEqual(odd);
  expect(JSON.parse(raw).incidents).toHaveLength(3);
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await page.getByRole('button', { name: 'Delete all data' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete all data' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible();
  expect(await page.evaluate(() => window.localStorage.getItem('first-hour:staff-incidents'))).toBeNull();
  await expect(page.getByText(/could not be read/)).toHaveCount(0);
});

test('Delete all data is offered when only unreadable records exist', async ({ page }) => {
  await page.addInitScript(() => {
    if (window.localStorage.getItem('first-hour:staff-incidents') === null) {
      window.localStorage.setItem(
        'first-hour:staff-incidents',
        JSON.stringify({ version: 1, incidents: [{ id: 'odd', date: 'nonsense', note: 'keep me' }] }),
      );
    }
  });
  await gotoRoute(page, '/staff');
  await expect(page.getByText('1 saved report could not be read. It has been kept.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete all data' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete all data' }).click();
  await expect(page.getByText(/could not be read/)).toHaveCount(0);
  expect(await page.evaluate(() => window.localStorage.getItem('first-hour:staff-incidents'))).toBeNull();
});

test('records from a newer version say to reload and cannot be cleared', async ({ page }) => {
  await page.addInitScript(() =>
    window.localStorage.setItem('first-hour:staff-incidents', JSON.stringify({ version: 99, incidents: [] })),
  );
  await gotoRoute(page, '/staff');
  await expect(page.getByRole('alert').filter({ hasText: 'Reload this page.' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Clear saved records|Delete all data/ })).toHaveCount(0);
  await gotoRoute(page, '/staff/new');
  await expect(page.getByRole('alert').filter({ hasText: 'Reload this page.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save report' })).toHaveCount(0);
  expect(await page.evaluate(() => window.localStorage.getItem('first-hour:staff-incidents'))).toContain('99');
});

test('a corrupt store shows its error first on the new-report page too', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('first-hour:staff-incidents', '{broken'));
  await gotoRoute(page, '/staff/new');
  await expect(page.getByRole('alert').filter({ hasText: 'The saved records could not be read.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save report' })).toHaveCount(0);
});

test('a full browser still saves nothing new, says why, and does not pretend it is memory only', async ({ page }) => {
  await page.addInitScript(() => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === 'first-hour:staff-incidents') throw new DOMException('full', 'QuotaExceededError');
      return real.call(this, key, value);
    };
  });
  await gotoRoute(page, '/staff');
  await expect(page.getByText('This browser is not saving.')).toHaveCount(0);
  await addReport(page, { type: 'Delivery', channel: 'Mail' });
  await expect(page.getByRole('alert').filter({ hasText: 'This browser has no room left to save. Nothing new was saved.' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Add a report' })).toBeVisible();
});

test('"deleted" is not said when the browser keeps the records', async ({ page }) => {
  await loadSamples(page);
  await page.evaluate(() => {
    Storage.prototype.removeItem = function () {};
  });
  await page.getByRole('button', { name: 'Delete all data' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete all data' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'They are still here.' })).toBeVisible();
  await expect(page.getByText('All data in this browser was deleted.')).toHaveCount(0);
  await expect(rowLinks(page).first()).toBeVisible();
});

test('another tab adds a report and this list updates without a reload', async ({ page, context }) => {
  await gotoRoute(page, '/staff');
  await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible();
  const other = await context.newPage();
  await gotoRoute(other, '/staff');
  await addReport(other, { label: 'From tab two', type: 'Delivery', channel: 'Mail' });
  await expect(other.getByRole('heading', { level: 1, name: /^Delivery, / })).toBeVisible();
  await expect(rowLinks(page)).toHaveCount(1);
  await other.close();
});

test('editing changes only the fields on the form, even if another tab changed the status', async ({ page, context }) => {
  await gotoRoute(page, '/staff');
  await addReport(page, { label: 'Room 1', type: 'Delivery', channel: 'Mail' });
  const url = page.url();
  await page.getByRole('button', { name: 'Edit report' }).click();
  await page.getByLabel('Resident label (optional)').fill('Room 2');

  const other = await context.newPage();
  await other.goto(url);
  await other.getByRole('heading', { level: 1 }).waitFor();
  await other.getByRole('button', { name: 'Close report' }).click();
  await expect(other.getByText('Report closed.')).toBeVisible();
  await other.close();

  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByText('Room 2')).toBeVisible();
  await expect(page.getByText('✓ Closed')).toBeVisible();
});

test('the spreadsheet is built from what is saved now', async ({ page }) => {
  await gotoRoute(page, '/staff');
  await addReport(page, { label: 'First', type: 'Delivery', channel: 'Mail' });
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  // Same tab, so no storage event: only a fresh read can see this.
  await page.evaluate(() => {
    const key = 'first-hour:staff-incidents';
    const data = JSON.parse(window.localStorage.getItem(key) ?? '{}');
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    data.incidents.push({
      id: 'sneaky', createdAt: today.toISOString(), type: 'prize', channel: 'email', status: 'open',
      date: `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`,
      stepIds: [], doneStepIds: [], isSample: false, residentLabel: 'Added behind its back',
    });
    window.localStorage.setItem(key, JSON.stringify(data));
  });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download spreadsheet (CSV)' }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  expect(Buffer.concat(chunks).toString('utf8')).toContain('Added behind its back');
});

test('a report shows its saved steps as checkboxes with their text, and ticking saves', async ({ page }) => {
  await loadSamples(page);
  await rowLinks(page).first().click();
  const callBank = RECOVERY_STEPS.find((s) => s.id === 'call-bank')?.action ?? '';
  expect(callBank).not.toBe('');
  const group = page.getByRole('region', { name: 'Steps from the plan' });
  const boxes = group.getByRole('checkbox');
  await expect(boxes).toHaveCount(6);
  const first = group.getByRole('checkbox', { name: callBank });
  await expect(first).toBeChecked();
  const third = boxes.nth(2);
  await expect(third).not.toBeChecked();
  await expect(page.getByText('2 of 6', { exact: true })).toBeVisible();
  await third.check();
  await expect(page.getByRole('status')).toContainText('Step marked done.');
  await expect(page.getByText('3 of 6', { exact: true })).toBeVisible();
  await expect(third).toBeFocused();
  await page.reload();
  await expect(boxes.nth(2)).toBeChecked();
  await boxes.nth(2).uncheck();
  await expect(page.getByText('2 of 6', { exact: true })).toBeVisible();
  // Each checkbox can be reached with a big enough target.
  const box = await boxes.nth(0).locator('xpath=ancestor::label').boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(47.5);
});

test('a report with no steps says "No steps saved", never "0 of 0"', async ({ page }) => {
  await gotoRoute(page, '/staff');
  await addReport(page, { label: 'Room 3', type: 'Delivery', channel: 'Mail' });
  await expect(page.getByText('No steps saved', { exact: true })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('0 of 0');
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await expect(page.locator('main')).toContainText('No steps saved');
  await expect(page.locator('main')).not.toContainText('0 of 0');
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  await expect(page.locator('main')).not.toContainText('0 of 0');
});

test('focus goes to the page heading after the big actions', async ({ page }) => {
  const h1 = (name: string | RegExp) => page.getByRole('heading', { level: 1, name });
  await gotoRoute(page, '/staff');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await expect(h1('Incident list')).toBeFocused();
  await page.getByRole('button', { name: 'Remove sample data' }).click();
  await expect(page.getByText(/sample reports were removed/)).toBeVisible();
  await expect(h1('Incident list')).toBeFocused();
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await page.getByRole('button', { name: 'Delete all data' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete all data' }).click();
  await expect(page.getByText('All data in this browser was deleted.')).toBeVisible();
  await expect(h1('Incident list')).toBeFocused();

  await addReport(page, { type: 'Delivery', channel: 'Mail' });
  await page.getByRole('button', { name: 'Edit report' }).click();
  await expect(h1('Edit report')).toBeFocused();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(h1(/^Delivery, /)).toBeFocused();
  await page.getByRole('button', { name: 'Edit report' }).click();
  await page.getByLabel('Resident label (optional)').fill('Room 5');
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByText('Report saved.')).toBeVisible();
  await expect(h1(/^Delivery, /)).toBeFocused();
});

test('the status message goes away when moving to another staff page', async ({ page }) => {
  await loadSamples(page);
  await page.getByRole('link', { name: 'Monthly summary' }).click();
  await expect(page.getByText('Sample data added.')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await expect(page.getByText('Sample data added.')).toHaveCount(0);
});

test('buttons in one row have the same height', async ({ page }) => {
  await loadSamples(page);
  const check = async (names: string[]) => {
    const boxes = [];
    for (const n of names) boxes.push(await page.getByRole(n.startsWith('link:') ? 'link' : 'button', { name: n.replace('link:', '') }).first().boundingBox());
    for (let i = 1; i < boxes.length; i++) {
      const a = boxes[0];
      const b = boxes[i];
      if (a && b && Math.abs(a.y - b.y) < 4) expect(Math.round(b.height)).toBe(Math.round(a.height));
    }
  };
  await check(['link:Add a report', 'link:Monthly summary']);
  await check(['Remove sample data', 'Delete all data']);
  await rowLinks(page).first().click();
  await check(['Edit report', 'Close report', 'Delete report', 'link:Back to the list']);
  await page.getByRole('button', { name: 'Edit report' }).click();
  await check(['Save report', 'Cancel']);
});

for (const width of [360, 700]) {
  test(`long unbroken text stays inside the page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const longLabel = 'W'.repeat(58);
    const url = `https://example.test/${'very-long-path-segment-'.repeat(8)}end`;
    await gotoRoute(page, '/staff');
    await addReport(page, { label: longLabel, notes: `See ${url}`, type: 'Delivery', channel: 'Mail' });
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await expect(page.getByText(longLabel)).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Edit report' }).click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('link', { name: 'Back to the list' }).click();
    await expect(page.getByText(longLabel).locator('visible=true')).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole('link', { name: 'Monthly summary' }).click();
    expect(await overflow()).toBeLessThanOrEqual(0);
  });
}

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
