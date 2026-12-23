import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousA11yIssues } from './helpers';

const base = process.env.BASE_PATH ?? '/';

async function openCheck(page: Page) {
  await page.goto(`${base}#/check`);
  await page.getByRole('heading', { level: 1, name: 'Check something suspicious' }).waitFor();
  await page.getByRole('button', { name: 'No, go to the check' }).click();
  await page.getByRole('textbox').waitFor();
}

/** Draws a message as an image the way a phone screenshot would look. */
async function messagePng(page: Page, lines: string[]): Promise<Buffer> {
  const shot = await page.context().newPage();
  await shot.setViewportSize({ width: 600, height: 420 });
  await shot.setContent(
    `<body style="margin:0;background:#fff"><div style="padding:24px;font:28px/1.5 Arial,sans-serif;color:#111">${lines
      .map((l) => `<p style="margin:0 0 12px">${l}</p>`)
      .join('')}</div></body>`,
  );
  const png = await shot.screenshot();
  await shot.close();
  return png;
}

const LINES = ['Your bank account is locked.', 'Buy gift cards today and read me the numbers.', 'Do not tell anyone.'];

test('a screenshot is read in the browser, filled in, and checked only when the person asks', async ({ page }) => {
  await openCheck(page);
  const png = await messagePng(page, LINES);

  const all: { method: string; url: string }[] = [];
  page.on('request', (r) => all.push({ method: r.method(), url: r.url() }));

  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'message.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('img', { name: 'The screenshot you added' })).toBeVisible();
  await expect(page.getByRole('status').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await expect(page.getByText('Please read this over. Fix anything that looks wrong, then check it.')).toBeVisible({
    timeout: 60_000,
  });
  const box = page.getByRole('textbox');
  await expect(box).toBeFocused();
  const read = (await box.inputValue()).toLowerCase();
  for (const word of ['bank', 'locked', 'gift cards', 'tell anyone']) expect(read).toContain(word);
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);
  await expectNoSeriousA11yIssues(page);

  await page.getByRole('button', { name: 'Check this message' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'High risk' })).toBeVisible();

  // Everything loaded stayed on this site, and the reader files came from the ocr folder as plain GETs.
  // The preview picture is a blob: address made in this browser, not a network request.
  const origin = new URL(page.url()).origin;
  const requests = all.filter((r) => !r.url.startsWith('blob:'));
  expect(requests.filter((r) => !r.url.startsWith(origin))).toEqual([]);
  expect(requests.filter((r) => r.method !== 'GET')).toEqual([]);
  const paths = requests.map((r) => new URL(r.url).pathname);
  expect(paths.some((p) => p === `${base}ocr/eng.traineddata.gz`)).toBe(true);
  for (const p of paths) {
    expect(p.startsWith(base)).toBe(true);
    const rest = p.slice(base.length);
    expect(rest).toMatch(/^(assets\/[^/]+|ocr\/(worker\.min\.js|tesseract-core[\w-]*\.wasm\.js|eng\.traineddata\.gz))$/);
  }
});

test('a text file is turned away with a next step', async ({ page }) => {
  await openCheck(page);
  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByRole('alert')).toContainText('not a picture');
  await expect(page.getByRole('img', { name: 'The screenshot you added' })).toHaveCount(0);
  await expectNoSeriousA11yIssues(page);
});

test('a blank image says no words were found', async ({ page }) => {
  await openCheck(page);
  const blank = await messagePng(page, ['&nbsp;']);
  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'blank.png', mimeType: 'image/png', buffer: blank });
  await expect(page.getByRole('alert')).toContainText('could not find any words', { timeout: 60_000 });
  await expect(page.getByRole('textbox')).toHaveValue('');
});

test('cancel stops reading and leaves the box as it was', async ({ page }) => {
  // Slow the reader's language file down so the reading is still going when Cancel is pressed.
  await page.route('**/ocr/eng.traineddata.gz', async (route) => {
    await new Promise((r) => setTimeout(r, 3000));
    await route.continue().catch(() => undefined);
  });
  await openCheck(page);
  const png = await messagePng(page, LINES);
  await page.getByRole('textbox').fill('typed first');
  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'message.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('textbox')).toHaveValue('typed first');
});

test('pasting ordinary text still works', async ({ page }) => {
  await openCheck(page);
  await page.getByRole('textbox').focus();
  await page.evaluate(() => {
    const box = document.querySelector('textarea')!;
    const data = new DataTransfer();
    data.setData('text/plain', 'pasted words');
    const ev = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true });
    if (box.dispatchEvent(ev)) {
      box.value = 'pasted words';
      box.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await expect(page.getByRole('textbox')).toHaveValue('pasted words');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a language file that fails to load gives the load message within 10 seconds, with no stray errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/ocr/eng.traineddata.gz', (route) => route.abort());
  await openCheck(page);
  const png = await messagePng(page, LINES);
  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'message.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('alert')).toContainText('The picture reader did not start', { timeout: 10_000 });
  await expect(page.getByRole('img', { name: 'The screenshot you added' })).toHaveCount(0);
  await expect(page.getByLabel('Add a screenshot')).toBeFocused();
  await expect(page.getByRole('textbox')).toHaveValue('');
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('nothing is sent with a read, and no browser database is made', async ({ page }) => {
  await openCheck(page);
  const png = await messagePng(page, LINES);
  const seen: { search: string; body: string | null; method: string }[] = [];
  page.on('request', (r) => {
    if (r.url().startsWith('blob:')) return;
    seen.push({ search: new URL(r.url()).search, body: r.postData(), method: r.method() });
  });
  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'message.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByText('Please read this over.')).toBeVisible({ timeout: 60_000 });
  expect(seen.length).toBeGreaterThan(0);
  for (const r of seen) {
    expect(r.search).toBe('');
    expect(r.body).toBeNull();
    expect(r.method).toBe('GET');
  }
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  expect(stored.toLowerCase()).not.toContain('gift cards');
});

test('a long scrolling screenshot is still read, and the preview scrolls inside a labelled region', async ({ page }) => {
  test.setTimeout(120_000);
  await openCheck(page);
  const lines = ['Your bank account is locked.', ...Array.from({ length: 60 }, (_, i) => `Line ${i + 1} of the notice.`), 'Buy gift cards today and read me the numbers.'];
  const shot = await page.context().newPage();
  await shot.setViewportSize({ width: 1170, height: 8000 });
  await shot.setContent(
    `<body style="margin:0;background:#fff"><div style="padding:24px;font:34px/1.4 Arial,sans-serif;color:#111;height:7900px">${lines
      .map((l) => `<p style="margin:0 0 40px">${l}</p>`)
      .join('')}</div></body>`,
  );
  const png = await shot.screenshot();
  await shot.close();
  const started = Date.now();
  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'long.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByText('Please read this over.')).toBeVisible({ timeout: 100_000 });
  console.log(`long screenshot read in ${Math.round((Date.now() - started) / 1000)} s`);
  const text = (await page.getByRole('textbox').inputValue()).toLowerCase();
  expect(text).toContain('bank account is locked');
  expect(text).toContain('gift cards');
  const region = page.getByRole('region', { name: /scrolls/ });
  await expect(region).toBeVisible();
  await expect(region).toHaveAttribute('tabindex', '0');
});

test('words pasted from the clipboard are pasted as words', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop', 'Clipboard access is only granted in desktop Chromium.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openCheck(page);
  await page.evaluate(() => navigator.clipboard.writeText('Pasted from the clipboard'));
  await page.getByRole('textbox').focus();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(page.getByRole('textbox')).toHaveValue('Pasted from the clipboard');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'The screenshot you added' })).toHaveCount(0);
});

test('cancel puts focus on the picture button, and typing during a read is kept', async ({ page }) => {
  await openCheck(page);
  const png = await messagePng(page, LINES);
  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'message.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.getByRole('textbox').fill('typed while reading');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByLabel('Add a screenshot')).toBeFocused();
  await expect(page.getByRole('textbox')).toHaveValue('typed while reading');
  await expect(page.getByRole('img', { name: 'The screenshot you added' })).toHaveCount(0);
});

test('the words are added below what was typed, with a notice, and the picture shows full width', async ({ page }) => {
  await openCheck(page);
  await page.getByRole('textbox').fill('typed first');
  const png = await messagePng(page, LINES);
  await page.getByLabel('Add a screenshot').setInputFiles({ name: 'message.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByText('The words from the picture were added below what you had.')).toBeVisible({ timeout: 60_000 });
  const box = page.getByRole('textbox');
  await expect(box).toBeFocused();
  await expect(box).toHaveAccessibleDescription(/The words from the picture were added below/);
  expect(await box.inputValue()).toMatch(/^typed first\n\n/);
  const img = page.getByRole('img', { name: 'The screenshot you added' });
  const [i, b] = await Promise.all([img.boundingBox(), box.boundingBox()]);
  expect(Math.abs(i!.width - b!.width)).toBeLessThan(4);
  await expectNoSeriousA11yIssues(page);
});
